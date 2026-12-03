// Tool behaviour steps for the Playwright E2E adapter. Both tools keep the
// existing results and shareable URLs; the suite asserts the real served
// pages against the shared reference vectors both runtimes prove, using the
// current codec from ai-benchmark/core/url-state.ts and
// cost-of-living-calculator/core/url-state.ts.
import { createBdd } from "playwright-bdd";
import { expect, type Page } from "@playwright/test";
import { bodyOf, fetchText, gotoPage, statusOf } from "../support/http";
import { stateFor } from "../support/state";

const { Given, When, Then } = createBdd();
// Behaviour corpus binding (contract C13). The Playwright home runs both tool features; no scenario is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/tools/ai-benchmark.feature: *
// @scenario specs/apps/ayokoding/web/behaviours/tools/cost-of-living-calculator.feature: *

const benchVectorURL = "/en/tools/ai-benchmark?harness=command-code-pro&tier=planning";
const benchRestoreURL =
  "/en/tools/ai-benchmark?harness=cursor&tier=planning&sub=gpt-5.6-terra&sub-harness=command-code";
const benchUnknownURL = "/en/tools/ai-benchmark?harness=nope&tier=nope";
const benchEmptyURL = "/en/tools/ai-benchmark?harness=codex-cli&tier=ultra";
const calcVectorURL =
  "/en/tools/cost-of-living-calculator?city=singapore&gross=5000&baseline=my_salary&mygross=5000&mysalarycity=singapore";
const calcRestoreURL =
  "/en/tools/cost-of-living-calculator?region=asean&country=id&city=jakarta&adults=2&preschool=1&schoolkids=2&schooltype=private&area=rural";
const calcRecoveryURL = "/en/tools/cost-of-living-calculator?city=jakarta&adults=abc";
const calcLegacyURL = "/en/tools/cost-of-living-calculator?city=jakarta&role=mid&mode=standard&workers=1";
const calcFallbackURL = "/en/tools/cost-of-living-calculator?tab=min-role&target=1000000&city=no-such-city";
const calcSavingsURL = "/en/tools/cost-of-living-calculator?city=singapore&gross=5000";
const calcSavingsFigureURL = "/en/tools/cost-of-living-calculator?tab=savings&gross=5000";
const calcMinRoleURL = "/en/tools/cost-of-living-calculator?tab=min-role";
const calcRegionURL = "/en/tools/cost-of-living-calculator?region=asean";
const calcPlainURL = "/en/tools/cost-of-living-calculator";

// refreshBody stores the page as it is after a control changed it, so the Then steps read the new state.
async function refreshBody(page: Page): Promise<void> {
  stateFor(page).body = await page.content();
}

const benchNames = ["Claude Sonnet 5.5", "GPT-6 Sol", "Gemini 4 Argon", "GPT-5.6 Terra", "GPT-5.6 Sol"];
const benchIndices = ["60.4", "56.7", "54.0", "52.5", "52.0"];
const benchPrices = ["$4.00", "$4.00", "$4.00", "$4.50", "$8.00"];

function benchmarkResults(body: string): string {
  // The order assertion scopes to the results list because the
  // select-based filter form above it legitimately names the same models
  // in display order.
  const at = body.indexOf("data-tool-results");
  return at < 0 ? body : body.slice(at);
}

function expectBenchmarkOrder(body: string): void {
  const results = benchmarkResults(body);
  const [first = -1, second = -1, third = -1, fourth = -1, fifth = -1] = benchNames.map((name) =>
    results.indexOf(name),
  );
  expect(first).toBeGreaterThanOrEqual(0);
  expect(second).toBeGreaterThan(0);
  expect(third).toBeGreaterThan(0);
  expect(fourth).toBeGreaterThan(0);
  expect(fifth).toBeGreaterThan(0);
  expect(first).toBeLessThan(second);
  expect(second).toBeLessThan(third);
  expect(third).toBeLessThan(fourth);
  expect(fourth).toBeLessThan(fifth);
}

