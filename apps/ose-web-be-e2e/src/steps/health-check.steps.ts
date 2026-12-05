import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { state } from "./helpers";

// @scenario specs/apps/ose/web/behaviours/backend/health/health.feature: Health endpoint returns ok status

const { When, Then } = createBdd();

When("the health endpoint is called", async ({ request }) => {
  const response = await request.get("/health");
  expect(response.ok()).toBeTruthy();
  state.healthResult = await response.json();
});

Then("the response contains status {string}", async ({}, expectedStatus: string) => {
  expect(state.healthResult).toMatchObject({ status: expectedStatus });
});
