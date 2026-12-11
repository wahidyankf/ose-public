import { existsSync } from "node:fs";
import path from "node:path";
import { expect, type APIRequestContext } from "@playwright/test";
import { createBdd } from "playwright-bdd";

// Shared HTTP contract steps: each visit records the status, headers, and body
// of one public request, and the assertions read that record.

// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Each page title ends with the site name
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The home page meta description describes the platform
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The about page meta description comes from its summary
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The updates listing has its own meta description
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: An update page meta description comes from its summary
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: A page without its own description uses the site description
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Section index files are not published as updates
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The About page shows each heading once
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Headings in a page carry anchor ids
// @scenario specs/apps/ose/web/behaviours/backend/health/health.feature: Readiness answers ready once the about page and an update are loaded
// @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The week-38 update image is served
// @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The favicon is served
// @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The mermaid script is served from the site origin
// @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: Static assets carry a cache lifetime
// @scenario specs/apps/ose/web/behaviours/backend/security/security-headers.feature: Pages carry the security headers
// @scenario specs/apps/ose/web/behaviours/backend/security/security-headers.feature: Feed, sitemap, robots, and health responses carry the security headers
// @scenario specs/apps/ose/web/behaviours/backend/security/security-headers.feature: Unknown URLs carry the security headers
// @scenario specs/apps/ose/web/behaviours/backend/security/security-headers.feature: Static assets carry the security headers
// @scenario specs/apps/ose/web/behaviours/backend/routing/routing.feature: A trailing slash on a page URL redirects to the bare URL
// @scenario specs/apps/ose/web/behaviours/backend/routing/routing.feature: A trailing slash on an update URL redirects to the bare URL
// @scenario specs/apps/ose/web/behaviours/backend/routing/routing.feature: The canonical link names the bare URL of the page
// @scenario specs/apps/ose/web/behaviours/backend/routing/routing.feature: An unknown page renders the message inside the site layout
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The sitemap lists the updates listing page
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap update entries carry last-modified dates
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap URLs have no trailing slash
// @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The sitemap and robots responses are cacheable
// @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Feed item links and guids keep the trailing slash of the reference feed
// @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: The feed is served as application/xml like the reference feed
// @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: The feed response is cacheable

type Recorded = { status: number; headers: Record<string, string>; body: string };

let last: Recorded | undefined;

const { Given, When, Then } = createBdd();

async function visit(request: APIRequestContext, target: string, maxRedirects?: number): Promise<void> {
  const response = await request.get(target, maxRedirects === undefined ? undefined : { maxRedirects });
  last = { status: response.status(), headers: response.headers(), body: await response.text() };
}

function recorded(): Recorded {
  expect(last, "a request must be made first").toBeDefined();
  return last as Recorded;
}

const SECURITY_HEADERS: Record<string, string> = {
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=63072000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "x-xss-protection": "1; mode=block",
};

Given("the updates directory contains a section index file named {string}", async ({}, name: string) => {
  const dir = process.env["OSE_WEB_CONTENT_DIR"];
  expect(dir).toBeTruthy();
  expect(existsSync(path.join(dir as string, "updates", name))).toBe(true);
});

When("a visitor requests the path {string}", async ({ request }, target: string) => {
  await visit(request, target);
});

When("a visitor requests the path {string} without following redirects", async ({ request }, target: string) => {
  await visit(request, target, 0);
});

Then("no update title {string} is listed", async ({ request }, title: string) => {
  await visit(request, "/updates");
  expect(recorded().body).not.toContain(title);
});

Then("the path response status is {int}", async ({}, status: number) => {
  expect(recorded().status).toBe(status);
});

Then("the path response content type starts with {string}", async ({}, prefix: string) => {
  expect(recorded().headers["content-type"] ?? "").toMatch(
    new RegExp(`^${prefix.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&")}`),
  );
});

Then("the path response has a max-age of at least {int} seconds", async ({}, seconds: number) => {
  const match = /max-age=(\d+)/.exec(recorded().headers["cache-control"] ?? "");
  expect(match).not.toBeNull();
  expect(Number(match?.[1])).toBeGreaterThanOrEqual(seconds);
});

Then("the path response carries the security headers", async ({}) => {
  const headers = recorded().headers;
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    expect(headers[name], name).toBe(value);
  }
  expect(headers["content-security-policy"] ?? "").toContain("script-src 'self'");
});

Then("the path response header {string} is {string}", async ({}, name: string, value: string) => {
  expect(recorded().headers[name.toLowerCase()]).toBe(value);
});

Then("the path response body contains the canonical link {string}", async ({}, href: string) => {
  expect(recorded().body).toContain(`<link rel="canonical" href="${href}"`);
});

Then("the path response body contains the site navigation", async ({}) => {
  expect(recorded().body).toContain('<nav aria-label="Main navigation">');
});

Then("the path response body contains {string}", async ({}, text: string) => {
  expect(recorded().body).toContain(text);
});

Then("the heading {string} appears once in the page", async ({ request }, text: string) => {
  await visit(request, "/about");
  const occurrences = recorded().body.split(`>${text}</h`).length - 1;
  expect(occurrences).toBe(1);
});

Then("the heading {string} has the anchor id {string}", async ({ request }, text: string, id: string) => {
  await visit(request, "/about");
  expect(recorded().body).toMatch(new RegExp(`<h[1-6] id="${id}">${text}</h[1-6]>`));
});

Then("the sitemap contains a URL for the updates page", async ({ request }) => {
  await visit(request, "/sitemap.xml");
  expect(recorded().body).toMatch(/<loc>[^<]*\/updates<\/loc>/);
});

Then("each sitemap update entry has a last-modified date", async ({ request }) => {
  await visit(request, "/sitemap.xml");
  const entries = [...recorded().body.matchAll(/<url><loc>([^<]*\/updates\/[^<]+)<\/loc>(.*?)<\/url>/g)];
  expect(entries.length).toBeGreaterThan(0);
  for (const entry of entries) {
    expect(entry[2], entry[1]).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  }
});

Then("no sitemap URL ends with a slash", async ({ request }) => {
  await visit(request, "/sitemap.xml");
  const locs = [...recorded().body.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1] as string);
  expect(locs.length).toBeGreaterThan(0);
  for (const loc of locs) {
    expect(loc.endsWith("/"), loc).toBe(false);
  }
});

Then("every feed item link and guid is an update URL with a trailing slash", async ({ request }) => {
  await visit(request, "/feed.xml");
  const urls = [...recorded().body.matchAll(/<(link|guid)>([^<]+)<\/\1>/g)]
    .map((match) => match[2] as string)
    .filter((url) => url.includes("/updates/") && url !== "https://www.oseplatform.com/updates/");
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) {
    expect(url.endsWith("/"), url).toBe(true);
  }
});

Then("the path response has the title {string}", async ({}, title: string) => {
  expect(recorded().body).toContain(`<title>${title}</title>`);
});

Then("the path response has the meta description {string}", async ({}, description: string) => {
  const match = /<meta name="description" content="([^"]*)"/.exec(recorded().body);
  expect(match?.[1]).toBe(description);
});
