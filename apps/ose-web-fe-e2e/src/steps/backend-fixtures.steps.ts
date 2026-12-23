import { readdir } from "node:fs/promises";
import path from "node:path";
import type { APIRequestContext, Page } from "@playwright/test";
import { createBdd, test } from "playwright-bdd";
import { graphql } from "./backend-helpers";

const { Given: given } = createBdd();
const { expect } = test;
const EXTRA_RESULTS = 5;
const DATE_WEEKDAY_PREFIX = 5;
const DATE_DAY_MONTH_YEAR_END = 16;

function entries(value: unknown): unknown[] {
  if (!Array.isArray(value)) {
    throw new TypeError("Expected an array of results");
  }
  return value;
}

function isPublishedUpdate(value: unknown): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("Expected an update");
  }
  return !("slug" in value) || value.slug !== "2026-02-09-draft";
}

const PAGE_QUERY = `query($slug: String!) {
  page(slug: $slug) { slug title html headings date summary tags }
}`;

const UPDATES_QUERY = `{ updates { slug title date summary tags } }`;

// Shared Background step proves the process boundary is live before scenario-specific requests.
given("the API is running", async ({ request }: { readonly request: APIRequestContext }) => {
  const response = await request.get("/health");
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ status: "ok" });
});

given("the app is running", async ({ page }: { readonly page: Page }) => {
  await page.goto("/");
  await expect(page.locator("header").getByRole("link", { name: "OSE Platform", exact: true })).toBeVisible();
});

given(
  "the content repository contains a page with slug {string}",
  async ({ request }: { readonly request: APIRequestContext }, slug: string) => {
    const data = await graphql(request, PAGE_QUERY, { slug });
    const { page } = data;
    expect(page).not.toBeNull();
    if (typeof page !== "object" || page === null || !("slug" in page)) {
      throw new TypeError("Expected a page with a slug");
    }
    expect(page.slug).toBe(slug);
  },
);

given(
  "the content repository contains multiple update posts",
  async ({ request }: { readonly request: APIRequestContext }) => {
    const data = await graphql(request, UPDATES_QUERY);
    expect(entries(data.updates).length).toBeGreaterThan(1);
  },
);

given("the content repository contains a draft page", async ({ request }: { readonly request: APIRequestContext }) => {
  const data = await graphql(request, UPDATES_QUERY);
  expect(entries(data.updates).every((update) => isPublishedUpdate(update))).toBe(true);
});

given(
  "the OSE_WEB_SHOW_DRAFTS environment variable is not set",
  async ({ request }: { readonly request: APIRequestContext }) => {
    const data = await graphql(request, UPDATES_QUERY);
    expect(entries(data.updates).every((update) => isPublishedUpdate(update))).toBe(true);
  },
);

given(
  "the content repository contains no page with slug {string}",
  async ({ request }: { readonly request: APIRequestContext }, slug: string) => {
    const data = await graphql(request, PAGE_QUERY, { slug });
    expect(data.page).toBeNull();
  },
);

given("the OSE_WEB_CONTENT_DIR environment variable names the content directory", async () => {
  const dir = process.env.OSE_WEB_CONTENT_DIR;
  expect(dir).toBeTruthy();
  if (dir === undefined || dir === "") {
    throw new TypeError("OSE_WEB_CONTENT_DIR must be set");
  }
  const files = await readdir(path.join(dir, "updates"));
  expect(files.filter((entry) => entry.endsWith(".md")).length).toBeGreaterThan(0);
});

given(
  "the search index contains pages about {string} and {string}",
  async ({ request }: { readonly request: APIRequestContext }, first: string, second: string) => {
    const firstResult = await graphql(request, `{ search(query: "${first}") { slug } }`);
    const secondResult = await graphql(request, `{ search(query: "${second}") { slug } }`);
    expect(entries(firstResult.search).length).toBeGreaterThan(0);
    expect(entries(secondResult.search).length).toBeGreaterThan(0);
  },
);

given(
  "the search index contains {int} pages matching {string}",
  async ({ request }: { readonly request: APIRequestContext }, count: number, term: string) => {
    const data = await graphql(request, `{ search(query: "${term}", limit: ${count + EXTRA_RESULTS}) { slug } }`);
    const results = entries(data.search);
    expect(results.length).toBeGreaterThanOrEqual(count);
  },
);

given("the content repository contains update posts", async ({ request }: { readonly request: APIRequestContext }) => {
  const response = await request.get("/feed.xml");
  expect(response.ok()).toBeTruthy();
  expect(await response.text()).toContain("<item>");
});

given(
  "the content repository contains an update post with title {string} and date {string}",
  async ({ request }: { readonly request: APIRequestContext }, title: string, date: string) => {
    const response = await request.get("/feed.xml");
    expect(response.ok()).toBeTruthy();
    const feed = await response.text();
    for (const word of title.split(/\s+/u)) {
      expect(feed.toLowerCase()).toContain(word.toLowerCase());
    }
    expect(feed).toContain(
      new Date(`${date}T00:00:00Z`).toUTCString().slice(DATE_WEEKDAY_PREFIX, DATE_DAY_MONTH_YEAR_END),
    );
  },
);

given("the content repository contains public pages", async ({ request }: { readonly request: APIRequestContext }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  const sitemap = await response.text();
  expect(sitemap).toContain("<loc>");
  expect(sitemap).toContain("/about");
});
