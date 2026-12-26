// URL compatibility crawler for the HTTP boundary adapter. It checks the previous site's addresses and the new site's
// sitemap entries with one GET per address, never a retry, and at most maxCrawlConcurrency requests in flight. It shares
// no code with the Go gate; only the inventory file format is shared.

const HTTP_STATUS_OK = 200;
const HTTP_STATUS_PERMANENT_REDIRECT = 308;
const HTTP_STATUS_NOT_FOUND = 404;

/** One answer to a single GET, with redirects not followed. `location` is "" when the answer names no Location. */
export interface Reply {
  readonly status: number;
  readonly location: string;
}

/** Performs exactly one GET of an address path, with redirects not followed. A rejection means no answer arrived. */
export type FetchOnce = (path: string) => Promise<Reply>;

/** One redirect row of the inventory: the old address, its status on the previous site, and the first hop it names. */
export interface InventoryRedirect {
  readonly source: string;
  readonly status: number;
  readonly location: string;
}

/** The committed inventory: the source revision, every URL of the previous site, and its redirect rows. */
export interface Inventory {
  readonly sourceRevision: string;
  readonly urls: readonly string[];
  readonly redirects: readonly InventoryRedirect[];
}

/**
 * One start address the crawl did not accept. `url` is the start. `hops` lists each Location followed, in order, and
 * is empty for a start that failed on its first answer. `firstStatus` is the first answer's status, 0 when none
 * arrived. `status` is the status that failed the check, 0 when no answer arrived. `reason` says why.
 */
export interface CrawlFailure {
  readonly url: string;
  readonly hops: readonly string[];
  readonly firstStatus: number;
  readonly status: number;
  readonly reason: string;
}

/** `checked` counts the distinct starts (or sitemap entries) crawled; `failures` lists each one that failed. */
export interface CrawlReport {
  readonly checked: number;
  readonly failures: readonly CrawlFailure[];
}

/**
 * The result of following one address's chain. `hops` lists each Location followed, in order, so a direct 200 has
 * none. `firstStatus` and `firstLocation` describe the first answer. `reason` is "" when the chain is compatible and
 * names the failure otherwise.
 */
export interface Chain {
  readonly url: string;
  readonly hops: readonly string[];
  readonly firstStatus: number;
  readonly firstLocation: string;
  readonly status: number;
  readonly reason: string;
}

/** The most requests in flight at once. A higher requested concurrency is clamped to this value. */
export const maxCrawlConcurrency = 8;

/**
 * The most requests in flight against the live site, for a BASE_URL run. The live site serves large pages at a fixed
 * rate, so eight in flight pushed the slowest responses past crawlRequestTimeoutMs; four keeps each one under it.
 */
export const liveCrawlConcurrency = 4;

// The `isLiveBaseUrl` helper returns true when BASE_URL names a real site: set and not empty.
function isLiveBaseUrl(baseUrl: string | undefined): boolean {
  return baseUrl !== undefined && baseUrl !== "";
}

/**
 * The concurrency a crawl uses: liveCrawlConcurrency against a BASE_URL target, maxCrawlConcurrency for a local run.
 * @param {string | undefined} baseUrl - The optional target override supplied by BASE_URL.
 * @returns {number} The worker limit for the selected target, four for a live run and eight for a local run.
 */
export function crawlConcurrency(baseUrl?: string): number {
  return isLiveBaseUrl(baseUrl) ? liveCrawlConcurrency : maxCrawlConcurrency;
}

/** The most permanent redirects a compatible chain may take before its 200. A sixth hop is a failure. */
export const maxRedirectHops = 5;

/**
 * The known previous-site dead ends: each key is a redirect start the previous site also never served, and its value is the exact
 * address that start's chain ends on. A listed start passes only when its first hop is correct and its chain ends 404
 * at that address. A listed start that ends 200 fails as a stale entry, and any other outcome still fails.
 */
export const knownOldSiteDeadEnds: Record<string, string> = {
  // The earlier TypeScript site answers the identical chain with 404 at the same final address
  // (evidence: https://github.com/wahidyankf/ose-public/blob/96ce3b6fdc27a061089357314510db52be2e3ec1/plans/done/2026-12-07__ayokoding-app-web/evidence/P7-Crawl/c3-old-app-bare-roots.txt).
  "/en/learn/software-engineering/infrastructure/concepts":
    "/en/learn/legacy/software-engineering/infrastructure/by-concept",
  // The earlier TypeScript site answers the identical chain with 404 at the same final address
  // (evidence: https://github.com/wahidyankf/ose-public/blob/96ce3b6fdc27a061089357314510db52be2e3ec1/plans/done/2026-12-07__ayokoding-app-web/evidence/P7-Crawl/c3-old-app-bare-roots.txt).
  "/en/learn/software-engineering/infrastructure/concepts/how-to":
    "/en/learn/legacy/software-engineering/infrastructure/by-example",
};

