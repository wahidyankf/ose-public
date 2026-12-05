import { readdir } from "node:fs/promises";
import path from "node:path";
import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { graphql, state } from "./helpers";

// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Retrieve a page by slug
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Updates are listed newest first
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Each update shows title, date, summary, and tags
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Draft pages are excluded from listings
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Non-existent slug returns null
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Content is read from the directory named by OSE_WEB_CONTENT_DIR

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
  state.pageResult = data["page"];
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
  state.updatesResult = data["updates"];
});

Then("the response contains the page title", async () => {
  const page = state.pageResult as Record<string, unknown>;
  expect(page["title"]).toBeTruthy();
});

Then("the response contains rendered HTML content", async () => {
  const page = state.pageResult as Record<string, unknown>;
  expect(page["html"] as string).toContain("<");
});

Then("the response contains extracted headings", async () => {
  const page = state.pageResult as Record<string, unknown>;
  expect((page["headings"] as unknown[]).length).toBeGreaterThan(0);
});

Then("the updates are returned sorted by date descending", async () => {
  const updates = state.updatesResult as Array<{ date: string }>;
  const dates = updates.map((update) => update.date);
  expect([...dates].sort().reverse()).toEqual(dates);
});

Then("each update contains title, date, summary, and tags", async () => {
  const updates = state.updatesResult as Array<Record<string, unknown>>;
  for (const update of updates) {
    expect(update["title"]).toBeTruthy();
    expect(update["date"]).toBeTruthy();
    expect(update["summary"]).toBeTruthy();
    expect(update["tags"]).toBeTruthy();
  }
});

Then("the draft page is not included in the results", async () => {
  const updates = state.updatesResult as Array<{ slug: string }>;
  expect(updates.every((update) => update.slug !== "2026-02-09-draft")).toBe(true);
});

Then("the response is null", async () => {
  expect(state.pageResult).toBeNull();
});

Then("every listed update is read from that directory", async () => {
  const dir = process.env["OSE_WEB_CONTENT_DIR"] as string;
  const files = await readdir(path.join(dir, "updates"));
  const slugs = new Set(files.filter((file) => file.endsWith(".md")).map((file) => file.replace(/\.md$/, "")));
  const updates = state.updatesResult as Array<{ slug: string }>;
  expect(updates.length).toBeGreaterThan(0);
  for (const update of updates) expect(slugs.has(update.slug)).toBe(true);
});
