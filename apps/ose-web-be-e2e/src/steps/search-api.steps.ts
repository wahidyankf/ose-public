import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { graphql, state } from "./helpers";

// @scenario specs/apps/ose/web/behaviours/backend/search/search.feature: The search endpoint returns a title, slug, excerpt, and href for each match
// @scenario specs/apps/ose/web/behaviours/backend/search/search.feature: The search endpoint answers an empty list for a blank query
// @scenario specs/apps/ose/web/behaviours/backend/search/search.feature: Search returns matching results
// @scenario specs/apps/ose/web/behaviours/backend/search/search.feature: Search with no matches returns empty results
// @scenario specs/apps/ose/web/behaviours/backend/search/search.feature: Search results respect the limit parameter

const { When, Then } = createBdd();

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
  state.searchResults = data["search"];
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
  state.searchResults = data["search"];
});

Then("the results contain pages matching {string}", async ({}, term: string) => {
  const results = state.searchResults as Array<{ title: string; slug: string; excerpt: string }>;
  expect(results.length).toBeGreaterThan(0);
  for (const result of results) {
    expect(`${result.title} ${result.slug} ${result.excerpt}`.toLowerCase()).toContain(term.toLowerCase());
  }
});

Then("each result contains a title, slug, and excerpt", async () => {
  const results = state.searchResults as Record<string, unknown>[];
  const first = results[0]!;
  expect(first).toHaveProperty("title");
  expect(first).toHaveProperty("slug");
  expect(first).toHaveProperty("excerpt");
});

Then("the results are empty", async () => {
  expect(state.searchResults as unknown[]).toEqual([]);
});

Then("at most {int} results are returned", async ({}, limit: number) => {
  expect((state.searchResults as unknown[]).length).toBeLessThanOrEqual(limit);
});

When("the search endpoint is queried for {string}", async ({ request }, query: string) => {
  const response = await request.get("/api/search", { params: { q: query } });
  expect(response.ok()).toBeTruthy();
  state.searchResults = await response.json();
});

Then("each result contains a title, slug, excerpt, and href", async () => {
  const first = (state.searchResults as Record<string, unknown>[])[0]!;
  expect(first).toHaveProperty("title");
  expect(first).toHaveProperty("slug");
  expect(first).toHaveProperty("excerpt");
  expect(first).toHaveProperty("href");
});
