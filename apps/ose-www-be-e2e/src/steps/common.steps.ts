import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { graphql, requireRows, requireSequence } from "./helpers";
import { readdir } from "node:fs/promises";
import path from "node:path";

const SEARCH_LIMIT_HEADROOM = 5;
const UTC_DATE_START_INDEX = 5;
const UTC_DATE_END_INDEX = 16;

const { Given } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Request = StepFixtures["request"];

interface RequestFixtures {
  readonly request: Readonly<Pick<Request, "get" | "post">>;
}

const PAGE_QUERY = `query($slug: String!) {
  page(slug: $slug) { slug title html headings date summary tags }
}`;

const UPDATES_QUERY = `{ updates { slug title date summary tags } }`;

// The fixture corpus the e2e build compiles in (apps/ose-www/tests/e2e-fixtures/content, named by config/e2e.exs and
// config/gate.exs). The suite runs from its package directory, and the read below throws when the fixture is missing.
const fixtureContentDir = path.resolve(process.cwd(), "../ose-www/tests/e2e-fixtures/content");
const fixtureUpdatesDir = path.join(fixtureContentDir, "updates");

// Shared Background step proves the GraphQL boundary is live before scenario-specific requests.
Given("the API is running", async ({ request }: RequestFixtures) => {
  const response = await request.get("/health");
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ status: "ok" });
});

// Checked through the public pages, so the scenarios that use it also run against a build with no GraphQL route.
Given(
  "the content repository contains a page with slug {string}",
  async ({ request }: RequestFixtures, slug: string) => {
    const response = await request.get(slug === "about" ? "/about" : `/updates/${slug}`);
    expect(response.ok()).toBeTruthy();
    expect(await response.text()).toContain("<h1>");
  },
);

Given("the content repository contains multiple update posts", async ({ request }: RequestFixtures) => {
  const httpResponse = await request.get("/updates");
  const html = await httpResponse.text();
  expect([...html.matchAll(/href="\/updates\/[^"]+"/gu)].length).toBeGreaterThan(1);
});

Given("the content repository contains a draft page", async ({ request }: RequestFixtures) => {
  const data = await graphql(request, UPDATES_QUERY);
  const updates = requireRows(data.updates, "updates");
  expect(updates.length).toBeGreaterThan(0);
  expect(updates.every((update) => update.slug !== "2026-02-09-draft")).toBe(true);
});

Given("the OSE_WEB_SHOW_DRAFTS environment variable is not set", async ({ request }: RequestFixtures) => {
  const data = await graphql(request, UPDATES_QUERY);
  const updates = requireRows(data.updates, "updates");
  expect(updates.every((update) => update.slug !== "2026-02-09-draft")).toBe(true);
});

Given(
  "the content repository contains no page with slug {string}",
  async ({ request }: RequestFixtures, slug: string) => {
    const data = await graphql(request, PAGE_QUERY, { slug });
    expect(data.page).toBeNull();
  },
);

Given("the site content directory is the content source of the build", async () => {
  const entries = await readdir(fixtureContentDir);
  expect(entries).toContain("about.md");
  const updateEntries = await readdir(fixtureUpdatesDir);
  expect(updateEntries.some((entry) => entry.endsWith(".md"))).toBe(true);
});

Given(
  "the search index contains pages about {string} and {string}",
  async ({ request }: RequestFixtures, first: string, second: string) => {
    const firstSearchResponse = await graphql(request, `{ search(query: "${first}") { slug } }`);
    const firstResults = firstSearchResponse.search;
    const secondSearchResponse = await graphql(request, `{ search(query: "${second}") { slug } }`);
    const secondResults = secondSearchResponse.search;
    expect(requireSequence(firstResults, "first search results").length).toBeGreaterThan(0);
    expect(requireSequence(secondResults, "second search results").length).toBeGreaterThan(0);
  },
);

Given(
  "the search index contains {int} pages matching {string}",
  async ({ request }: RequestFixtures, count: number, term: string) => {
    const data = await graphql(
      request,
      `{ search(query: "${term}", limit: ${count + SEARCH_LIMIT_HEADROOM}) { slug } }`,
    );
    const results = requireSequence(data.search, "search results");
    expect(results.length).toBeGreaterThanOrEqual(count);
  },
);

Given("the content repository contains update posts", async ({ request }: RequestFixtures) => {
  const response = await request.get("/feed.xml");
  expect(response.ok()).toBeTruthy();
  expect(await response.text()).toContain("<item>");
});

Given(
  "the content repository contains an update post with title {string} and date {string}",
  async ({ request }: RequestFixtures, title: string, date: string) => {
    const response = await request.get("/feed.xml");
    expect(response.ok()).toBeTruthy();
    const feed = await response.text();
    for (const word of title.split(/\s+/u)) {
      expect(feed.toLowerCase()).toContain(word.toLowerCase());
    }
    expect(feed).toContain(new Date(`${date}T00:00:00Z`).toUTCString().slice(UTC_DATE_START_INDEX, UTC_DATE_END_INDEX));
  },
);

Given("the content repository contains public pages", async ({ request }: RequestFixtures) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  const sitemap = await response.text();
  expect(sitemap).toContain("<loc>");
  expect(sitemap).toContain("/about");
});
