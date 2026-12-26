import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { requireText, state } from "./helpers";

// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: The About page renders at /about with its title and content
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: The Updates page lists the published updates newest first
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Opening an unknown update URL returns 404
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: A heading whose text ends in a hash keeps the hash
// @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Apostrophes in page text stay ASCII as on the reference site

const { When, Then } = createBdd();

type StepRegistration = Parameters<typeof When>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Request = StepFixtures["request"];

interface RequestFixtures {
  readonly request: Readonly<Pick<Request, "get">>;
}

function headingTexts(html: string): string[] {
  return [...html.matchAll(/<h1>(?<heading>.*?)<\/h1>/gu)].map((match: readonly string[]) =>
    requireText(match[1], "heading text"),
  );
}

When("a visitor opens the About page", async ({ request }: RequestFixtures) => {
  const response = await request.get("/about");
  expect(response.ok()).toBeTruthy();
});

Then("the page heading is the title of the About page", async ({ request }: RequestFixtures) => {
  const httpResponse = await request.get("/about");
  const html = await httpResponse.text();
  expect(headingTexts(html)).toContain("About OSE Platform");
});

Then("the page shows the headings of the About page", async ({ request }: RequestFixtures) => {
  const httpResponse = await request.get("/about");
  const html = await httpResponse.text();
  expect(html).toContain("Mission");
  expect(html).toContain("Principles");
});

When("a visitor opens the Updates page", async ({ request }: RequestFixtures) => {
  const response = await request.get("/updates");
  expect(response.ok()).toBeTruthy();
});

Then("the update titles are listed newest first", async ({ request }: RequestFixtures) => {
  const httpResponse = await request.get("/updates");
  const html = await httpResponse.text();
  const titles = [...html.matchAll(/<a href="\/updates\/[^"]+">(?<title>.*?)<\/a>/gu)].map(
    (match: readonly string[]) => match[1],
  );
  expect(titles.length).toBeGreaterThan(1);
  const positions = titles.map((title) => html.indexOf(requireText(title, "update title")));
  expect([...positions].toSorted((a, b) => a - b)).toEqual(positions);
  expect(titles[0]).toContain("Phase 0 End");
});

When("a visitor opens the update page for the slug {string}", async ({ request }: RequestFixtures, slug: string) => {
  const response = await request.get(`/updates/${slug}`);
  state.lastStatus = response.status();
});

Then("the response status is {int}", async ({}: object, status: number) => {
  expect(state.lastStatus).toBe(status);
});

Then("the page has the heading text {string}", async ({ request }: RequestFixtures, text: string) => {
  const httpResponse = await request.get("/about");
  const html = await httpResponse.text();
  const headings = [...html.matchAll(/<h(?<level>[1-6])[^>]*>(?<heading>.*?)<\/h\k<level>>/gsu)].map(
    (match: readonly string[]) =>
      requireText(match[2], "heading text")
        .replaceAll(/<[^>]+>/gu, "")
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&quot;", '"')
        .replaceAll("&#39;", "'")
        .replaceAll("&amp;", "&"),
  );
  expect(headings).toContain(text);
});
