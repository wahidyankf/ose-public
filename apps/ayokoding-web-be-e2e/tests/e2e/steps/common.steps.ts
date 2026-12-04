// Shared background steps for the HTTP boundary adapter.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { fetchText, statusOf } from "../support/http";

const { Given } = createBdd();

// The readiness check the Background names. The unavailable-catalog config answers 500 at /en by design (AYB-009), so a
// scenario tagged @fixture-unavailable is ready when /en gives that 500; every other scenario still needs a 200.
Given("the app is running", async ({ request, $tags }) => {
  await fetchText(request, "/en");
  const want = $tags.includes("@fixture-unavailable") ? 500 : 200;
  expect(statusOf(request)).toBe(want);
});
