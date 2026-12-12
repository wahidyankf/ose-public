import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { graphql, backendState } from "./backend-helpers";

// Api-level steps for the full-corpus run: the service scenarios execute
// through the same live boundary here, while the be-e2e home owns their
// static `@scenario` bindings.

const { When, Then } = createBdd();

When("the content service retrieves the page by slug {string}", async ({ request }, slug: string) => {
  const data = await graphql(
    request,
    `
      query ($slug: String!) {
        page(slug: $slug) {
          slug
          title
          html
          headings
          date
          summary
          tags
        }
      }
    `,
    { slug },
  );
  backendState.pageResult = data["page"];
});

When("the content service lists all updates", async ({ request }) => {
  const data = await graphql(
    request,
    `
      {
        updates {
          slug
          title
          date
          summary
          tags
        }
      }
    `,
  );
  backendState.updatesResult = data["updates"];
});

Then("the response contains the page title", async () => {
  expect((backendState.pageResult as Record<string, unknown>)["title"]).toBeTruthy();
});

Then("the response contains rendered HTML content", async () => {
  expect((backendState.pageResult as Record<string, unknown>)["html"] as string).toContain("<");
});

Then("the response contains extracted headings", async () => {
  expect(((backendState.pageResult as Record<string, unknown>)["headings"] as unknown[]).length).toBeGreaterThan(0);
});

Then("the updates are returned sorted by date descending", async () => {
  const updates = backendState.updatesResult as Array<{ date: string }>;
  const dates = updates.map((update) => update.date);
  expect([...dates].sort().reverse()).toEqual(dates);
});

Then("each update contains title, date, summary, and tags", async () => {
  for (const update of backendState.updatesResult as Array<Record<string, unknown>>) {
    expect(update["title"]).toBeTruthy();
    expect(update["date"]).toBeTruthy();
    expect(update["summary"]).toBeTruthy();
    expect(update["tags"]).toBeTruthy();
  }
});

Then("the draft page is not included in the results", async () => {
  const updates = backendState.updatesResult as Array<{ slug: string }>;
  expect(updates.every((update) => update.slug !== "2026-02-09-draft")).toBe(true);
});

Then("the response is null", async () => {
  expect(backendState.pageResult).toBeNull();
});

Then("every listed update is read from that directory", async () => {
  const updates = backendState.updatesResult as Array<{ slug: string }>;
  expect(updates.length).toBeGreaterThan(0);
  for (const update of updates) expect(update.slug).toMatch(/^\d{4}-\d{2}-\d{2}-/);
});

When("a search query {string} is executed", async ({ request }, query: string) => {
  const data = await graphql(
    request,
    `
      query ($q: String!) {
        search(query: $q) {
          title
          slug
          excerpt
        }
      }
    `,
    {
      q: query,
    },
  );
  backendState.searchResults = data["search"];
});

When("a search query {string} is executed with limit {int}", async ({ request }, query: string, limit: number) => {
  const data = await graphql(
    request,
    `
      query ($q: String!, $limit: Int) {
        search(query: $q, limit: $limit) {
          title
          slug
          excerpt
        }
      }
    `,
    { q: query, limit },
  );
  backendState.searchResults = data["search"];
});

Then("the results contain pages matching {string}", async ({}, term: string) => {
  const results = backendState.searchResults as Array<{ title: string; slug: string; excerpt: string }>;
  expect(results.length).toBeGreaterThan(0);
  for (const result of results) {
    expect(`${result.title} ${result.slug} ${result.excerpt}`.toLowerCase()).toContain(term.toLowerCase());
  }
});

Then("each result contains a title, slug, and excerpt", async () => {
  const first = (backendState.searchResults as Record<string, unknown>[])[0]!;
  expect(first).toHaveProperty("title");
  expect(first).toHaveProperty("slug");
  expect(first).toHaveProperty("excerpt");
});

Then("the results are empty", async () => {
  expect(backendState.searchResults as unknown[]).toEqual([]);
});

Then("at most {int} results are returned", async ({}, limit: number) => {
  expect((backendState.searchResults as unknown[]).length).toBeLessThanOrEqual(limit);
});

When("the health endpoint is called", async ({ request }) => {
  const response = await request.get("/health");
  expect(response.ok()).toBeTruthy();
  backendState.healthResult = await response.json();
});

Then("the response contains status {string}", async ({}, expectedStatus: string) => {
  expect(backendState.healthResult).toMatchObject({ status: expectedStatus });
});

When("the RSS feed is generated", async ({ request }) => {
  const response = await request.get("/feed.xml");
  expect(response.ok()).toBeTruthy();
  backendState.feedXml = await response.text();
});

