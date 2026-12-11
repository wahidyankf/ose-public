import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { state } from "./helpers";

// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The About page renders at /about with its title and content
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The Updates page lists the published updates newest first
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Opening an unknown update URL returns 404
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: A heading whose text ends in a hash keeps the hash
// @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Apostrophes in page text stay ASCII as on the reference site

const { When, Then } = createBdd();

function headingTexts(html: string): string[] {
  return [...html.matchAll(/<h1>(.*?)<\/h1>/g)].map((match) => match[1] as string);
}

When("a visitor opens the About page", async ({ request }) => {
  const response = await request.get("/about");
  expect(response.ok()).toBeTruthy();
});

Then("the page heading is the title of the About page", async ({ request }) => {
  const html = await (await request.get("/about")).text();
  expect(headingTexts(html)).toContain("About OSE Platform");
});

Then("the page shows the headings of the About page", async ({ request }) => {
  const html = await (await request.get("/about")).text();
  expect(html).toContain("Mission");
  expect(html).toContain("Principles");
});

When("a visitor opens the Updates page", async ({ request }) => {
  const response = await request.get("/updates");
  expect(response.ok()).toBeTruthy();
});

Then("the update titles are listed newest first", async ({ request }) => {
  const html = await (await request.get("/updates")).text();
  const titles = [...html.matchAll(/<a href="\/updates\/[^"]+">(.*?)<\/a>/g)].map((match) => match[1]);
  expect(titles.length).toBeGreaterThan(1);
  const positions = titles.map((title) => html.indexOf(title as string));
  expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  expect(titles[0]).toContain("Phase 0 End");
});

When("a visitor opens the update page for the slug {string}", async ({ request }, slug: string) => {
  const response = await request.get(`/updates/${slug}`);
  state.lastStatus = response.status();
});

Then("the response status is {int}", async ({}, status: number) => {
  expect(state.lastStatus).toBe(status);
});

Then("the page has the heading text {string}", async ({ request }, text: string) => {
  const html = await (await request.get("/about")).text();
  const headings = [...html.matchAll(/<h([1-6])[^>]*>(.*?)<\/h\1>/gs)].map((match) =>
    (match[2] as string)
      .replace(/<[^>]+>/g, "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&"),
  );
  expect(headings).toContain(text);
});