/**
 * The longest one crawl GET may wait for an answer, in ms. An address that does not answer in time fails once, with its
 * reason, and is never retried.
 */
export const crawlRequestTimeoutMs = 10_000;

/** The options of every crawl GET: one attempt, no redirect followed, and the per-request bound above. */
export const crawlRequestOptions = { method: "GET", maxRedirects: 0, timeout: crawlRequestTimeoutMs };

/** The one-request call of a Playwright request context, as far as a crawl uses it. */
export type RequestFetch = (
  url: string,
  options: Readonly<{ method: string; maxRedirects: number; timeout: number }>,
) => Promise<{ status: () => number; headers: () => Record<string, string>; dispose: () => Promise<void> }>;

/**
 * Builds the FetchOnce of a request context. Each call is one GET with crawlRequestOptions, keeps only the status and
 * the Location, and releases the body. A rejected fetch reaches the caller as it is.
 * @param {RequestFetch} fetchOne - The request context operation that accepts the crawl's GET options.
 * @returns {FetchOnce} A one-request adapter that releases the response body after reading its status and Location.
 */
export function crawlFetchOnce(fetchOne: RequestFetch): FetchOnce {
  return async (address) => {
    const response = await fetchOne(address, { ...crawlRequestOptions });
    const reply = { status: response.status(), location: response.headers().location ?? "" };
    await response.dispose();
    return reply;
  };
}

/**
 * The time one round of a live crawl is planned to take, in ms, at liveCrawlConcurrency. Measured on 2026-12-14 against
 * the live site: the 2543-URL sitemap at 4 in flight, gzip, took 165 s in total, so a round of 4 took about 0.26 s, and
 * the slowest response was 3.9 s of the 10 s per-request limit. The plan is about twice that round time, so a slow
 * stretch does not fail a crawl that still makes progress.
 */
export const crawlPlannedRequestMs = 500;

/**
 * The time one crawl request is planned to hold its slot in a local run, in ms: about twice the mean measured on the
 * development machine (56.5 s for 3469 addresses at 8 in flight, so 0.13 s a slot), rounded up to 250 ms.
 */
export const crawlLocalPlannedRequestMs = 250;

/** The time a remote crawl keeps for its own setup and assertion, on top of its planned requests, in ms. */
export const crawlSetupAllowanceMs = 30_000;

// The `patternSuffix` constant marks a redirect source or destination that holds a catch-all segment.
const patternSuffix = "/:path*";

// The `sampleSubPaths` constant is how many inventory URLs under a pattern's destination a crawl samples.
const sampleSubPaths = 2;

// The `deadEndFinals` constant is knownOldSiteDeadEnds as a map, so a lookup never reads an inherited property.
const deadEndFinals = new Map(Object.entries(knownOldSiteDeadEnds));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInventoryRedirect(value: unknown): value is InventoryRedirect {
  return (
    isRecord(value) &&
    typeof value.source === "string" &&
    typeof value.status === "number" &&
    typeof value.location === "string"
  );
}

/**
 * Reads the committed inventory text and validates its three fields. A malformed file throws.
 * @param {string} text - The JSON source of the committed inventory.
 * @returns {Inventory} The validated revision, URL array and redirect rows.
 */
export function parseInventory(text: string): Inventory {
  const data: unknown = JSON.parse(text);
  if (!isRecord(data)) {
    throw new Error("inventory: the top-level value must be an object");
  }
  const { sourceRevision, urls, redirects } = data;
  if (typeof sourceRevision !== "string") {
    throw new TypeError("inventory: sourceRevision must be a string");
  }
  if (!Array.isArray(urls) || !urls.every((url) => typeof url === "string")) {
    throw new Error("inventory: urls must be an array of strings");
  }
  if (!Array.isArray(redirects) || !redirects.every((redirect: unknown) => isInventoryRedirect(redirect))) {
    throw new Error("inventory: redirects must be an array of {source, status, location} rows");
  }
  return { sourceRevision, urls, redirects };
}

// CrawlStart is one address a crawl requests. `chain` follows its redirects to a 200. `redirect` must answer 308 to
// `expect` first, then reach 200 the same way. `direct` must answer 200 at once, with no redirect followed.
interface CrawlStart {
  readonly url: string;
  readonly kind: "chain" | "redirect" | "direct";
  readonly expect: string;
}

