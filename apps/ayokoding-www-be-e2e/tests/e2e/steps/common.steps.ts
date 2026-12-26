// Shared background steps for the HTTP boundary adapter.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, HTTP_STATUS_INTERNAL_SERVER_ERROR, fetchText, statusOf } from "#support/http";

const { Given } = createBdd();

interface RequestFixtures {
  readonly request: Parameters<typeof fetchText>[0];
  readonly $tags: readonly string[];
}

// The readiness check the Background names. The unavailable-catalog config answers 500 at /en by design (AYB-009), so a
// scenario tagged @fixture-unavailable is ready when /en gives that 500; every other scenario still needs a 200.
Given("the app is running", async ({ request, $tags }: RequestFixtures) => {
  await fetchText(request, "/en");
  const want = $tags.includes("@fixture-unavailable") ? HTTP_STATUS_INTERNAL_SERVER_ERROR : HTTP_STATUS_OK;
  expect(statusOf(request)).toBe(want);
});
