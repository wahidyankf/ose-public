import type { APIRequestContext } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";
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

const { Given: given, When: when, Then: then } = createBdd();
const { expect } = test;

async function visit(request: APIRequestContext, target: string, maxRedirects?: number): Promise<void> {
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

given(
  "the updates directory contains a section index file named {string}",
  async ({ request: _request }: { readonly request: APIRequestContext }, name: string) => {
    expect(await promises.readdir(fixtureUpdatesDir)).toContain(name);
  },
);

when(
  "a visitor requests the path {string}",
  async ({ request }: { readonly request: APIRequestContext }, target: string) => {
    await visit(request, target);
  },
);

when(
  "a visitor requests the path {string} without following redirects",
  async ({ request }: { readonly request: APIRequestContext }, target: string) => {
    await visit(request, target, 0);
  },
);

then(
  "no update title {string} is listed",
  async ({ request }: { readonly request: APIRequestContext }, title: string) => {
    await visit(request, "/updates");
    expect(recorded().body).not.toContain(title);
  },
);

then(
  "the path response status is {int}",
  ({ request: _request }: { readonly request: APIRequestContext }, status: number) => {
    expect(recorded().status).toBe(status);
  },
);

then(
  "the path response content type starts with {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, prefix: string) => {
    expect(recorded().headers["content-type"] ?? "").toMatch(
      new RegExp(`^${prefix.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)}`, "u"),
    );
  },
);

then(
  "the path response content type is {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, contentType: string) => {
    expect(recorded().headers["content-type"]).toBe(contentType);
  },
);

then(
  "the path response has a max-age of {int} seconds",
  ({ request: _request }: { readonly request: APIRequestContext }, seconds: number) => {
    expect(recorded().headers["cache-control"]).toBe(`public, max-age=${seconds}`);
  },
);

then(
  "the path response has a max-age of at least {int} seconds",
  ({ request: _request }: { readonly request: APIRequestContext }, seconds: number) => {
    const match = /max-age=(?<seconds>\d+)/u.exec(recorded().headers["cache-control"] ?? "");
    expect(match).not.toBeNull();
    expect(Number(match?.groups?.seconds)).toBeGreaterThanOrEqual(seconds);
  },
);

then(
  "the path response carries the security headers",
  ({ request: _request }: { readonly request: APIRequestContext }) => {
    const { headers } = recorded();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(headers[name], name).toBe(value);
    }
    expect(headers["content-security-policy"] ?? "").toContain("script-src 'self'");
  },
);

then(
  "the path response header {string} is {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, name: string, value: string) => {
    expect(recorded().headers[name.toLowerCase()]).toBe(value);
  },
);

then(
  "the path response body contains the canonical link {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, href: string) => {
    expect(recorded().body).toContain(`<link rel="canonical" href="${href}"`);
  },
);

then(
  "the path response body contains the site navigation",
  ({ request: _request }: { readonly request: APIRequestContext }) => {
    expect(recorded().body).toContain('<nav aria-label="Main navigation">');
  },
);

then(
  "the path response body contains {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, text: string) => {
    expect(recorded().body).toContain(text);
  },
);

then(
  "the heading {string} appears once in the page",
  async ({ request }: { readonly request: APIRequestContext }, text: string) => {
    await visit(request, "/about");
    const occurrences = recorded().body.split(`>${text}</h`).length - 1;
    expect(occurrences).toBe(1);
  },
);

then(
  "the heading {string} has the anchor id {string}",
  async ({ request }: { readonly request: APIRequestContext }, text: string, id: string) => {
    await visit(request, "/about");
    expect(recorded().body).toMatch(new RegExp(`<h[1-6] id="${id}">${text}</h[1-6]>`, "u"));
  },
);

then(
  "the sitemap contains a URL for the updates page",
  async ({ request }: { readonly request: APIRequestContext }) => {
    await visit(request, "/sitemap.xml");
    expect(recorded().body).toMatch(/<loc>[^<]*\/updates<\/loc>/u);
  },
);

then(
  "each sitemap update entry has a last-modified date",
  async ({ request }: { readonly request: APIRequestContext }) => {
    await visit(request, "/sitemap.xml");
    const entries = [
      ...recorded().body.matchAll(/<url><loc>(?<location>[^<]*\/updates\/[^<]+)<\/loc>(?<body>.*?)<\/url>/gu),
    ];
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.groups?.body, entry.groups?.location).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/u);
    }
  },
);

then("no sitemap URL ends with a slash", async ({ request }: { readonly request: APIRequestContext }) => {
  await visit(request, "/sitemap.xml");
  const locs = [...recorded().body.matchAll(/<loc>(?<location>[^<]*)<\/loc>/gu)].map(
    ({ groups }: { readonly groups?: Readonly<Record<string, string>> | undefined }) => groups?.location ?? "",
  );
  expect(locs.length).toBeGreaterThan(0);
  for (const loc of locs) {
    expect(loc.endsWith("/"), loc).toBe(false);
  }
});

then(
  "every feed item link and guid is an update URL with a trailing slash",
  async ({ request }: { readonly request: APIRequestContext }) => {
    await visit(request, "/feed.xml");
    const urls = [...recorded().body.matchAll(/<(?<tag>link|guid)>(?<url>[^<]+)<\/\k<tag>>/gu)]
      .map(({ groups }: { readonly groups?: Readonly<Record<string, string>> | undefined }) => groups?.url ?? "")
      .filter((url) => url.includes("/updates/") && url !== "https://www.oseplatform.com/updates/");
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.endsWith("/"), url).toBe(true);
    }
  },
);

then(
  "the path response has the title {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, title: string) => {
    expect(recorded().body).toContain(`<title>${title}</title>`);
  },
);

then(
  "the path response has the meta description {string}",
  ({ request: _request }: { readonly request: APIRequestContext }, description: string) => {
    const match = /<meta name="description" content="(?<description>[^"]*)"/u.exec(recorded().body);
    expect(match?.groups?.description).toBe(description);
  },
);
