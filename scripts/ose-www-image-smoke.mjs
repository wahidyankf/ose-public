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

const HEADING = /<h1[\s>]/u;

// The release answers /health with its status as JSON: {"status":"ok"}.
function reportsOk(body) {
  try {
    return JSON.parse(body).status === "ok";
  } catch {
    return false;
  }
}
const TITLE = /<title>[^<]+<\/title>/u;
const USER_AGENT = /user-agent/iu;

/**
 * Checks a running OSE Platform site. Resolves to the number of checks made and the failures, each naming its URL.
 * @param {string} baseUrl - the origin of the site, for example http://127.0.0.1:3310
 * @param {(url: URL, init?: RequestInit) => Promise<Response>} [request] - the HTTP client; fetch by default
 * @returns {Promise<{ checks: number, failures: string[] }>}
 */
export async function smoke(baseUrl, request = fetch) {
  const failures = [];
  let checks = 0;
  const check = (passed, message) => {
    checks += 1;
    if (!passed) {
      failures.push(message);
    }
  };
  const ask = async (path, init = {}) => {
    const response = await request(new URL(path, baseUrl), { redirect: "manual", ...init });
    const body = await response.text();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      check(response.headers.get(name) === value, `${path}: header ${name} is not ${value}`);
    }
    return { status: response.status, body, location: response.headers.get("location") ?? "" };
  };
  const status = async (path, expected, init) => {
    const answer = await ask(path, init);
    check(answer.status === expected, `${path}: status ${answer.status}, expected ${expected}`);
    return answer;
  };

  const health = await status("/health", 200);
  check(reportsOk(health.body), '/health does not report {"status":"ok"}');
  await status("/readyz", 200);

  const home = await status("/", 200);
  check(TITLE.test(home.body), "/ has no title");
  check(home.body.includes("<nav"), "/ has no navigation");
  for (const path of ["/about", "/updates"]) {
    const page = await status(path, 200);
    check(HEADING.test(page.body), `${path} has no heading`);
  }

  const sitemap = await status("/sitemap.xml", 200);
  const listed = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((match) => new URL(match[1]).pathname);
  check(listed.includes("/about"), "sitemap lists no about page");
  check(
    listed.some((path) => path.startsWith("/updates/")),
    "sitemap lists no update",
  );
  for (const path of listed) {
    await status(path, 200);
  }

  const feed = await status("/feed.xml", 200);
  check(feed.body.includes("<rss"), "/feed.xml is not an RSS feed");
  const items = [...feed.body.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/gu)].map(
    (match) => new URL(match[1]).pathname,
  );
  check(items.length > 0, "feed has no items");
  // A feed link carries the trailing slash of the reference feed; the release redirects it to the canonical path.
  for (const path of items) {
    const answer = await ask(path);
    const canonical = path.replace(/\/$/u, "");
    check(
      answer.status === 301 && answer.location.endsWith(canonical),
      `${path}: status ${answer.status}, expected a redirect to ${canonical}`,
    );
  }

  const robots = await status("/robots.txt", 200);
  check(USER_AGENT.test(robots.body), "/robots.txt has no user-agent rule");

  await status("/search", 200);
  await status("/search?q=platform", 200);
  await status("/api/graphql", 404, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: "{ updates { slug } }" }),
  });
  await status("/no-such-page-for-the-smoke-suite", 404);
  await status("/updates/_index", 404);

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
    return 2;
  }
  let result;
  try {
    result = await smoke(baseUrl, request);
  } catch (error) {
    err(`cannot reach ${baseUrl}: ${error.message}`);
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

if (isEntryPoint(import.meta.filename)) {
  process.exitCode = await main(process.argv.slice(2), { request: fetch, out: console.log, err: console.error });
}
