import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { requireText } from "./helpers";
import { promises } from "node:fs";
import path from "node:path";

// Shared HTTP contract steps: each visit records the status, headers, and body
// of one public request, and the assertions read that record.

// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Each page title ends with the site name
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The home page meta description describes the platform
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The about page meta description comes from its summary
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The updates listing has its own meta description
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: An update page meta description comes from its summary
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: A page without its own description uses the site description
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Section index files are not published as updates
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: The About page shows each heading once
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Headings in a page carry anchor ids
// @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Readiness answers ready once the about page and an update are loaded
// @scenario specs/apps/ose/www/behaviours/backend/static-assets/static-assets.feature: The week-38 update image is served
// @scenario specs/apps/ose/www/behaviours/backend/static-assets/static-assets.feature: The favicon is served
// @scenario specs/apps/ose/www/behaviours/backend/static-assets/static-assets.feature: The mermaid script is served from the site origin
// @scenario specs/apps/ose/www/behaviours/backend/static-assets/static-assets.feature: Static assets carry a cache lifetime
// @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Pages carry the security headers
// @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Feed, sitemap, robots, and health responses carry the security headers
// @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Unknown URLs carry the security headers
// @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Static assets carry the security headers
// @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: A trailing slash on a page URL redirects to the bare URL
// @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: A trailing slash on an update URL redirects to the bare URL
// @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: The canonical link names the bare URL of the page
// @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: An unknown page renders the message inside the site layout
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The sitemap lists the updates listing page
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap update entries carry last-modified dates
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap URLs have no trailing slash
// @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The sitemap and robots responses are cacheable
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed item links and guids keep the trailing slash of the reference feed
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed is served as application/xml like the reference feed
// @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed response is cacheable

interface Recorded {
  status: number;
  headers: Record<string, string>;
  body: string;
}

let last: Recorded | undefined;

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof When>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Request = StepFixtures["request"];

interface RequestFixtures {
  readonly request: Readonly<Pick<Request, "get">>;
}

async function visit(request: RequestFixtures["request"], target: string, maxRedirects?: number): Promise<void> {
  const response = await request.get(target, maxRedirects === undefined ? undefined : { maxRedirects });
  last = { status: response.status(), headers: response.headers(), body: await response.text() };
}

function recorded(): Recorded {
  expect(last, "a request must be made first").toBeDefined();
  if (last === undefined) {
    throw new TypeError("a request must be made first");
  }
  return last;
}

const SECURITY_HEADERS: Record<string, string> = {
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=63072000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "x-xss-protection": "1; mode=block",
};

// The fixture corpus the e2e build compiles in (apps/ose-www/tests/e2e-fixtures/content, named by config/e2e.exs and
// config/gate.exs). The suite runs from its package directory, and the read below throws when the fixture is missing.
const fixtureContentDir = path.resolve(process.cwd(), "../ose-www/tests/e2e-fixtures/content");
const fixtureUpdatesDir = path.join(fixtureContentDir, "updates");

Given("the updates directory contains a section index file named {string}", async ({}: object, name: string) => {
  expect(await promises.readdir(fixtureUpdatesDir)).toContain(name);
});

When("a visitor requests the path {string}", async ({ request }: RequestFixtures, target: string) => {
  await visit(request, target);
});

When(
  "a visitor requests the path {string} without following redirects",
  async ({ request }: RequestFixtures, target: string) => {
    await visit(request, target, 0);
  },
);

Then("no update title {string} is listed", async ({ request }: RequestFixtures, title: string) => {
  await visit(request, "/updates");
  expect(recorded().body).not.toContain(title);
});

Then("the path response status is {int}", async ({}: object, status: number) => {
  expect(recorded().status).toBe(status);
});

Then("the path response content type starts with {string}", async ({}: object, prefix: string) => {
  expect(recorded().headers["content-type"] ?? "").toMatch(
    new RegExp(`^${prefix.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)}`, "u"),
  );
});

Then("the path response content type is {string}", async ({}: object, contentType: string) => {
  expect(recorded().headers["content-type"]).toBe(contentType);
});