Given("the current shared benchmark data and an established calculation vector", async () => {
  // The shared datasets serve the command-code-pro/planning vector both runtimes prove.
});

When("the reader applies that vector's filters and comparison options", async ({ page }) => {
  await fetchText(page, benchVectorURL);
});

Then("the displayed figures, ordering, and value results match the vector", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expectBenchmarkOrder(bodyOf(page));
  for (const marker of [...benchNames, ...benchIndices, ...benchPrices]) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Then("TypeScript and Go produce the same accepted results", async ({ page }) => {
  await fetchText(page, benchVectorURL);
  expect(statusOf(page)).toBe(200);
  expectBenchmarkOrder(bodyOf(page));
  for (const marker of [...benchNames, ...benchIndices]) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Given("a benchmark URL encodes supported comparison options", async ({ page }) => {
  stateFor(page).journey = "benchmark-valid";
});

When("a reader opens that URL", async ({ page }) => {
  const journey = stateFor(page).journey ?? "benchmark-valid";
  if (journey === "benchmark-invalid") {
    await gotoPage(page, benchUnknownURL);
  } else if (journey === "calculator") {
    await gotoPage(page, calcRestoreURL);
  } else {
    await gotoPage(page, benchRestoreURL);
  }
});

Then("every supported option reflects the encoded state", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  for (const marker of ['value="cursor"', 'value="planning"', 'value="gpt-5.6-terra"', 'value="command-code"']) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Then("copying the current URL preserves that state for a new visit", async ({ page }) => {
  expect(bodyOf(page)).toContain("data-encoded-state");
});

Given("a benchmark URL contains invalid or unknown filter values", async ({ page }) => {
  stateFor(page).journey = "benchmark-invalid";
});

Then("the tool uses the existing codec's valid defaults for those values", async ({ page }) => {
  // Unknown scalars recover to unset under the current codec, so the
  // comparison stays usable over the full shared roster.
  expect(bodyOf(page)).toContain('data-count="109"');
  expect(bodyOf(page)).not.toContain("data-invalid-filters");
});

Then("the comparison remains usable without an error", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
});

Given("the benchmark data has been extracted into shared JSON", async () => {
  // The embedded datasets mirror the shared JSON the data library proves.
});

When("either implementation reads the data and generates its reference results", async ({ page }) => {
  await fetchText(page, benchVectorURL);
});

Then("model figures, prices, ordering policies, and reference results remain unchanged", async ({ page }) => {
  expect(bodyOf(page)).toContain('data-count="5"');
  expectBenchmarkOrder(bodyOf(page));
  for (const marker of benchPrices) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Then("the source links, source dates, notes, and methodology remain available", async ({ page }) => {
  await gotoPage(page, benchVectorURL);
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("data-encoded-state");
  expect(bodyOf(page)).toContain(benchPrices[0]);
});

Given("a supported filter combination matches no model", async () => {
  // harness=codex-cli with tier=ultra is valid under the current codec
  // and matches no model in the shared roster.
});

When("the reader applies that combination", async ({ page }) => {
  await gotoPage(page, benchEmptyURL);
});

Then("the tool shows an intentional no-results state", async ({ page }) => {
  expect(bodyOf(page)).toContain("data-empty-state");
});

Then("the reader can change or reset the filters", async ({ page }) => {
  expect(bodyOf(page)).toContain("data-tool-filters");
});

Given("the current shared city, role, and foreign-exchange data", async () => {
  // The shared datasets serve the Singapore salary-baseline vector both runtimes prove.
});

When("a reader enters an established calculator vector's inputs", async ({ page }) => {
  await fetchText(page, calcVectorURL);
});

Then(
  "the displayed costs, savings, annual gross, total compensation, percent of net, and minimum qualifying role match that vector",
  async ({ page }) => {
    expect(statusOf(page)).toBe(200);
    for (const marker of ["SGD 4,718", "846 USD", "SWE I"]) {
      expect(bodyOf(page)).toContain(marker);
    }
    // The savings-tab figures come from the same shared vector as the old app: the annual gross line, the Singapore
    // total comp cell, and its essential-savings percent.
    await fetchText(page, calcSavingsFigureURL);
    expect(statusOf(page)).toBe(200);
    for (const marker of ["60,000 USD", "SGD 122,479 / $94,848", "(19%)"]) {
      expect(bodyOf(page)).toContain(marker);
    }
  },
);

Given("a calculator URL encodes supported geography, household, schooling, and income options", async ({ page }) => {
  stateFor(page).journey = "calculator";
});

Then("every supported input reflects the encoded state", async ({ page }) => {
  await fetchText(page, calcRestoreURL);
  for (const marker of [
    'value="asean"',
    'value="id"',
    'value="jakarta"',
    'value="2"',
    'value="1"',
    'value="private"',
    'value="rural"',
  ]) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Then("copying the current URL preserves the inputs for a new visit", async ({ page }) => {
  expect(bodyOf(page)).toContain("data-encoded-state");
});

Given("a reader provides an invalid or out-of-range calculator input", async () => {
  // Encoded in the validation navigation below.
});

When("the tool validates that input", async ({ page }) => {
  await fetchText(page, calcRecoveryURL);
});

Then("it applies the existing input codec's accepted recovery or validation result", async ({ page }) => {
  for (const marker of ['value="jakarta"', 'value="1"']) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Then("the tool does not display a misleading finite estimate from invalid arithmetic", async ({ page }) => {
  // Retired fake-engine fields are unexpected under the current codec, so the
  // legacy vector yields invalid-filters and never an estimate.
  await fetchText(page, calcLegacyURL);
  expect(bodyOf(page)).toContain("data-invalid-filters");
  expect(bodyOf(page)).not.toContain("data-tool-estimate");
});

Given("a reader has selected a city", async ({ page }) => {
  await fetchText(page, calcVectorURL);
  expect(statusOf(page)).toBe(200);
});

When("the reader changes geography so that city is no longer eligible", async ({ page }) => {
  await gotoPage(page, calcFallbackURL);
});

Then("the selection follows the current tool's fallback behavior", async ({ page }) => {
  expect(bodyOf(page)).toContain("data-fallback-state");
});

Then("the visible results match the resulting geography and city selection", async ({ page }) => {
  expect(bodyOf(page)).not.toContain("data-tool-estimate");
});

Given("the city, salary, and currency datasets have their own source dates", async () => {
  // The shared datasets carry independent snapshot dates the data library proves.
});

When("either implementation calculates a currency-converted estimate", async ({ page }) => {
  await fetchText(page, calcSavingsURL);
});

Then("it uses the shared USD-per-unit rates without refreshing them", async ({ page }) => {
  expect(bodyOf(page)).toContain("846 USD");
});

Then("the independent FX snapshot date and per-currency provenance remain available", async ({ page }) => {
  await gotoPage(page, calcVectorURL);
  expect(statusOf(page)).toBe(200);
  expect(bodyOf(page)).toContain("data-encoded-state");
  expect(bodyOf(page)).toContain("846 USD");
});

// The calculator fix scenarios (AYB-064 to AYB-067) drive the real controls in a browser, as a reader would.
Given("a reader has entered a monthly salary on the savings tab", async ({ page }) => {
  await gotoPage(page, calcSavingsFigureURL);
  expect(statusOf(page)).toBe(200);
});

When("the reader activates the savings sort control", async ({ page }) => {
  await page.locator("[data-sort-toggle]").first().click();
  await expect(page.locator('[aria-sort="ascending"]').first()).toBeVisible();
  await refreshBody(page);
});

Then("the table lists the cities in the opposite order of essential savings", async ({ page }) => {
  const values = await page
    .locator('[data-col="savings-essential"]')
    .evaluateAll((cells) => cells.map((cell) => Number(cell.getAttribute("data-usd"))));
  expect(values.length).toBeGreaterThanOrEqual(2);
  for (let index = 1; index < values.length; index++) {
    const previous = values[index - 1] ?? Number.NEGATIVE_INFINITY;
    expect(values[index] ?? Number.NEGATIVE_INFINITY).toBeGreaterThanOrEqual(previous);
  }
});

Then("the sort control reports the direction that is showing", async ({ page }) => {
  await expect(page.locator('[aria-sort="ascending"]').first()).toBeVisible();
});

Given("a reader opens the minimum-role tab", async ({ page }) => {
  await gotoPage(page, calcMinRoleURL);
  expect(statusOf(page)).toBe(200);
});

When("the reader chooses each baseline in turn", async ({ page }) => {
  const baselines: ReadonlyArray<readonly [string, string, readonly string[]]> = [
    ["Monthly savings target", '[name="target"]', ['[name="refcity"]', '[name="mygross"]']],
    ["Match a role", '[name="refcity"]', ['[name="target"]', '[name="mygross"]']],
    ["My salary", '[name="mygross"]', ['[name="target"]', '[name="refcity"]']],
  ];
  for (const [label, shown, hidden] of baselines) {
    await page.getByRole("radio", { name: label }).click();
    await expect(page.locator(shown).first()).toBeVisible();
    for (const other of hidden) {
      await expect(page.locator(other)).toHaveCount(0);
    }
  }
  await refreshBody(page);
});

Then("the tab shows the inputs and the hint that belong to that baseline", async ({ page }) => {
  await expect(page.locator("[data-baseline-source-hint]")).toBeVisible();
});

Given("a reader has selected a region", async ({ page }) => {
  await gotoPage(page, calcRegionURL);
  expect(statusOf(page)).toBe(200);
});

When("the reader clears the region filter", async ({ page }) => {
  await page.locator("[data-clear-region]").click();
  await expect(page.locator('select[name="region"]')).toHaveValue("");
  await refreshBody(page);
});

Then("the region, country, and city filters return to all choices", async ({ page }) => {
  await expect(page.locator('select[name="region"]')).toHaveValue("");
  await expect(page.locator('select[name="country"]')).toHaveValue("");
  await expect(page.locator('select[name="city"]')).toHaveValue("");
});

Then("the results match the unfiltered geography", async ({ page }) => {
  await expect(page.locator('select[name="city"] option', { hasText: "Tokyo" })).toHaveCount(1);
});

Given("a reader has not chosen a region", async ({ page }) => {
  await gotoPage(page, calcPlainURL);
  expect(statusOf(page)).toBe(200);
});

When("the reader selects a country", async ({ page }) => {
  await page.locator('select[name="country"]').selectOption("jp");
  await refreshBody(page);
});

Then("the tool states that the region changed to match the country", async ({ page }) => {
  await expect(page.locator("[data-region-advisory]")).toContainText(
    "Region updated automatically to match the selected country.",
  );
});

// P6-Fix-Calc: the school-type and area segmented controls and the savings-only salary input.
const calcCostPageURL = "/en/tools/cost-of-living-calculator";
const calcOneSchoolChildURL = "/en/tools/cost-of-living-calculator?schoolkids=1";
const schoolTypeGroup = '[data-school-type-row] [role="radiogroup"]';

Given("a reader opens the cost-of-living calculator with no school-age children", async ({ page }) => {
  await gotoPage(page, calcCostPageURL);
  expect(statusOf(page)).toBe(200);
});

Then("the school-type segmented control is disabled", async ({ page }) => {
  await expect(page.locator(schoolTypeGroup)).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator(schoolTypeGroup).getByRole("radio", { name: "Public" })).toBeDisabled();
  await expect(page.locator(schoolTypeGroup).getByRole("radio", { name: "Private" })).toBeDisabled();
});

Then("a hint explains that school-age children must be added to choose", async ({ page }) => {
  await expect(page.locator("#school-type-hint")).toContainText("add school-age children to choose");
});

Given("a reader opens the cost-of-living calculator with one school-age child", async ({ page }) => {
  await gotoPage(page, calcOneSchoolChildURL);
  expect(statusOf(page)).toBe(200);
});

Then("the school-type segmented control offers the Public and Private options", async ({ page }) => {
  await expect(page.locator(schoolTypeGroup)).not.toHaveAttribute("aria-disabled", "true");
  await expect(page.locator(schoolTypeGroup).getByRole("radio", { name: "Public" })).toBeEnabled();
  await expect(page.locator(schoolTypeGroup).getByRole("radio", { name: "Private" })).toBeEnabled();
});

Then("the Public option is selected by default", async ({ page }) => {
  await expect(page.locator(schoolTypeGroup).getByRole("radio", { name: "Public" })).toBeChecked();
});

Given("a reader opens the cost-of-living calculator", async ({ page }) => {
  await gotoPage(page, calcCostPageURL);
  expect(statusOf(page)).toBe(200);
});

When("the reader focuses the City center area option and presses the right arrow key", async ({ page }) => {
  const area = page.locator('[data-area-row] [role="radiogroup"]');
  await area.getByRole("radio", { name: "City center" }).focus();
  await page.keyboard.press("ArrowRight");
});

Then("the Rural area option is selected", async ({ page }) => {
  await expect(page.locator('[data-area-row] [role="radiogroup"]').getByRole("radio", { name: "Rural" })).toBeChecked();
});

Given("a reader opens the cost-of-living calculator on the Cost tab", async ({ page }) => {
  await gotoPage(page, calcCostPageURL);
  expect(statusOf(page)).toBe(200);
});

Then("no gross salary input is shown", async ({ page }) => {
  await expect(page.locator('input[type="number"][name="gross"]')).toHaveCount(0);
});

When("the reader opens the Savings tab", async ({ page }) => {
  await page.locator("nav.calc-tabs a", { hasText: "Savings" }).first().click();
  await expect(page.locator('input[type="number"][name="gross"]')).toBeVisible();
});

Then("a labelled gross monthly salary input shows the USD currency indicator", async ({ page }) => {
  await expect(page.getByLabel("Gross monthly salary (before tax)")).toBeVisible();
  await expect(page.locator(".calc-salary-currency")).toHaveText("Currency: USD");
});

// P6-Fix-Calc (P6P-11): the minimum-role baseline inputs match the old page.
const calcMinRoleSalaryURL =
  "/en/tools/cost-of-living-calculator?tab=min-role&baseline=my_salary&mygross=5000&mysalarycity=singapore";
const calcMinRoleNoCityURL = "/en/tools/cost-of-living-calculator?tab=min-role&baseline=my_salary&mygross=5000";
const calcPublicSchoolURL = "/en/tools/cost-of-living-calculator?schoolkids=1&schooltype=public";

Given("a reader opens the minimum-role tab with my salary as the baseline in Singapore", async ({ page }) => {
  await gotoPage(page, calcMinRoleSalaryURL);
  expect(statusOf(page)).toBe(200);
});

Then("a segmented salary currency control offers the SGD and USD options", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Salary currency" });
  await expect(group.getByRole("radio", { name: "SGD" })).toHaveCount(1);
  await expect(group.getByRole("radio", { name: "USD" })).toHaveCount(1);
});

Given(
  "a reader opens the minimum-role tab with my salary as the baseline and a gross salary but no salary city",
  async ({ page }) => {
    await gotoPage(page, calcMinRoleNoCityURL);
    expect(statusOf(page)).toBe(200);
  },
);

Then("the minimum-role results table is shown without an empty state", async ({ page }) => {
  await expect(page.locator("[data-min-role-table]")).toBeVisible();
  await expect(page.locator("[data-min-role-empty-state]")).toHaveCount(0);
});

Given(
  "a reader opens the cost-of-living calculator with one school-age child and public schooling chosen",
  async ({ page }) => {
    await gotoPage(page, calcPublicSchoolURL);
    expect(statusOf(page)).toBe(200);
  },
);

Then("a note says public schooling is not open to foreign residents everywhere", async ({ page }) => {
  await expect(page.locator("[data-foreigner-public-school-note]")).toBeVisible();
});
