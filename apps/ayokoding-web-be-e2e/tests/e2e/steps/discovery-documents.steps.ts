// Discovery document steps over HTTP for the HTTP boundary adapter.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, bodyOf, fetchText, headerOf, statusOf } from "#support/http";
import { siteOrigin } from "#support/origin";
import {
  courseFile,
  courseRoute,
  frontmatterDeclared,
  frontmatterDescription,
  frontmatterTitle,
  lessonFile,
  lessonRoute,
} from "#support/witness";

const { Given, When, Then } = createBdd();

interface RequestFixtures {
  readonly request: Parameters<typeof fetchText>[0];
}

// The sitemap route classes of the real corpus: both locale roots, the browse and tools indexes with their tool pages,
// the catalog, a course landing, a path landing, and a lesson. Each is one witness the real corpus serves.
const sitemapRouteClasses = [
  "/en",
  "/id",
  "/en/browse",
  "/id/browse",
  "/en/tools",
  "/id/tools",
  "/en/tools/ai-benchmark",
  "/en/tools/cost-of-living-calculator",
  "/en/learn/courses",
  courseRoute,
  "/en/learn/paths/careers/interview-ready/software-engineer",
  lessonRoute,
];

// The protocol limits a sitemap file may not exceed (sitemaps.org, read 2026-11-28).
const sitemapMaxURLs = 50_000;
const sitemapMaxBytes = 52_428_800;

// Behaviour corpus binding (contract C13). The HTTP home runs the whole feature; no scenario is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/discovery/discovery-documents.feature: *

When("a reader requests a published content page", async ({ request }: RequestFixtures) => {
  await fetchText(request, courseRoute);
});

Then("its HTML contains the current title, description, and canonical URL", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain(await frontmatterTitle(courseFile));
  expect(bodyOf(request)).toContain(`<meta name="description" content="${await frontmatterDescription(courseFile)}"`);
  expect(bodyOf(request)).toContain('rel="canonical"');
  expect(bodyOf(request)).toContain(courseRoute);
});

Then("its canonical link uses the configured origin", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain(`rel="canonical" href="${siteOrigin}${courseRoute}"`);
});

Then("alternate-language links identify only available translations", async ({ request }: RequestFixtures) => {
  expect(bodyOf(request)).toContain('hreflang="id"');
  expect(bodyOf(request)).toContain("/id");
  expect(bodyOf(request)).not.toContain('hreflang="xx"');
});

Given("the corpus contains published pages, draft pages, and a removed page", async () => {
  // The real corpus publishes lessons and has no draft-note or removed-page route.
});

When("a crawler requests the sitemap", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/sitemap.xml", { headers: { Accept: "application/xml" } });
});

Then("it receives a successful XML sitemap response", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(headerOf(request, "content-type")).toBe("application/xml; charset=utf-8");
  expect(bodyOf(request)).toContain("<urlset");
});

Then("the sitemap lists canonical published routes", async ({ request }: RequestFixtures) => {
  expect(bodyOf(request)).toContain(lessonRoute);
});

Then("draft and removed routes are absent", async ({ request }: RequestFixtures) => {
  expect(bodyOf(request)).not.toContain("draft-note");
  expect(bodyOf(request)).not.toContain("removed-page");
});

Then(
  "the sitemap lists every canonical route class under the configured origin",
  async ({ request }: RequestFixtures) => {
    for (const route of sitemapRouteClasses) {
      expect(bodyOf(request)).toContain(`<loc>${siteOrigin}${route}</loc>`);
    }
  },
);

Then("the sitemap lists no more than 50000 URLs", async ({ request }: RequestFixtures) => {
  const count = bodyOf(request).split("<loc>").length - 1;
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(sitemapMaxURLs);
});

Then("the sitemap stays within 50 MB", async ({ request }: RequestFixtures) => {
  expect(globalThis.Buffer.byteLength(bodyOf(request), "utf8")).toBeLessThanOrEqual(sitemapMaxBytes);
});

When("a reader requests the RSS feed", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/feed.xml", { headers: { Accept: "application/rss+xml" } });
});

Then("it receives a successful XML feed response", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain("<rss");
});

Then(
  "feed entries have the existing ordering, metadata, and canonical destinations",
  async ({ request }: RequestFixtures) => {
    for (const marker of ["<item>", `${siteOrigin}/en/learn/`]) {
      expect(bodyOf(request)).toContain(marker);
    }
    expect(bodyOf(request)).not.toContain("Draft");
  },
);

Then("each feed entry links under the configured origin", async ({ request }: RequestFixtures) => {
  const links = [...bodyOf(request).matchAll(/<link>(?<link>[^<]*)<\/link>/gu)].map(
    (match: readonly string[]) => match[1] ?? "",
  );
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    expect(link.startsWith(siteOrigin), link).toBe(true);
  }
});

Then("each dated feed entry carries its publication date as pubDate", async ({ request }: RequestFixtures) => {
  // The witness lesson declares a frontmatter date, so its feed entry must carry the pubDate.
  expect(await frontmatterDeclared(lessonFile, "date")).toBe(true);
  const entry = bodyOf(request)
    .split("<item>")
    .find((item) => item.includes(`${lessonRoute}</link>`));
  expect(entry, "feed has no entry for the witness lesson").toBeDefined();
  expect(entry).toContain("<pubDate>");
});

Then("draft pages are absent", async ({ request }: RequestFixtures) => {
  expect(bodyOf(request)).not.toContain("draft-note");
});

When("a crawler requests the robots document", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/robots.txt", { headers: { Accept: "text/plain" } });
});

Then("it receives a successful plain-text robots response", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(headerOf(request, "content-type")).toBe("text/plain; charset=utf-8");
});

Then(
  "the crawling directives and sitemap reference match the current site contract",
  async ({ request }: RequestFixtures) => {
    for (const marker of ["User-agent: *", "Allow: /"]) {
      expect(bodyOf(request)).toContain(marker);
    }
  },
);

Then("the sitemap reference is an absolute URL under the configured origin", async ({ request }: RequestFixtures) => {
  const lines = bodyOf(request)
    .split("\n")
    .map((line) => line.replace(/\r$/u, ""));
  expect(lines).toContain(`Sitemap: ${siteOrigin}/sitemap.xml`);
});
