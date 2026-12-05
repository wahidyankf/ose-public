// Canonical routes and learning navigation steps over HTTP for the HTTP boundary adapter.
// Redirect assertions use the request API without following redirects, so the
// suite observes the exact 308 status and Location the server sends.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { bodyOf, fetchText, locationOf, statusOf } from "../support/http";
import { stateFor } from "../support/state";
import { firstHeadingHTML, frontmatterTitle, legacyFile, legacyRoute } from "../support/witness";

const { When, Then } = createBdd();

// Behaviour corpus binding (contract C13). The HTTP home runs the whole routes-and-navigation-http feature.
// @scenario specs/apps/ayokoding/web/behaviours/navigation/routes-and-navigation-http.feature: *

When("a visitor requests the root URL", async ({ request }) => {
  await fetchText(request, "/", { maxRedirects: 0 });
});

Then("the visitor is redirected to {string}", async ({ request }, destination: string) => {
  expect(statusOf(request)).toBe(308);
  expect(locationOf(request)).toBe(destination);
});

Then("the redirect does not loop", async ({ request }) => {
  await fetchText(request, "/en");
  expect(statusOf(request)).toBe(200);
});

When("a visitor requests {string}", async ({ request }, source: string) => {
  stateFor(request).lastUrl = source;
  await fetchText(request, source, { maxRedirects: 0 });
});

Then("the response permanently redirects with status 308 to {string}", async ({ request }, destination: string) => {
  expect(statusOf(request)).toBe(308);
  expect(locationOf(request)).toBe(destination);
});

// The query check follows the requested URL: a request without a query has
// nothing to preserve, so the step passes.
Then("the query string is preserved", async ({ request }) => {
  const requested = stateFor(request).lastUrl ?? "";
  const index = requested.indexOf("?");
  if (index < 0) return;
  expect(locationOf(request).endsWith(requested.slice(index))).toBe(true);
});

Then("the redirect does not depend on the old page still existing", async ({ request }) => {
  // The redirect's own Location is the destination; it must answer on its own, whether or not the old page exists.
  const destination = locationOf(request).split("?")[0] ?? "";
  expect(destination).not.toBe("");
  await fetchText(request, destination);
  expect(statusOf(request)).toBe(200);
});

When("a reader opens a legacy archived page", async ({ request }) => {
  await fetchText(request, legacyRoute);
});

Then("the archived page shows its title and canonical body", async ({ request }) => {
  expect(statusOf(request)).toBe(200);
  const body = bodyOf(request);
  expect(body).toContain(frontmatterTitle(legacyFile));
  expect(body).toContain(firstHeadingHTML(legacyFile));
  expect(body).toContain('lang="en"');
});

// A legacy page is not a course lesson: it renders no course progress card and no course context bar (AYB-073).
Then("the archived page shows no course progress card", async ({ request }) => {
  const body = bodyOf(request);
  expect(body).not.toContain("data-course-progress");
  expect(body).not.toContain('class="lesson-context"');
});

// The 500 retry page copies the old error boundary: its heading, its text, and a Try again control, drawn inside the
// page shell (P6P-04, D28). The status is the server error the scenario names.
Then("the response shows a retry page with its heading, text, and Try again control", async ({ request }) => {
  expect(statusOf(request)).toBe(500);
  const body = bodyOf(request);
  expect(body).toContain("<h1>Something went wrong</h1>");
  expect(body).toContain("An error occurred while rendering this content.");
  expect(body).toContain('<a href="">Try again</a>');
  expect(body).toContain('data-shell="header"');
});
