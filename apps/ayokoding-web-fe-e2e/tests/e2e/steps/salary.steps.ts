// Salary input steps for the Playwright E2E adapter (P8T-20, P8T-21). The salary field starts empty when no salary is
// entered, recalculates after a pause without a blur, sends one results request per edit, and shows a salary beyond the
// 64-bit range in full. The real browser types, pauses, blurs, and counts the requests the form sends.
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, gotoPage, statusOf } from "#support/http";
import { stateFor } from "#support/state";

const { Given, When, Then } = createBdd();

type StepRegistration = Parameters<typeof Given>;
type StepCallback = Extract<StepRegistration, [unknown, unknown]>[1];
type StepFixtures = Parameters<StepCallback>[0];
type Page = StepFixtures["page"];

type SalaryPage = Readonly<
  Pick<Page, "content" | "goto" | "locator" | "on" | "url" | "waitForResponse"> & {
    keyboard: Readonly<Pick<Page["keyboard"], "type">>;
  }
>;

interface SalaryFixtures {
  readonly page: SalaryPage;
}

interface UrlWitness {
  readonly url: () => string;
}
// Behaviour corpus binding (contract C13). The Playwright home runs the calculator feature; no scenario here is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/tools/cost-of-living-calculator.feature: *

const savingsURL = "/en/tools/cost-of-living-calculator?tab=savings";
const savingsLargeURL = "/en/tools/cost-of-living-calculator?tab=savings&gross=99999999999999999999";
const grossInput = (page: SalaryPage): ReturnType<Page["locator"]> => page.locator("#gross-salary-input");

Given(
  "a reader opens the cost-of-living calculator on the Savings tab with no gross salary",
  async ({ page }: SalaryFixtures) => {
    await gotoPage(page, savingsURL);
    expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  },
);

Then("the gross monthly salary input is empty", async ({ page }: SalaryFixtures) => {
  await expect(grossInput(page)).toHaveValue("");
});

Then("the page address does not carry a gross salary", async ({ page }: SalaryFixtures) => {
  expect(new globalThis.URL(page.url()).searchParams.has("gross")).toBe(false);
});

Given(
  "a reader is on the Savings tab with the gross monthly salary input focused",
  async ({ page }: SalaryFixtures) => {
    await gotoPage(page, savingsURL);
    // Count the results requests the form sends from here on; the typing, the pause, and the blur are all in this scenario.
    const requests: string[] = [];
    stateFor(page).calcResultRequests = requests;
    page.on("request", (request: UrlWitness) => {
      if (request.url().includes("/htmx/calculator")) {
        requests.push(request.url());
      }
    });
    await grossInput(page).click();
    await expect(grossInput(page)).toBeFocused();
  },
);

When(
  "the reader types a gross monthly salary and pauses without leaving the field",
  async ({ page }: SalaryFixtures) => {
    // The form requests the results 300 ms after the last keystroke. The request is the pause's, so the wait is for its
    // response, with no blur and no Enter.
    const results = page.waitForResponse(
      (response: UrlWitness) => response.url().includes("/htmx/calculator") && response.url().includes("gross=4500"),
    );
    await grossInput(page).pressSequentially("4500");
    await results;
  },
);

Then("the savings figures update for the typed salary", async ({ page }: SalaryFixtures) => {
  await expect(page.locator("[data-annual-gross]")).toContainText("54,000 USD");
});

Then("the gross monthly salary input keeps focus and the typed value", async ({ page }: SalaryFixtures) => {
  await expect(grossInput(page)).toBeFocused();
  await expect(grossInput(page)).toHaveValue("4500");
});

When("the reader types one more digit at the end of the field", async ({ page }: SalaryFixtures) => {
  // The keys go to the focused field, which the swap refocused; the caret must sit after the typed figure.
  await expect(grossInput(page)).toBeFocused();
  await page.keyboard.type("0");
});

When("the reader then leaves the field", async ({ page }: SalaryFixtures) => {
  await grossInput(page).blur();
});

Then("one results request has been sent for that salary", async ({ page }: SalaryFixtures) => {
  // The pause sent the one request for this salary; leaving the field after it sends no second request.
  expect(stateFor(page).calcResultRequests ?? []).toHaveLength(1);
});

Given(
  "a reader opens the cost-of-living calculator on the Savings tab with a gross salary of 99999999999999999999",
  async ({ page }: SalaryFixtures) => {
    await gotoPage(page, savingsLargeURL);
    expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  },
);

Then(
  /^the gross monthly salary input shows the digits (?<cap56>\d+)$/u,
  async ({ page }: SalaryFixtures, digits: number | string) => {
    // The playwright-bdd adapter hands a digit-only capture over as a number, so it is written back as the digits the field must show.
    await expect(grossInput(page)).toHaveValue(String(digits));
  },
);

Then(/^the annual gross line shows (?<gross>[0-9,]+ USD)$/u, async ({ page }: SalaryFixtures, amount: string) => {
  await expect(page.locator("[data-annual-gross]")).toContainText(amount);
});

// A wide results table scrolls inside its own focusable labelled region (AYB-121, UWT-11).
Given(
  /^a reader opens the cost-of-living calculator on the "(?<tab>Cost|Savings|Min-role)" tab with results$/u,
  async ({ page }: SalaryFixtures, tab: string) => {
    const urls: Record<string, string> = {
      Cost: "/en/tools/cost-of-living-calculator",
      Savings: "/en/tools/cost-of-living-calculator?tab=savings&gross=5000",
      "Min-role": "/en/tools/cost-of-living-calculator?tab=min-role&target=3000",
    };
    await gotoPage(page, urls[tab] ?? "/en/tools/cost-of-living-calculator");
    expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  },
);

Then(
  /^the wide table is a focusable region labelled "(?<label>[^"]*)"$/u,
  async ({ page }: SalaryFixtures, label: string) => {
    const region = page.locator(".calc-cost-desktop").first();
    await expect(region).toHaveAttribute("tabindex", "0");
    await expect(region).toHaveAttribute("role", "region");
    await expect(region).toHaveAttribute("aria-label", label);
  },
);