Then("the path response has a max-age of {int} seconds", async ({}: object, seconds: number) => {
  expect(recorded().headers["cache-control"]).toBe(`public, max-age=${seconds}`);
});

Then("the path response has a max-age of at least {int} seconds", async ({}: object, seconds: number) => {
  const match = /max-age=(?<seconds>\d+)/u.exec(recorded().headers["cache-control"] ?? "");
  expect(match).not.toBeNull();
  expect(Number(match?.[1])).toBeGreaterThanOrEqual(seconds);
});

Then("the path response carries the security headers", async () => {
  const { headers } = recorded();
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    expect(headers[name], name).toBe(value);
  }
  expect(headers["content-security-policy"] ?? "").toContain("script-src 'self'");
});

Then("the path response header {string} is {string}", async ({}: object, name: string, value: string) => {
  expect(recorded().headers[name.toLowerCase()]).toBe(value);
});

Then("the path response body contains the canonical link {string}", async ({}: object, href: string) => {
  expect(recorded().body).toContain(`<link rel="canonical" href="${href}"`);
});

Then("the path response body contains the site navigation", async () => {
  expect(recorded().body).toContain('<nav aria-label="Main navigation">');
});

Then("the path response body contains {string}", async ({}: object, text: string) => {
  expect(recorded().body).toContain(text);
});

Then("the heading {string} appears once in the page", async ({ request }: RequestFixtures, text: string) => {
  await visit(request, "/about");
  const occurrences = recorded().body.split(`>${text}</h`).length - 1;
  expect(occurrences).toBe(1);
});

Then(
  "the heading {string} has the anchor id {string}",
  async ({ request }: RequestFixtures, text: string, id: string) => {
    await visit(request, "/about");
    expect(recorded().body).toMatch(new RegExp(`<h[1-6] id="${id}">${text}</h[1-6]>`, "u"));
  },
);

Then("the sitemap contains a URL for the updates page", async ({ request }: RequestFixtures) => {
  await visit(request, "/sitemap.xml");
  expect(recorded().body).toMatch(/<loc>[^<]*\/updates<\/loc>/u);
});

Then("each sitemap update entry has a last-modified date", async ({ request }: RequestFixtures) => {
  await visit(request, "/sitemap.xml");
  const entries = [
    ...recorded().body.matchAll(/<url><loc>(?<location>[^<]*\/updates\/[^<]+)<\/loc>(?<metadata>.*?)<\/url>/gu),
  ];
  expect(entries.length).toBeGreaterThan(0);
  for (const entry of entries) {
    expect(entry[2], entry[1]).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/u);
  }
});

Then("no sitemap URL ends with a slash", async ({ request }: RequestFixtures) => {
  await visit(request, "/sitemap.xml");
  const locs = [...recorded().body.matchAll(/<loc>(?<location>[^<]*)<\/loc>/gu)].map((match: readonly string[]) =>
    requireText(match[1], "sitemap URL"),
  );
  expect(locs.length).toBeGreaterThan(0);
  for (const loc of locs) {
    expect(loc.endsWith("/"), loc).toBe(false);
  }
});

Then("every feed item link and guid is an update URL with a trailing slash", async ({ request }: RequestFixtures) => {
  await visit(request, "/feed.xml");
  const urls = [...recorded().body.matchAll(/<(?<tag>link|guid)>(?<url>[^<]+)<\/\k<tag>>/gu)]
    .map((match: readonly string[]) => requireText(match[2], "feed link"))
    .filter((url) => url.includes("/updates/") && url !== "https://www.oseplatform.com/updates/");
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) {
    expect(url.endsWith("/"), url).toBe(true);
  }
});

Then("the path response has the title {string}", async ({}: object, title: string) => {
  expect(recorded().body).toContain(`<title>${title}</title>`);
});

Then("the path response has the meta description {string}", async ({}: object, description: string) => {
  const match = /<meta name="description" content="(?<description>[^"]*)"/u.exec(recorded().body);
  expect(match?.[1]).toBe(description);
});
