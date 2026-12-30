// Copyright (c) 2026 wahidyankf
// The content-independent smoke suite for the published OSE Platform image. Every check reads the site through its HTTP
// answers, and none names a page of any particular content, so the suite holds for the image built from the site's own
// content. The full suites run against a second image of the same Dockerfile (see scripts/ose-www-image-smoke.test.mjs).

import { isEntryPoint } from "./entry-point.mjs";

// The five headers every answer of the release carries, with the exact values the release sets.
export const SECURITY_HEADERS = Object.freeze({
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=63072000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "x-xss-protection": "1; mode=block",
});

const HTTP_OK = 200;
const HTTP_MOVED_PERMANENTLY = 301;
const HTTP_NOT_FOUND = 404;
const EXIT_USAGE = 2;
const FIRST_ARGUMENT = 2;

const HEADING = /<h1[\s>]/u;

// The release answers /health with its status as JSON: {"status":"ok"}.
/**
 * @param {string} body
 * @returns {boolean}
 */
function reportsOk(body) {
  try {
    /** @type {unknown} */
    const parsed = JSON.parse(body);
    return typeof parsed === "object" && parsed !== null && "status" in parsed && parsed.status === "ok";
  } catch {
    return false;
  }
}
const TITLE = /<title>[^<]+<\/title>/u;
const USER_AGENT = /user-agent/iu;

/**
 * The pathnames of the URLs a pattern captures. The pattern names its capture `value`.
 * @param {string} body
 * @param {RegExp} pattern
 * @returns {string[]}
 */
function pathsOf(body, pattern) {
  return [...body.matchAll(pattern)].map((match) => new URL(String(match.groups?.value)).pathname);
}

/**
 * Checks a running OSE Platform site. Resolves to the number of checks made and the failures, each naming its URL.
 * @param {string} baseUrl - the origin of the site, for example http://127.0.0.1:3310
 * @param {(url: URL, init?: RequestInit) => Promise<Response>} [request] - the HTTP client; fetch by default
 * @returns {Promise<{ checks: number, failures: string[] }>}
 */
export async function smoke(baseUrl, request = fetch) {
  /** @type {string[]} */
  const failures = [];
  let checks = 0;
  /**
   * @param {boolean} passed
   * @param {string} message
   * @returns {void}
   */
  const check = (passed, message) => {
    checks += 1;
    if (!passed) {
      failures.push(message);
    }
  };
  /**
   * @param {string} path
   * @param {RequestInit} [init]
   * @returns {Promise<{ status: number, body: string, location: string }>}
   */
  const ask = async (path, init = {}) => {
    const response = await request(new URL(path, baseUrl), { redirect: "manual", ...init });
    const body = await response.text();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      check(response.headers.get(name) === value, `${path}: header ${name} is not ${value}`);
    }
    return { status: response.status, body, location: response.headers.get("location") ?? "" };
  };
  /**
   * @param {string} path
   * @param {number} expected
   * @param {RequestInit} [init]
   * @returns {Promise<{ status: number, body: string, location: string }>}
   */
  const status = async (path, expected, init) => {
    const answer = await ask(path, init);
    check(answer.status === expected, `${path}: status ${answer.status}, expected ${expected}`);
    return answer;
  };

  const health = await status("/health", HTTP_OK);
  check(reportsOk(health.body), '/health does not report {"status":"ok"}');
  await status("/readyz", HTTP_OK);

  const home = await status("/", HTTP_OK);
  check(TITLE.test(home.body), "/ has no title");
  check(home.body.includes("<nav"), "/ has no navigation");
  const [about, updates] = await Promise.all([status("/about", HTTP_OK), status("/updates", HTTP_OK)]);
  check(HEADING.test(about.body), "/about has no heading");
  check(HEADING.test(updates.body), "/updates has no heading");

  const sitemap = await status("/sitemap.xml", HTTP_OK);
  const listed = pathsOf(sitemap.body, /<loc>(?<value>[^<]+)<\/loc>/gu);
  check(listed.includes("/about"), "sitemap lists no about page");
  check(
    listed.some((path) => path.startsWith("/updates/")),
    "sitemap lists no update",
  );
  await Promise.all(listed.map((path) => status(path, HTTP_OK)));

  const feed = await status("/feed.xml", HTTP_OK);
  check(feed.body.includes("<rss"), "/feed.xml is not an RSS feed");
  const items = pathsOf(feed.body, /<item>[\s\S]*?<link>(?<value>[^<]+)<\/link>/gu);
  check(items.length > 0, "feed has no items");
  // A feed link carries the trailing slash of the reference feed; the release redirects it to the canonical path.
  const answers = await Promise.all(items.map(async (path) => ({ path, answer: await ask(path) })));
  for (const { path, answer } of answers) {
    const canonical = path.replace(/\/$/u, "");
    check(
      answer.status === HTTP_MOVED_PERMANENTLY && answer.location.endsWith(canonical),
      `${path}: status ${answer.status}, expected a redirect to ${canonical}`,
    );
  }

  const robots = await status("/robots.txt", HTTP_OK);
  check(USER_AGENT.test(robots.body), "/robots.txt has no user-agent rule");

  await status("/search", HTTP_OK);
  await status("/search?q=platform", HTTP_OK);
  await status("/api/graphql", HTTP_NOT_FOUND, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: "{ updates { slug } }" }),
  });
  await status("/no-such-page-for-the-smoke-suite", HTTP_NOT_FOUND);
  await status("/updates/_index", HTTP_NOT_FOUND);

  return { checks, failures };
}

/**
 * The command line: `node scripts/ose-www-image-smoke.mjs <base-url>`. It fails on a missing URL, on a site that cannot be
 * reached, and on any failed check, so a dead or unchecked image cannot pass.
 * @param {string[]} argv - the arguments after the script
 * @param {{ request: (url: URL, init?: RequestInit) => Promise<Response>, out: (line: string) => void, err: (line: string) => void }} io
 * @returns {Promise<number>} the exit code
 */
export async function main(argv, { request, out, err }) {
  const [baseUrl] = argv;
  if (baseUrl === undefined) {
    err("usage: ose-www-image-smoke.mjs <base-url>, for example http://127.0.0.1:3310");
    return EXIT_USAGE;
  }
  let result;
  try {
    result = await smoke(baseUrl, request);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    err(`cannot reach ${baseUrl}: ${reason}`);
    return 1;
  }
  if (result.failures.length > 0) {
    for (const failure of result.failures) {
      err(failure);
    }
    err(`${result.failures.length} of ${result.checks} checks failed`);
    return 1;
  }
  out(`${result.checks} checks passed, 0 failed`);
  return 0;
}

/**
 * A writer that sends each line, with its newline, to a stream.
 * @param {NodeJS.WriteStream} stream
 * @returns {(line: string) => void}
 */
function lineWriter(stream) {
  return (line) => stream.write(`${line}\n`);
}

if (isEntryPoint(import.meta.filename)) {
  process.exitCode = await main(process.argv.slice(FIRST_ARGUMENT), {
    request: fetch,
    out: lineWriter(process.stdout),
    err: lineWriter(process.stderr),
  });
}