// The `uniqueStarts` helper keeps the first start of each address.
function uniqueStarts(starts: readonly CrawlStart[]): CrawlStart[] {
  const seen = new Set<string>();
  return starts.filter((start) => {
    if (seen.has(start.url)) {
      return false;
    }
    seen.add(start.url);
    return true;
  });
}

// The `sitemapPaths` helper reduces each <loc> of a sitemap to its distinct path. It throws when the text is no urlset or lists no
// absolute location.
function sitemapPaths(xml: string): string[] {
  if (!/<urlset[\s>]/u.test(xml)) {
    throw new Error("sitemap: no urlset element");
  }
  const paths = new Set<string>();
  for (const match of xml.matchAll(/<loc>\s*(?<location>[^<]*?)\s*<\/loc>/gu)) {
    const loc = match[1] ?? "";
    try {
      paths.add(new globalThis.URL(loc).pathname);
    } catch {
      throw new Error(`sitemap: ${loc} is not an absolute URL`);
    }
  }
  if (paths.size === 0) {
    throw new Error("sitemap: lists no <loc> entries");
  }
  return [...paths];
}

/**
 * The number of addresses crawlSitemap requests for a sitemap, counted before any answer arrives.
 * @param {string} xml - The sitemap document containing the locations to crawl.
 * @returns {number} The distinct path count after reducing the locations to request paths.
 */
export function sitemapStartCount(xml: string): number {
  return sitemapPaths(xml).length;
}

// The `holdFirst` helper returns fetchOnce with its first call answered by `answer`, so the start's first address is requested once.
function holdFirst(fetchOnce: FetchOnce, answer: Reply): FetchOnce {
  let held: Reply | undefined = answer;
  return async (path) => {
    if (held === undefined) {
      return fetchOnce(path);
    }
    const reply = held;
    held = undefined;
    return reply;
  };
}

// The `applyKnownDeadEnd` helper gives a listed start its verdict. A listed start that reaches 200 is stale. A listed redirect start
// whose chain ends 404 at its recorded address passes, which also requires a correct first hop, since a wrong first
// hop leaves no second address. Any other outcome keeps its reason.
function applyKnownDeadEnd(start: CrawlStart, chain: Chain): Chain {
  const final = deadEndFinals.get(start.url);
  if (final === undefined) {
    return chain;
  }
  if (chain.reason === "") {
    return {
      ...chain,
      reason: `stale allowlist entry: ${start.url} now answers 200; remove it from knownOldSiteDeadEnds`,
    };
  }
  const last = chain.hops.at(-1);
  if (start.kind === "redirect" && last === final && chain.status === HTTP_STATUS_NOT_FOUND) {
    return { ...chain, reason: "" };
  }
  return chain;
}

// The `chainResult` helper builds one result. `first` is the first answer, when one arrived.
function chainResult(
  url: string,
  hops: readonly string[],
  first: Reply | undefined,
  status: number,
  reason: string,
): Chain {
  return { url, hops, firstStatus: first?.status ?? 0, firstLocation: first?.location ?? "", status, reason };
}

// The `clampConcurrency` helper keeps the worker count between 1 and maxCrawlConcurrency. A value that is not a number counts as 1.
function clampConcurrency(concurrency: number): number {
  return Math.min(Math.max(Math.trunc(concurrency) || 1, 1), maxCrawlConcurrency);
}

/**
 * The test timeout of a crawl of `starts` addresses at the given concurrency: the setup allowance plus one planned
 * request per round, where a round sends one address to each worker. It grows with the URL count, and concurrency is
 * clamped as crawlInventory and crawlSitemap clamp it.
 * @param {number} starts - The number of distinct addresses to request.
 * @param {number} concurrency - The requested worker count, subject to the crawl's limits.
 * @param {number} plannedRequestMs - Planned duration of a worker round in milliseconds.
 * @returns {number} The total test allowance in milliseconds, including setup.
 */
export function crawlBudgetMs(starts: number, concurrency: number, plannedRequestMs = crawlPlannedRequestMs): number {
  const rounds = Math.ceil(Math.max(0, starts) / clampConcurrency(concurrency));
  return crawlSetupAllowanceMs + rounds * plannedRequestMs;
}

/**
 * The test timeout a crawl step sets, from the number of addresses it requests. A crawl does not fit the config's 15 s
 * hang bound: on a CI runner the local crawl of every previous-site URL took 35.7 s, and on the development machine
 * 56.5 s. So a local run budgets its count at crawlLocalPlannedRequestMs with maxCrawlConcurrency, and a BASE_URL run
 * budgets at crawlPlannedRequestMs with liveCrawlConcurrency.
 * @param {number} starts - The number of addresses the step will crawl.
 * @param {string | undefined} baseUrl - The optional target override used to select the live or local budget.
 * @returns {number} The test timeout in milliseconds for that target.
 */
