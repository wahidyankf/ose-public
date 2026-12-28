import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { graphql, requireFields, requireRows, requireSequence, requireText, state } from "./helpers";

// @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: The search endpoint returns a title, slug, excerpt, and href for each match
// @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: The search endpoint answers an empty list for a blank query
// @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search returns matching results
// @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search with no matches returns empty results
// @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search results respect the limit parameter

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof When>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Request = StepFixtures["request"];

interface RequestFixtures {
  readonly request: Readonly<Pick<Request, "get" | "post">>;
}

When("a search query {string} is executed", async ({ request }: RequestFixtures, query: string) => {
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
  state.searchResults = data.search;
});

When(
  "a search query {string} is executed with limit {int}",
  async ({ request }: RequestFixtures, query: string, limit: number) => {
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
    state.searchResults = data.search;
  },
);

Then("the results contain pages matching {string}", async ({}: object, term: string) => {
  const results = requireRows(state.searchResults, "search results");
  expect(results.length).toBeGreaterThan(0);
  for (const result of results) {
    expect(
      `${requireText(result.title, "result title")} ${requireText(result.slug, "result slug")} ${requireText(result.excerpt, "result excerpt")}`.toLowerCase(),
    ).toContain(term.toLowerCase());
  }
});

Then("each result contains a title, slug, and excerpt", async () => {
  const results = requireSequence(state.searchResults, "search results");
  const first = requireFields(results[0], "first search result");
  expect(first).toHaveProperty("title");
  expect(first).toHaveProperty("slug");
  expect(first).toHaveProperty("excerpt");
});

Then("the results are empty", async () => {
  expect(state.searchResults).toEqual([]);
});

Then("at most {int} results are returned", async ({}: object, limit: number) => {
  expect(requireSequence(state.searchResults, "search results").length).toBeLessThanOrEqual(limit);
});

async function expectIndexed(request: RequestFixtures["request"], term: string): Promise<void> {
  const response = await request.get("/api/search", { params: { q: term } });
  expect(response.ok()).toBeTruthy();
  expect(requireSequence(await response.json(), `search results for ${term}`).length).toBeGreaterThan(0);
}

Given(
  "the search endpoint index contains pages about {string} and {string}",
  async ({ request }: RequestFixtures, first: string, second: string) => {
    await Promise.all([first, second].map(async (term) => expectIndexed(request, term)));
  },
);

When("the search endpoint is queried for {string}", async ({ request }: RequestFixtures, query: string) => {
  const response = await request.get("/api/search", { params: { q: query } });
  expect(response.ok()).toBeTruthy();
  state.searchResults = await response.json();
});

Then("each result contains a title, slug, excerpt, and href", async () => {
  const first = requireFields(requireSequence(state.searchResults, "search results")[0], "first search result");
  expect(first).toHaveProperty("title");
  expect(first).toHaveProperty("slug");
  expect(first).toHaveProperty("excerpt");
  expect(first).toHaveProperty("href");
});
