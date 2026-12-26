import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { state } from "./helpers";

// @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Health endpoint returns ok status

const { When, Then } = createBdd();

type StepRegistration = Parameters<typeof When>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Request = StepFixtures["request"];

interface RequestFixtures {
  readonly request: Readonly<Pick<Request, "get">>;
}

When("the health endpoint is called", async ({ request }: RequestFixtures) => {
  const response = await request.get("/health");
  expect(response.ok()).toBeTruthy();
  state.healthResult = await response.json();
});

Then("the response contains status {string}", async ({}: object, expectedStatus: string) => {
  expect(state.healthResult).toMatchObject({ status: expectedStatus });
});
