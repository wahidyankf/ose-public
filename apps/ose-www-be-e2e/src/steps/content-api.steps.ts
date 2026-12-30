import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { graphql, requireFields, requireRows, requireSequence, requireText, state } from "./helpers";
import { readdir } from "node:fs/promises";
import path from "node:path";

// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Retrieve a page by slug
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Updates are listed newest first
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Each update shows title, date, summary, and tags
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Draft pages are excluded from listings
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Non-existent slug returns null
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Content is compiled into the build from the site content directory

const { When, Then } = createBdd();

type StepRegistration = Parameters<typeof When>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Request = StepFixtures["request"];

interface RequestFixtures {
  readonly request: Readonly<Pick<Request, "post">>;
}

When("the content service retrieves the page by slug {string}", async ({ request }: RequestFixtures, slug: string) => {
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
  state.pageResult = data.page;
});

When("the content service lists all updates", async ({ request }: RequestFixtures) => {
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
  state.updatesResult = data.updates;
});

// The fixture corpus the e2e build compiles in (apps/ose-www/tests/e2e-fixtures/content, named by config/e2e.exs and
// config/gate.exs). The suite runs from its package directory, and the read below throws when the fixture is missing.
const fixtureContentDir = path.resolve(process.cwd(), "../ose-www/tests/e2e-fixtures/content");
const fixtureUpdatesDir = path.join(fixtureContentDir, "updates");

Then("the response contains the page title", async () => {
  const page = requireFields(state.pageResult, "page result");
  expect(page.title).toBeTruthy();
});

Then("the response contains rendered HTML content", async () => {
  const page = requireFields(state.pageResult, "page result");
  expect(requireText(page.html, "page HTML")).toContain("<");
});

Then("the response contains extracted headings", async () => {
  const page = requireFields(state.pageResult, "page result");
  expect(requireSequence(page.headings, "page headings").length).toBeGreaterThan(0);
});

Then("the updates are returned sorted by date descending", async () => {
  const updates = requireRows(state.updatesResult, "updates");
  const dates = updates.map((update) => requireText(update.date, "update date"));
  expect([...dates].toSorted().toReversed()).toEqual(dates);
});

Then("each update contains title, date, summary, and tags", async () => {
  const updates = requireRows(state.updatesResult, "updates");
  for (const update of updates) {
    expect(update.title).toBeTruthy();
    expect(update.date).toBeTruthy();
    expect(update.summary).toBeTruthy();
    expect(update.tags).toBeTruthy();
  }
});

Then("the draft page is not included in the results", async () => {
  const updates = requireRows(state.updatesResult, "updates");
  expect(updates.every((update) => update.slug !== "2026-02-09-draft")).toBe(true);
});

Then("the response is null", async () => {
  expect(state.pageResult).toBeNull();
});

Then("every listed update is one of the files in that directory", async () => {
  const files = await readdir(fixtureUpdatesDir);
  const updates = requireRows(state.updatesResult, "updates");
  expect(updates.length).toBeGreaterThan(0);
  for (const update of updates) {
    expect(files).toContain(`${requireText(update.slug, "update slug")}.md`);
  }
});
