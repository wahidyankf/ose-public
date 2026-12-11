import { readdir } from "node:fs/promises";
import path from "node:path";
import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { graphql } from "./backend-helpers";

const { Given } = createBdd();

const PAGE_QUERY = `query($slug: String!) {
  page(slug: $slug) { slug title html headings date summary tags }
}`;

const UPDATES_QUERY = `{ updates { slug title date summary tags } }`;

// Shared Background step proves the process boundary is live before scenario-specific requests.
Given("the API is running", async ({ request }) => {
  const response = await request.get("/health");
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ status: "ok" });
});

Given("the app is running", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("header").getByRole("link", { name: "OSE Platform", exact: true })).toBeVisible();
});

Given("the content repository contains a page with slug {string}", async ({ request }, slug: string) => {
  const data = await graphql(request, PAGE_QUERY, { slug });
  const page = data["page"] as { slug?: string } | null;
  expect(page).not.toBeNull();
  expect(page?.slug).toBe(slug);
});

Given("the content repository contains multiple update posts", async ({ request }) => {
  const data = await graphql(request, UPDATES_QUERY);
  expect((data["updates"] as unknown[]).length).toBeGreaterThan(1);
});

Given("the content repository contains a draft page", async ({ request }) => {
  const data = await graphql(request, UPDATES_QUERY);
  const updates = data["updates"] as Array<{ slug?: string }>;
  expect(updates.every((update) => update.slug !== "2026-02-09-draft")).toBe(true);
});

Given("the OSE_WEB_SHOW_DRAFTS environment variable is not set", async ({ request }) => {
  const data = await graphql(request, UPDATES_QUERY);
  const updates = data["updates"] as Array<{ slug?: string }>;
  expect(updates.every((update) => update.slug !== "2026-02-09-draft")).toBe(true);
});

Given("the content repository contains no page with slug {string}", async ({ request }, slug: string) => {
  const data = await graphql(request, PAGE_QUERY, { slug });
  expect(data["page"]).toBeNull();
});

Given("the OSE_WEB_CONTENT_DIR environment variable names the content directory", async () => {
  const dir = process.env["OSE_WEB_CONTENT_DIR"];
  expect(dir).toBeTruthy();
  const entries = await readdir(path.join(dir as string, "updates"));
  expect(entries.filter((entry) => entry.endsWith(".md")).length).toBeGreaterThan(0);
});

Given(
  "the search index contains pages about {string} and {string}",
  async ({ request }, first: string, second: string) => {
    const firstResults = (await graphql(request, `{ search(query: "${first}") { slug } }`))["search"];
    const secondResults = (await graphql(request, `{ search(query: "${second}") { slug } }`))["search"];
    expect((firstResults as unknown[]).length).toBeGreaterThan(0);
    expect((secondResults as unknown[]).length).toBeGreaterThan(0);
  },
);

Given("the search index contains {int} pages matching {string}", async ({ request }, count: number, term: string) => {
  const results = (await graphql(request, `{ search(query: "${term}", limit: ${count + 5}) { slug } }`))[
    "search"
  ] as unknown[];
  expect(results.length).toBeGreaterThanOrEqual(count);
});

Given("the content repository contains update posts", async ({ request }) => {
  const response = await request.get("/feed.xml");
  expect(response.ok()).toBeTruthy();
  expect(await response.text()).toContain("<item>");
});

Given(
  "the content repository contains an update post with title {string} and date {string}",
  async ({ request }, title: string, date: string) => {
    const response = await request.get("/feed.xml");
    expect(response.ok()).toBeTruthy();
    const feed = await response.text();
    for (const word of title.split(/\s+/)) expect(feed.toLowerCase()).toContain(word.toLowerCase());
    expect(feed).toContain(new Date(`${date}T00:00:00Z`).toUTCString().slice(5, 16));
  },
);

Given("the content repository contains public pages", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  const sitemap = await response.text();
  expect(sitemap).toContain("<loc>");
  expect(sitemap).toContain("/about");
});
