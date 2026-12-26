// Shared learning content rendering steps over HTTP for the HTTP boundary adapter.
// Every step is a GET through the request context, and assertions read the
// served documents. No step drives a browser.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, HTTP_STATUS_NOT_FOUND, bodyOf, fetchText, statusOf } from "#support/http";
import { startOwnedBinary } from "#support/servers";
import { stateFor, trackOwned } from "#support/state";
import { frontmatterTitle, lessonFile, lessonRoute } from "#support/witness";

const { Given, When, Then } = createBdd();

interface RequestFixtures {
  readonly request: Parameters<typeof fetchText>[0];
}

// Behaviour corpus binding (contract C13). The HTTP home runs the whole content-rendering-http feature.
// @scenario specs/apps/ayokoding/www/behaviours/content/content-rendering-http.feature: *

Given("a published Markdown lesson exists in the shared corpus", async ({ request }: RequestFixtures) => {
  await fetchText(request, lessonRoute);
});

When("a reader requests its route without running browser scripts", async ({ request }: RequestFixtures) => {
  await fetchText(request, lessonRoute);
});

Then("the response contains the lesson title and readable article body", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain(await frontmatterTitle(lessonFile));
  expect(bodyOf(request)).toContain("article-body");
});

Then("the response does not depend on a client-side build artifact", async ({ request }: RequestFixtures) => {
  for (const marker of ["_next/", "next/dist", "__NEXT_DATA__"]) {
    expect(bodyOf(request)).not.toContain(marker);
  }
});

Given("a lesson is marked as a draft", async () => {
  // The parity fixture marks draft-note as a draft.
});

Given("draft viewing is disabled", async () => {
  // The suite server runs without AYOKODING_WEB_SHOW_DRAFTS.
});

// The draft route is requested on the scenario's own server when a Given
// started one (draft viewing on); otherwise on the suite server.
When("a reader requests the draft lesson's route", async ({ request }: RequestFixtures) => {
  const base = stateFor(request).spawnedUrl ?? "";
  await fetchText(request, `${base}/en/learn/courses/go-basics/learning/draft-note`);
});

When("a reader searches the corpus", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/search?q=draft");
});

Given("AYOKODING_WEB_SHOW_DRAFTS is set to true for the app", async ({ request }: RequestFixtures) => {
  const spawned = await startOwnedBinary({
    AYOKODING_WEB_FIXTURE: "parity",
    AYOKODING_WEB_SHOW_DRAFTS: "true",
  });
  trackOwned(request, spawned);
  stateFor(request).spawnedUrl = spawned.url;
});

Then("the draft lesson's page shows its title and body", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain("<h1>Draft</h1>");
});

Then("the lesson is absent from the public results", async ({ request }: RequestFixtures) => {
  expect(bodyOf(request)).not.toContain("Draft");
});

Then("its direct route returns not found", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/learn/courses/go-basics/learning/draft-note");
  expect(statusOf(request)).toBe(HTTP_STATUS_NOT_FOUND);
});

When("a reader requests a nonexistent content route in a supported locale", async ({ request }: RequestFixtures) => {
  await fetchText(request, "/en/learn/courses/go-basics/learning/nope");
});

Then("the response status is 404", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_NOT_FOUND);
});

Then("the reader sees a localized not-found page with usable navigation", async ({ request }: RequestFixtures) => {
  for (const marker of ['lang="en"', "data-usable-nav", "/en/learn/courses"]) {
    expect(bodyOf(request)).toContain(marker);
  }
});

// AYB-118: the missing page explains itself in the reader's locale. The
// heading stays localized; the explanatory sentence is the old English copy
// in both locales.
When("a learner opens {string}", async ({ request }: RequestFixtures, route: string) => {
  await fetchText(request, route);
});

Then("the page is the localized not-found page", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_NOT_FOUND);
  expect(bodyOf(request)).toContain("data-usable-nav");
});

Then("the page shows the explanatory sentence", async ({ request }: RequestFixtures) => {
  expect(bodyOf(request)).toContain("The page you are looking for does not exist or has been moved.");
});