export function crawlTestTimeoutMs(starts: number, baseUrl?: string): number {
  if (!isLiveBaseUrl(baseUrl)) {
    return crawlBudgetMs(starts, maxCrawlConcurrency, crawlLocalPlannedRequestMs);
  }
  return crawlBudgetMs(starts, liveCrawlConcurrency, crawlPlannedRequestMs);
}

function compareCodeUnits(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

// The `sampleStarts` helper takes up to sampleSubPaths inventory URLs under the destination prefix, in sorted order. Each is requested
// at the source the pattern maps it from, and is expected to answer 308 to the URL itself.
function sampleStarts(from: string, to: string, urls: readonly string[]): CrawlStart[] {
  return [...urls]
    .toSorted(compareCodeUnits)
    .filter((url) => url.startsWith(`${to}/`))
    .slice(0, sampleSubPaths)
    .map((url): CrawlStart => ({ url: `${from}${url.slice(to.length)}`, kind: "redirect", expect: url }));
}

// The `redirectStarts` helper lists the starts one redirect row adds. A literal source is one start, expected to answer 308 to its
// location. A pattern source adds its bare root, expected to answer 308 to the destination prefix, and its samples.
function redirectStarts(row: InventoryRedirect, urls: readonly string[]): CrawlStart[] {
  if (!row.source.includes(":")) {
    return [{ url: row.source, kind: "redirect", expect: row.location }];
  }
  if (!row.source.endsWith(patternSuffix)) {
    return [];
  }
  const from = row.source.slice(0, -patternSuffix.length);
  const to = row.location.endsWith(patternSuffix) ? row.location.slice(0, -patternSuffix.length) : row.location;
  return [{ url: from, kind: "redirect", expect: to }, ...sampleStarts(from, to, urls)];
}

// The `inventoryStarts` helper lists each address the inventory names, once. The redirect starts come first, so a URL that is also a
// redirect source keeps its expectation.
function inventoryStarts(inventory: Inventory): CrawlStart[] {
  const starts: CrawlStart[] = inventory.redirects.flatMap((row) => redirectStarts(row, inventory.urls));
  for (const url of inventory.urls) {
    starts.push({ url, kind: "chain", expect: "" });
  }
  return uniqueStarts(starts);
}

/**
 * The number of addresses crawlInventory requests for an inventory, counted before any answer arrives.
 * @param {Inventory} inventory - The previous site's URLs and redirect inventory.
 * @returns {number} The deduplicated start count after expanding sampled redirect patterns.
 */
export function inventoryStartCount(inventory: Inventory): number {
  return inventoryStarts(inventory).length;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Follows one address's chain with one GET per address. A 200 is compatible; a 308 with a Location is followed while
 * hops stay within maxRedirectHops; a revisited address is a loop and fails without a request; any other status, a
 * missing Location, or a thrown fetch fails with the hops so far.
 * @param {FetchOnce} fetchOnce - A GET operation that returns the first response without following redirects.
 * @param {string} start - The initial address to request.
 * @returns {Promise<Chain>} The original address, visited hops, response statuses and compatibility outcome.
 */
export async function followChain(fetchOnce: FetchOnce, start: string): Promise<Chain> {
  const seen = new Set<string>([start]);
  const hops: string[] = [];
  // Each hop waits for the one before it, because the next address comes from this answer.
  const step = async (current: string, previous?: Reply): Promise<Chain> => {
    let reply: Reply;
    try {
      reply = await fetchOnce(current);
    } catch (error) {
      return chainResult(start, hops, previous, 0, `${current} request failed: ${messageOf(error)}`);
    }
    const first = previous ?? reply;
    if (reply.status === HTTP_STATUS_OK) {
      return chainResult(start, hops, first, HTTP_STATUS_OK, "");
    }
    if (reply.status !== HTTP_STATUS_PERMANENT_REDIRECT) {
      return chainResult(start, hops, first, reply.status, `${current} answered ${reply.status}, want 200 or 308`);
    }
    if (reply.location === "") {
      return chainResult(
        start,
        hops,
        first,
        HTTP_STATUS_PERMANENT_REDIRECT,
        `${current} answered 308 with no Location`,
      );
    }
    if (hops.length === maxRedirectHops) {
      return chainResult(
        start,
        hops,
        first,
        HTTP_STATUS_PERMANENT_REDIRECT,
        `more than ${maxRedirectHops} permanent redirects`,
      );
    }
    if (seen.has(reply.location)) {
      return chainResult(start, hops, first, HTTP_STATUS_PERMANENT_REDIRECT, `redirect loop back to ${reply.location}`);
    }
    seen.add(reply.location);
    hops.push(reply.location);
    return step(reply.location, first);
  };
  return step(start);
}

// The `checkStart` helper requests one start and returns its chain. A redirect start's first answer is checked before the chain
// continues from it, so that address is requested once.
async function checkStart(start: CrawlStart, fetchOnce: FetchOnce): Promise<Chain> {
  if (start.kind === "chain") {
    return followChain(fetchOnce, start.url);
  }
  let answer: Reply;
  try {
    answer = await fetchOnce(start.url);
  } catch (error) {
    return chainResult(start.url, [], undefined, 0, `${start.url} request failed: ${messageOf(error)}`);
  }
  if (start.kind === "direct") {
    const reason = answer.status === HTTP_STATUS_OK ? "" : `${start.url} answered ${answer.status}, want 200`;
    return chainResult(start.url, [], answer, answer.status, reason);
  }
  if (answer.status !== HTTP_STATUS_PERMANENT_REDIRECT) {
    return chainResult(start.url, [], answer, answer.status, `${start.url} answered ${answer.status}, want 308`);
  }
  if (answer.location !== start.expect) {
    return chainResult(
      start.url,
      [],
      answer,
      HTTP_STATUS_PERMANENT_REDIRECT,
      `first hop is ${answer.location}, want ${start.expect}`,
    );
  }
  return followChain(holdFirst(fetchOnce, answer), start.url);
}

// The `runCrawl` helper checks each start on a pool of workers, at most the clamped concurrency in flight, and reports the failures
// sorted by URL. The judge gives each chain its verdict before it counts as a failure.
async function runCrawl(
  starts: readonly CrawlStart[],
  fetchOnce: FetchOnce,
  concurrency: number,
  judge: (start: CrawlStart, chain: Chain) => Chain,
): Promise<CrawlReport> {
  const failures: CrawlFailure[] = [];
  let next = 0;
  // A worker checks its next start only after the previous one has finished, so each worker runs one check at a time.
  const worker = async (): Promise<void> => {
    const start = starts[next];
    if (start === undefined) {
      return;
    }
    next += 1;
    const chain = judge(start, await checkStart(start, fetchOnce));
    if (chain.reason !== "") {
      failures.push({
        url: chain.url,
        hops: chain.hops,
        firstStatus: chain.firstStatus,
        status: chain.status,
        reason: chain.reason,
      });
    }
    await worker();
  };
  await Promise.all(Array.from({ length: clampConcurrency(concurrency) }, worker));
  failures.sort((a, b) => compareCodeUnits(a.url, b.url));
  return { checked: starts.length, failures };
}

/**
 * Crawls the inventory's targets: every `urls` entry, every redirect source without a colon, and for each source
 * ending `/:path*` its bare root and up to two sample sub-paths. Starts are deduplicated, and `concurrency` is clamped
 * to maxCrawlConcurrency. A listed start is judged by knownOldSiteDeadEnds.
 * @param {Inventory} inventory - The previous site's committed address and redirect inventory.
 * @param {FetchOnce} fetchOnce - A single-response GET operation for each crawl request.
 * @param {number} concurrency - Requested simultaneous workers, clamped to the crawl limit.
 * @returns {Promise<CrawlReport>} The number of starts checked and each failed compatibility check.
 */
export async function crawlInventory(
  inventory: Inventory,
  fetchOnce: FetchOnce,
  concurrency: number,
): Promise<CrawlReport> {
  return runCrawl(inventoryStarts(inventory), fetchOnce, concurrency, applyKnownDeadEnd);
}

/**
 * Parses each `<loc>` of a sitemap, reduces it to its path, and GETs each distinct path once with no redirect follow;
 * a path fails unless it answers 200. An empty or unparseable sitemap throws.
 * @param {string} xml - The sitemap document containing the locations to crawl.
 * @param {FetchOnce} fetchOnce - A GET operation that does not follow redirects.
 * @param {number} concurrency - Requested simultaneous workers, clamped to the crawl limit.
 * @returns {Promise<CrawlReport>} The distinct path count and the starts that failed the direct 200 check.
 */
export async function crawlSitemap(xml: string, fetchOnce: FetchOnce, concurrency: number): Promise<CrawlReport> {
  const starts = sitemapPaths(xml).map((url): CrawlStart => ({ url, kind: "direct", expect: "" }));
  return runCrawl(starts, fetchOnce, concurrency, (_start, chain) => chain);
}
