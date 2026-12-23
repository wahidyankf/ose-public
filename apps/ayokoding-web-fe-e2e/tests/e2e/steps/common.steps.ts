// Shared background steps for the Playwright E2E adapter.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, fetchText, statusOf } from "#support/http";

const { Given } = createBdd();

Given("the app is running", async ({ page }: Readonly<{ page: Parameters<typeof fetchText>[0] }>) => {
  await fetchText(page, "/en");
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
});