Then("the feed has a channel with title {string}", async ({}, title: string) => {
  expect(backendState.feedXml as string).toContain(`<title>${title}</title>`);
});

Then("the feed has a channel link to the updates page", async () => {
  expect(backendState.feedXml as string).toContain("<link>https://www.oseplatform.com/updates/</link>");
});

Then("the feed has a channel description {string}", async ({}, description: string) => {
  expect(backendState.feedXml as string).toContain(`<description>${description}</description>`);
});

Then("the feed declares the language {string}", async ({}, language: string) => {
  expect(backendState.feedXml as string).toContain(`<language>${language}</language>`);
});

Then("the feed declares its self link {string}", async ({}, href: string) => {
  expect(backendState.feedXml as string).toContain(`<atom:link href="${href}" rel="self"`);
});

Then("the feed contains item elements for each update", async () => {
  expect(((backendState.feedXml as string).match(/<item>/g) ?? []).length).toBeGreaterThan(1);
});

Then("every feed link is on the canonical host {string}", async ({}, host: string) => {
  const links = [...(backendState.feedXml as string).matchAll(/<link>(.*?)<\/link>/g)].map((match) => match[1]);
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) expect(link).toContain(host);
});

Then("the feed entry has the title {string}", async ({}, title: string) => {
  expect(backendState.feedXml as string).toContain(`<title><![CDATA[${title}]]></title>`);
});

Then("the feed item for {string} has the full description {string}", async ({}, title: string, description: string) => {
  expect(entryFor(backendState.feedXml as string, title)).toContain(
    `<description><![CDATA[${description}]]></description>`,
  );
});

Then("the feed entry for {string} has the publication date {string}", async ({}, title: string, date: string) => {
  expect(entryFor(backendState.feedXml as string, title)).toContain(`<pubDate>${date}</pubDate>`);
});

function entryFor(xml: string, title: string): string {
  const entry = xml.split("<item>").find((item) => item.includes(`<![CDATA[${title}]]>`));
  expect(entry, title).toBeDefined();
  return entry as string;
}

Then("the feed entry has a publication date", async () => {
  expect(backendState.feedXml as string).toMatch(/<pubDate>.+<\/pubDate>/);
});

Then("the feed entry has a link to the update page", async () => {
  expect(backendState.feedXml as string).toMatch(/<link>https:\/\/www\.oseplatform\.com\/updates\/.+<\/link>/);
});

Then("the feed entry has a description", async () => {
  expect(backendState.feedXml as string).toMatch(/<description>.+<\/description>/);
});

When("the sitemap is generated", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  backendState.sitemapXml = await response.text();
});

Then("the sitemap contains a URL for the landing page", async () => {
  expect(backendState.sitemapXml as string).toContain("<loc>https://www.oseplatform.com</loc>");
});

Then("the sitemap contains a URL for the about page", async () => {
  expect(backendState.sitemapXml as string).toContain("<loc>https://www.oseplatform.com/about</loc>");
});

Then("the sitemap contains URLs for all update pages", async () => {
  expect(backendState.sitemapXml as string).toMatch(/<loc>https:\/\/www\.oseplatform\.com\/updates\/.+<\/loc>/);
});

Then("every sitemap URL is on the canonical host {string}", async ({}, host: string) => {
  const urls = [...(backendState.sitemapXml as string).matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) expect(url).toContain(host);
});

When("the robots.txt is generated", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBeTruthy();
  backendState.robotsTxt = await response.text();
});

Then("it allows all user agents", async () => {
  expect(backendState.robotsTxt as string).toContain("User-agent: *");
  expect(backendState.robotsTxt as string).toContain("Allow: /");
});

Then("it references the sitemap URL", async () => {
  expect(backendState.robotsTxt as string).toContain("Sitemap: https://www.oseplatform.com/sitemap.xml");
});

Then("the sitemap URL is on the canonical host {string}", async ({}, host: string) => {
  expect(backendState.robotsTxt as string).toContain(`https://${host}/sitemap.xml`);
});

When("the search endpoint is queried for {string}", async ({ request }, query: string) => {
  const response = await request.get("/api/search", { params: { q: query } });
  expect(response.ok()).toBeTruthy();
  backendState.searchResults = await response.json();
});

Then("each result contains a title, slug, excerpt, and href", async () => {
  const first = (backendState.searchResults as Record<string, unknown>[])[0]!;
  expect(first).toHaveProperty("title");
  expect(first).toHaveProperty("slug");
  expect(first).toHaveProperty("excerpt");
  expect(first).toHaveProperty("href");
});
