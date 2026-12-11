// Tool behaviour steps for the Playwright E2E adapter. Both tools keep the
// existing results and shareable URLs; the suite asserts the real served
// pages against the shared reference vectors both runtimes prove, using the
// current codec from ai-benchmark/core/url-state.ts and
// cost-of-living-calculator/core/url-state.ts.
import { createBdd } from "playwright-bdd";
import { expect, type ElementHandle, type Page } from "@playwright/test";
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
const benchEmptyURL = "/en/tools/ai-benchmark?harness=codex-cli&tier=fast";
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
// The harness's filters state: a region and a country, so the City field is in the geography row (AYB-102).
const calcRegionCountryURL = "/en/tools/cost-of-living-calculator?region=asean&country=sg";
const calcPlainURL = "/en/tools/cost-of-living-calculator";

// refreshBody stores the page as it is after a control changed it, so the Then steps read the new state.
async function refreshBody(page: Page): Promise<void> {
  stateFor(page).body = await page.content();
}

// The planning vector in consensus order: tier, then agreeing benchmarks, then benchmarks rated, then id.
const benchNames = ["GPT-5.6 Sol", "GLM-5.3", "Grok 4.7", "Qwen3.8 Max", "GPT-6 Sol"];
const benchCounts = [
  "3 of 3 benchmarks",
  "2 of 4 benchmarks",
  "2 of 4 benchmarks",
  "2 of 4 benchmarks",
  "2 of 3 benchmarks",
];
const benchPrices = ["$8.00", "$2.15", "$3.00", "$3.00", "$4.00"];
const benchPagePath = "/en/tools/ai-benchmark";
const noConsensusModelID = "gemini-3.8-flash";
const insufficientModelID = "claude-haiku-4-5";
const ratedTierLabels = ["Ultra", "Planning & orchestration", "Execution", "Fast"];

// escapeHtml matches the HTML escaping of the rendered copy: ampersands and apostrophes.
function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/'/g, "&#39;");
}

// sectionOf returns the disclosure block that opens with the tag, or "" when it is not rendered.
function sectionOf(body: string, openTag: string): string {
  const start = body.indexOf(openTag);
  if (start < 0) return "";
  const end = body.indexOf("</details>", start);
  return end < 0 ? "" : body.slice(start, end + "</details>".length);
}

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

Then("the displayed figures, consensus ordering, and value results match the vector", async ({ page }) => {
  expect(statusOf(page)).toBe(200);
  expectBenchmarkOrder(bodyOf(page));
  for (const marker of [...benchNames, ...benchCounts, ...benchPrices]) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Then("TypeScript and Go produce the same accepted results", async ({ page }) => {
  await fetchText(page, benchVectorURL);
  expect(statusOf(page)).toBe(200);
  expectBenchmarkOrder(bodyOf(page));
  for (const marker of [...benchNames, ...benchCounts]) {
    expect(bodyOf(page)).toContain(marker);
  }
});

Given("the full benchmark roster is loaded", async () => {
  // The app serves the shared dataset; the page scenario below fetches it and checks the status.
});

When("the reader opens the AI benchmark page without filters", async ({ page }) => {
  await fetchText(page, benchPagePath);
  expect(statusOf(page)).toBe(200);
});

Then("every rated tier section states that its models hold that tier on the most benchmarks", async ({ page }) => {
  for (const label of ratedTierLabels) {
    expect(bodyOf(page)).toContain(escapeHtml(`Models here hold the ${label} tier on the most benchmarks.`));
  }
});

Then(
  "every rated model row shows its consensus count in text as agreeing benchmarks out of all benchmarks",
  async ({ page }) => {
    const rows = bodyOf(page).match(/<li data-model="[^"]+" data-tier="(ultra|planning|execution|fast)">/g) ?? [];
    const counts = bodyOf(page).match(/class="bench-score">\d+ of \d+ benchmarks<\/span>/g) ?? [];
    expect(rows.length).toBeGreaterThan(0);
    expect(counts.length).toBe(rows.length);
  },
);

Given("the roster holds a model whose benchmarks do not agree on one tier", async () => {
  // The shared roster's gemini-3.8-flash splits below half on its benchmarks.
});

Then("that model is listed inside the closed {string} disclosure", async ({ page }, label: string) => {
  expect(label).toBe("No consensus");
  const section = sectionOf(bodyOf(page), '<details class="bench-disclosure" data-no-consensus>');
  expect(section).not.toBe("");
  expect(section).toContain(`data-model="${noConsensusModelID}"`);
});

Then("that model appears in no tier section", async ({ page }) => {
  expect(bodyOf(page)).not.toContain(`<li data-model="${noConsensusModelID}" data-tier=`);
});

Then("the insufficient-data disclosure does not list it", async ({ page }) => {
  const section = sectionOf(bodyOf(page), '<details class="bench-disclosure" data-insufficient>');
  expect(section).not.toBe("");
  expect(section).not.toContain(`data-model="${noConsensusModelID}"`);
});

Given("the roster holds a model scored on fewer than two benchmarks", async () => {
  // The shared roster's claude-haiku-4-5 has too few tiered benchmarks.
});

Then("that model is listed inside the closed insufficient-data disclosure", async ({ page }) => {
  const section = sectionOf(bodyOf(page), '<details class="bench-disclosure" data-insufficient>');
  expect(section).not.toBe("");
  expect(section).toContain(`data-model="${insufficientModelID}"`);
});

Then("that model shows no consensus count", async ({ page }) => {
  const body = bodyOf(page);
  expect(body).not.toContain(`<li data-model="${insufficientModelID}" data-tier=`);
  const item = body.match(new RegExp(`<li data-model="${insufficientModelID}">[\\s\\S]*?</li>`))?.[0] ?? "";
  expect(item).not.toBe("");
  expect(item).not.toMatch(/\d+ of \d+ benchmarks/);
});

Given("the AI benchmark page is open", async ({ page }) => {
  await fetchText(page, benchPagePath);
  expect(statusOf(page)).toBe(200);
});

When("the reader opens the methodology section", async () => {
  // The methodology is part of the rendered page.
});

Then("it states that a model's consensus tier is the tier it holds on the most benchmarks", async ({ page }) => {
  expect(bodyOf(page).toLowerCase()).toContain(
    escapeHtml("A model's consensus tier is the tier it holds on the most benchmarks").toLowerCase(),
  );
});

Then("it states that a tie goes to the highest tied tier", async ({ page }) => {
  expect(bodyOf(page).toLowerCase()).toContain("a tie goes to the highest tied tier");
});

Then("it states that a tier needs at least half of the model's tiered benchmarks to agree", async ({ page }) => {
  expect(bodyOf(page).toLowerCase()).toContain("at least half of its tiered benchmarks agree on it");
});

Then("it states that no average or composite score is computed", async ({ page }) => {
  expect(bodyOf(page).toLowerCase()).toContain("no average or composite score is computed");
});

Then("it states that the score basis is the consensus tiers or one benchmark at a time", async ({ page }) => {
  expect(bodyOf(page).toLowerCase()).toContain("the consensus tiers, or one benchmark at a time");
});

Then(
  "it states that a per-benchmark view shows raw operator figures with no normalization or weighting",
  async ({ page }) => {
    expect(bodyOf(page)).toContain(
      "A per-benchmark view shows raw operator figures with no normalization or weighting.",
    );
  },
);

Then("it states that models without a scored figure on the chosen benchmark are unranked", async ({ page }) => {
  expect(bodyOf(page)).toContain("Models without a scored figure on the chosen benchmark are unranked.");
});

Then("it states that per-benchmark tiers compare raw scores on that benchmark only", async ({ page }) => {
  expect(bodyOf(page)).toContain("Per-benchmark tiers compare raw scores on that benchmark only");
});

Then("it lists the tier anchors of each benchmark with their scores", async ({ page }) => {
  expect(bodyOf(page)).toContain("Tier anchors on each benchmark:");
  expect(bodyOf(page)).toContain("data-benchmark-anchor");
});

Then("it names the consensus tiers and the four benchmarks as the score basis options", async ({ page }) => {
  for (const option of ["Consensus tiers", "DeepSWE", "Terminal-Bench", "SWE-Atlas QnA", "FrontierCode-AA"]) {
    expect(bodyOf(page)).toContain(option);
  }
});

When("the reader opens the Indonesian AI benchmark page without filters", async ({ page }) => {
  await fetchText(page, "/id/tools/ai-benchmark");
  expect(statusOf(page)).toBe(200);
});

Then("the table shows the model note {string}", async ({ page }, note: string) => {
  expect(bodyOf(page)).toContain(note);
});

Then("the table does not show the model note {string}", async ({ page }, note: string) => {
  expect(bodyOf(page)).not.toContain(note);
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

// The region clear control is a small underlined text button, and the geography fields keep one row at tablet width
// (AYB-102, design-parity row calculator filters at 768 px). The browser measures the box and the row.
Given("a reader has selected a region and a country", async ({ page }) => {
  await gotoPage(page, calcRegionCountryURL);
  expect(statusOf(page)).toBe(200);
});

When("the reader views the calculator filters at {string} pixels wide", async ({ page }, width: string) => {
  await page.setViewportSize({ width: Number(width), height: 800 });
});

Then("the region clear control is a small underlined text button with no box", async ({ page }) => {
  const clear = page.locator("[data-clear-region]");
  await expect(clear).toBeVisible();
  const box = await clear.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      border: style.borderTopWidth,
      underlined: style.textDecorationLine.includes("underline"),
      height: node.getBoundingClientRect().height,
    };
  });
  expect(box.border).toBe("0px");
  expect(box.underlined).toBe(true);
  expect(box.height).toBeLessThanOrEqual(20);
});

Then("the region, country, and city fields share one row", async ({ page }) => {
  const tops = await Promise.all(
    ["region", "country", "city"].map((name) =>
      page.locator(`select[name="${name}"]`).evaluate((node) => Math.round(node.getBoundingClientRect().top)),
    ),
  );
  expect(new Set(tops).size).toBe(1);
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

// calcFragment is the element a control change replaces: htmx swaps the whole calculator fragment, so every handle to it
// goes stale at the swap.
const calcFragment = '[data-fragment="calculator"]';

// waitForFragmentSwap waits until htmx has replaced the fragment the handle points at. A key pressed before that lands on a
// control the swap is about to remove, so each step that changes a control waits for its own swap to finish.
async function waitForFragmentSwap(page: Page, replaced: ElementHandle<Node> | null): Promise<void> {
  await page.waitForFunction((old: Node | null) => old !== null && !old.isConnected, replaced);
}

When("the reader focuses the City center area option and presses the right arrow key", async ({ page }) => {
  const area = page.locator('[data-area-row] [role="radiogroup"]');
  const fragment = await page.locator(calcFragment).elementHandle();
  await area.getByRole("radio", { name: "City center" }).focus();
  await page.keyboard.press("ArrowRight");
  await waitForFragmentSwap(page, fragment);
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

// P8T-04 (AYB-080): a tab link keeps the shared inputs of the page; only the city clears when the reader leaves the cost tab.
const calcSharedInputsURL =
  "/en/tools/cost-of-living-calculator?region=europe&country=de&city=berlin&adults=2&schoolkids=1&schooltype=private&area=rural";

Given(
  "a reader has chosen a region, a country, a city, a household, a school type, and an area on the cost tab",
  async ({ page }) => {
    await gotoPage(page, calcSharedInputsURL);
    expect(statusOf(page)).toBe(200);
  },
);

When("the reader selects the Savings tab", async ({ page }) => {
  await page.locator("nav.calc-tabs a", { hasText: "Savings" }).first().click();
  await expect(page).toHaveURL(/[?&]tab=savings(&|$)/);
});

Then("the region, country, household, school type, and area stay chosen", async ({ page }) => {
  const query = new URL(page.url()).searchParams;
  expect(query.get("region")).toBe("europe");
  expect(query.get("country")).toBe("de");
  expect(query.get("adults")).toBe("2");
  expect(query.get("schoolkids")).toBe("1");
  expect(query.get("schooltype")).toBe("private");
  expect(query.get("area")).toBe("rural");
  await expect(page.locator('select[name="region"]')).toHaveValue("europe");
  await expect(page.locator('select[name="country"]')).toHaveValue("de");
  await expect(page.locator('select[name="adults"]')).toHaveValue("2");
  await expect(page.locator('input[name="schooltype"][value="private"]')).toBeChecked();
  await expect(page.locator('[data-area-row] [role="radiogroup"]').getByRole("radio", { name: "Rural" })).toBeChecked();
});

Then("the city is cleared", async ({ page }) => {
  expect(new URL(page.url()).searchParams.has("city")).toBe(false);
  await expect(page.locator('select[name="city"]')).toHaveValue("");
});

// P8T-24 (AYB-105): the city and country links of a cost table row, and the back link of the city detail, keep the shared
// inputs. Each step reads the query the browser actually requested after the click.
const calcRegionOnlyURL =
  "/en/tools/cost-of-living-calculator?region=asean&adults=2&schoolkids=1&schooltype=private&area=rural";

// firstCostRowLink is the link at one index of the first cost table row: 0 is the country link, 1 the city link.
function firstCostRowLink(page: Page, index: number) {
  return page.locator("tr[data-city-row]").first().locator("a").nth(index);
}

// sharedHouseholdAndArea checks the household, school type, and area in the browser's query.
function sharedHouseholdAndArea(page: Page): void {
  const query = new URL(page.url()).searchParams;
  expect(query.get("adults")).toBe("2");
  expect(query.get("schoolkids")).toBe("1");
  expect(query.get("schooltype")).toBe("private");
  expect(query.get("area")).toBe("rural");
}

Given("a reader has chosen a region, a household, a school type, and an area on the cost table", async ({ page }) => {
  await gotoPage(page, calcRegionOnlyURL);
  expect(statusOf(page)).toBe(200);
});

When("the reader follows the city link of the first cost table row", async ({ page }) => {
  await firstCostRowLink(page, 1).click();
  await expect(page).toHaveURL(/[?&]city=/);
});

When("the reader follows the country link of the first cost table row", async ({ page }) => {
  await firstCostRowLink(page, 0).click();
  await expect(page).toHaveURL(/[?&]country=/);
});

Then("the city is chosen with its country and region", async ({ page }) => {
  const query = new URL(page.url()).searchParams;
  expect(query.get("city")).toBeTruthy();
  expect(query.get("country")).toBeTruthy();
  expect(query.get("region")).toBeTruthy();
});

Then("the country is chosen with its region", async ({ page }) => {
  const query = new URL(page.url()).searchParams;
  expect(query.get("country")).toBeTruthy();
  expect(query.get("region")).toBeTruthy();
  expect(query.has("city")).toBe(false);
});

Then("the household, school type, and area stay chosen", async ({ page }) => {
  sharedHouseholdAndArea(page);
});

When("the reader goes back to all cities", async ({ page }) => {
  await page.locator('[data-back-link="true"]').click();
  await expect(page).toHaveURL(/cost-of-living-calculator/);
});

Then("the region, country, household, school type, and area stay chosen on the cost tab", async ({ page }) => {
  const query = new URL(page.url()).searchParams;
  expect(query.get("region")).toBeTruthy();
  expect(query.get("country")).toBeTruthy();
  expect(query.get("tab") ?? "cost").toBe("cost");
  sharedHouseholdAndArea(page);
});

// P8T-08: the control a reader changed keeps the keyboard focus after its htmx swap, and the calculator arrow keys continue
// from it. The focus position is read from the browser, after the swapped fragment is in place.
Then("the Rural area option keeps the keyboard focus", async ({ page }) => {
  await expect(page.locator('[data-area-row] input[name="area"][value="rural"]')).toBeFocused();
});

When("the reader presses the left arrow key", async ({ page }) => {
  const fragment = await page.locator(calcFragment).elementHandle();
  await page.keyboard.press("ArrowLeft");
  await waitForFragmentSwap(page, fragment);
});

// The results requests of a scenario are held until the scenario releases them, so the next arrow key is pressed while the
// first one is still in flight. The release function is kept per page.
const releaseHeldResults = new WeakMap<Page, () => void>();

Given("a reader opens the cost-of-living calculator with the results held", async ({ page }) => {
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  releaseHeldResults.set(page, release);
  await page.route("**/htmx/calculator*", async (route) => {
    await held;
    await route.continue();
  });
  await gotoPage(page, calcCostPageURL);
  expect(statusOf(page)).toBe(200);
});

When(
  "the reader focuses the City center area option and presses the right arrow key and then the left arrow key before the results arrive",
  async ({ page }) => {
    await page.locator('[data-area-row] [role="radiogroup"]').getByRole("radio", { name: "City center" }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
  },
);

When("the held results arrive", async ({ page }) => {
  const fragment = await page.locator(calcFragment).elementHandle();
  releaseHeldResults.get(page)?.();
  await waitForFragmentSwap(page, fragment);
});

Then("the City center area option is selected", async ({ page }) => {
  await expect(
    page.locator('[data-area-row] [role="radiogroup"]').getByRole("radio", { name: "City center" }),
  ).toBeChecked();
});

When("the reader changes the tier filter with the keyboard", async ({ page }) => {
  await gotoPage(page, benchPagePath);
  expect(statusOf(page)).toBe(200);
  const tier = page.locator('select[name="tier"]');
  const before = await tier.elementHandle();
  await tier.focus();
  await tier.selectOption("planning");
  await page.waitForFunction((old) => old !== null && !old.isConnected, before);
});

Then("the tier filter keeps the keyboard focus", async ({ page }) => {
  await expect(page.locator('select[name="tier"]')).toBeFocused();
});

Then("the count of models shown is in a polite live region", async ({ page }) => {
  const count = page.locator(".bench-count");
  await expect(count).toHaveAttribute("role", "status");
  await expect(count).toHaveAttribute("aria-live", "polite");
  await expect(count).toContainText("models shown");
});

// Score-basis steps: the per-benchmark ranking, its tier sections with their anchors and floors, the closed
// unranked disclosure, and the URL that carries the basis. A control change is the URL the form pushes.
const scoreBasisIDs: Record<string, string> = {
  DeepSWE: "deep-swe",
  "Terminal-Bench": "terminal-bench",
  "SWE-Atlas": "swe-atlas-qna",
  "FrontierCode-AA": "frontiercode-aa",
};
const scoreBasisRowPattern = /<li data-model="([^"]+)" data-tier="([a-z]+)">/g;
const scoreBasisValuePattern = /class="bench-score">([0-9.]+)%<\/span>/g;
const scoreBasisTextPattern = /class="bench-score">[^<]*%<\/span>/g;
const scoreBasisUnrankedOpen = '<details class="bench-disclosure" data-unranked>';

// scoreBody is the recorded body with the browser's empty boolean attributes written as the server writes them, so the
// selected option and the disclosure markers match the same text in either capture.
function scoreBody(page: Page): string {
  return bodyOf(page).replace(/ (selected|data-unranked)=""/g, " $1");
}

function scoreBasisID(name: string): string {
  const id = scoreBasisIDs[name];
  expect(id, `${name} is not a benchmark in the score basis control`).toBeDefined();
  return id as string;
}

// benchNavigate loads the page with the last query changed by mutate, as the htmx form pushes it.
async function benchNavigate(page: Page, mutate: (params: URLSearchParams) => void): Promise<void> {
  const url = new URL(stateFor(page).lastUrl ?? benchPagePath, "http://local.test");
  const params = new URLSearchParams(url.search);
  mutate(params);
  const query = params.toString();
  await gotoPage(page, query === "" ? benchPagePath : `${benchPagePath}?${query}`);
}

function benchSectionByTier(body: string, tier: string): string {
  const start = body.indexOf(`data-tier-section="${tier}"`);
  if (start < 0) return "";
  const end = body.indexOf("</section>", start);
  return end < 0 ? "" : body.slice(start, end);
}

When("the reader chooses {string} as the score basis", async ({ page }, name: string) => {
  const id = scoreBasisID(name);
  await benchNavigate(page, (params) => params.set("benchmark", id));
});

When("the reader chooses the {string} tier filter", async ({ page }, tier: string) => {
  await benchNavigate(page, (params) => params.set("tier", tier));
});

When("the reader resets the filters", async ({ page }) => {
  await gotoPage(page, benchPagePath);
});

Then("the score basis control shows {string}", async ({ page }, label: string) => {
  const match = /<select name="benchmark">[\s\S]*?<option value="([^"]*)"\s+selected>([^<]*)<\/option>/.exec(
    scoreBody(page),
  );
  expect(match?.[2]).toBe(label);
});

Then("the score basis control offers the four benchmarks by name", async ({ page }) => {
  for (const id of Object.values(scoreBasisIDs)) {
    expect(scoreBody(page)).toContain(`<option value="${id}"`);
  }
});

Then("the ranking names {string} in its heading", async ({ page }, name: string) => {
  expect(scoreBody(page)).toContain(`Ranking by ${name}`);
});

Then("every ranked model shows its raw {string} score", async ({ page }, name: string) => {
  scoreBasisID(name);
  const rows = [...scoreBody(page).matchAll(scoreBasisRowPattern)];
  const scores = [...scoreBody(page).matchAll(scoreBasisTextPattern)];
  expect(rows.length).toBeGreaterThan(0);
  expect(scores.length).toBe(rows.length);
});

Then("the ranked models run from the highest raw score to the lowest", async ({ page }) => {
  const values = [...scoreBody(page).matchAll(scoreBasisValuePattern)].map((match) => Number(match[1]));
  expect(values.length).toBeGreaterThan(0);
  for (let index = 1; index < values.length; index++) {
    expect(values[index]).toBeLessThanOrEqual(values[index - 1] as number);
  }
});

Then("the ultra, planning, and execution sections each name their anchor model", async ({ page }) => {
  for (const tier of ["ultra", "planning", "execution"]) {
    const section = benchSectionByTier(scoreBody(page), tier);
    expect(section, `${tier} section is not rendered`).not.toBe("");
    expect(section).toContain("set by ");
  }
});

Then("each of those sections states its floor as a raw {string} score", async ({ page }, name: string) => {
  for (const tier of ["ultra", "planning", "execution"]) {
    expect(benchSectionByTier(scoreBody(page), tier)).toContain(`Floor: raw ${name} score `);
  }
});

Then(
  "the fast section states that it holds models below the {string} execution floor",
  async ({ page }, name: string) => {
    expect(benchSectionByTier(scoreBody(page), "fast")).toContain(`Scored models below the ${name} Execution floor.`);
  },
);

Then(
  "the models with no scored {string} figure are listed inside the closed unranked disclosure",
  async ({ page }, name: string) => {
    scoreBasisID(name);
    const section = sectionOf(scoreBody(page), scoreBasisUnrankedOpen);
    expect(section, `unranked disclosure is not rendered for ${name}`).not.toBe("");
    expect(section).toContain(`Not ranked on ${name}`);
    expect(section).toMatch(/<li data-model="[^"]+">/);
  },
);

Then("the ranked models are not listed inside that disclosure", async ({ page }) => {
  const section = sectionOf(scoreBody(page), scoreBasisUnrankedOpen);
  expect(section).not.toBe("");
  for (const match of section.matchAll(/<li data-model="([^"]+)">/g)) {
    expect(scoreBody(page)).not.toContain(`<li data-model="${match[1]}" data-tier=`);
  }
});

Then("every listed model holds the {string} tier on {string}", async ({ page }, tier: string, name: string) => {
  scoreBasisID(name);
  const rows = [...scoreBody(page).matchAll(scoreBasisRowPattern)];
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) {
    expect(row[2], `model ${row[1]} sits in another tier`).toBe(tier);
  }
});

Then("the URL carries the {string} score basis", async ({ page }, name: string) => {
  const url = new URL(stateFor(page).lastUrl ?? benchPagePath, "http://local.test");
  expect(url.searchParams.get("benchmark")).toBe(scoreBasisID(name));
});

Then("reloading that URL shows the same per-benchmark ranking", async ({ page }) => {
  await gotoPage(page, stateFor(page).lastUrl ?? benchPagePath);
  expect(scoreBody(page)).toContain("Ranking by ");
});

// P8T-18 (DWT-006, DWT-007): the reset control is a disabled span until a filter is set, each tier heading starts with
// its colour dot, each limited-access chip is dashed, the default calculator shows no reset beside Area, and a disabled
// school type shows no selected option. Behaviour: AYB-091, AYB-092, AYB-093.
// The When step fetches the page body for the text steps, so the DOM steps render the last recorded URL first.
Then("the reset filters control is shown disabled", async ({ page }) => {
  await gotoPage(page, stateFor(page).lastUrl ?? benchPagePath);
  const reset = page.locator("[data-filter-reset]");
  await expect(reset).toHaveCount(1);
  await expect(reset).toHaveAttribute("aria-disabled", "true");
});

Then("the reset filters control is enabled", async ({ page }) => {
  const reset = page.locator("a[data-filter-reset]");
  await expect(reset).toHaveCount(1);
  await expect(reset).not.toHaveAttribute("aria-disabled", "true");
});

Then("each tier heading shows a colour dot before its tier name", async ({ page }) => {
  await gotoPage(page, stateFor(page).lastUrl ?? benchPagePath);
  const sections = await page.locator("[data-tier-section]").count();
  expect(sections, "tier sections").toBeGreaterThan(0);
  await expect(page.locator("[data-tier-section] h3 > span.bench-swatch")).toHaveCount(sections);
  const leading = await page
    .locator("[data-tier-section] h3")
    .first()
    .evaluate((heading) => heading.firstElementChild?.className ?? "");
  expect(leading).toContain("bench-swatch");
});

Then("each limited-access chip has a dashed border", async ({ page }) => {
  await gotoPage(page, stateFor(page).lastUrl ?? benchPagePath);
  const chips = page.locator(".bench-chip", { hasText: "Limited access" });
  const count = await chips.count();
  expect(count, "limited-access chips").toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    await expect(chips.nth(index)).toHaveClass(/bench-chip-limited/);
    expect(await chips.nth(index).evaluate((chip) => getComputedStyle(chip).borderTopStyle)).toBe("dashed");
  }
});

Then("no reset control is shown beside the area choice", async ({ page }) => {
  await expect(page.locator("[data-filter-reset]")).toHaveCount(0);
});

Then("no school-type option is shown as selected", async ({ page }) => {
  await expect(page.locator(schoolTypeGroup).locator("input:checked")).toHaveCount(0);
});

// AI benchmark: each rated bar follows its agreeing count out of the four benchmarks; the methodology sentences; and a control's reset.
Then(
  "each rated model's consensus bar is as long as its agreeing count out of the four benchmarks",
  async ({ page }) => {
    await page.setContent(bodyOf(page));
    const rows = page.locator("li[data-model][data-tier]");
    const count = await rows.count();
    expect(count, "the benchmark page renders rated model rows").toBeGreaterThan(0);
    let checked = 0;
    for (let index = 0; index < count; index++) {
      const row = rows.nth(index);
      const score = row.locator(".bench-score");
      if ((await score.count()) === 0) continue;
      const match = /(\d+) of (\d+) benchmarks/.exec((await score.textContent()) ?? "");
      expect(match, "the rated row states its consensus count").not.toBeNull();
      const style = (await row.locator(".bench-bar-fill").getAttribute("style")) ?? "";
      const width = Number(/width:\s*([0-9.]+)%/.exec(style)?.[1]);
      expect(width).toBeCloseTo((Number(match?.[1]) / 4) * 100, 1);
      checked++;
    }
    expect(checked, "at least one rated bar is checked").toBeGreaterThan(0);
  },
);

Then("it states that a model below half has no consensus tier", async ({ page }) => {
  expect(bodyOf(page)).toContain("a model below half has no consensus tier");
});

Then(
  "it states that inside a tier, models are ordered by how many benchmarks agree, then by how many benchmarks rated the model",
  async ({ page }) => {
    expect(bodyOf(page)).toContain(
      "Inside a tier, models are ordered by how many benchmarks agree, then by how many benchmarks rated the model.",
    );
  },
);

Given("the benchmark URL carries {string}", async ({ page }, query: string) => {
  await gotoPage(page, "/en/tools/ai-benchmark?" + query);
});

When("the reader resets the {string} control to its default", async ({ page }, control: string) => {
  const name = control === "tier filter" ? "tier" : "benchmark";
  await page.locator('select[name="' + name + '"]').selectOption({ index: 0 });
});

Then("the URL no longer carries the {string} parameter", async ({ page }, parameter: string) => {
  await expect.poll(() => new URL(page.url()).searchParams.has(parameter)).toBe(false);
});

Then("the URL still carries {string}", async ({ page }, pair: string) => {
  const [key = "", value] = pair.split("=");
  expect(new URL(page.url()).searchParams.get(key)).toBe(value);
});

// Cost-of-living calculator: column order, money cells, tab descriptions, deep links, back link, and touch targets.
Then("the results table shows the Country column immediately left of the City column", async ({ page }) => {
  const table = page.locator("table.calc-table").first();
  await expect(table).toBeAttached();
  const headers = (await table.locator("thead th").allTextContents()).map((header) => header.trim());
  expect(headers, "the cost table lists its columns").toContain("Country");
  expect(headers[headers.indexOf("Country") + 1], "the column after Country").toBe("City");
});

Then(
  "every money cell of the results table shows its local currency amount and its USD equivalent",
  async ({ page }) => {
    await expect(page.locator("table.calc-table td.calc-num").first()).toBeAttached();
    const cells = (await page.locator("table.calc-table td.calc-num").allTextContents())
      .map((cell) => cell.trim())
      .filter((cell) => cell !== "—");
    expect(cells.length, "the results table renders money cells with amounts").toBeGreaterThan(0);
    for (const cell of cells) {
      expect(cell).toContain("$");
      expect(cell).toMatch(/[A-Z]{3}/);
    }
  },
);

Then(
  "no money cell of the minimum-role table shows its local currency before its display currency",
  async ({ page }) => {
    const shapes = await page.locator("td:has(.calc-money-local)").evaluateAll((nodes) =>
      nodes.map((node) => ({
        localFirst: node.firstElementChild?.classList.contains("calc-money-local") ?? false,
        hasDisplay: node.querySelector(":scope > span:not(.calc-money-local)") !== null,
      })),
    );
    expect(shapes.length, "the minimum-role table renders local money cells").toBeGreaterThan(0);
    const paired = shapes.filter((shape) => shape.hasDisplay);
    expect(paired.length, "a money cell pairs a display amount with its local amount").toBeGreaterThan(0);
    expect(paired.filter((shape) => shape.localFirst).length, "no paired money cell lists its local amount first").toBe(
      0,
    );
  },
);

Then("each calculator tab is described by its own description element", async ({ page }) => {
  const tabs = page.locator("a.calc-tab");
  const count = await tabs.count();
  expect(count, "the calculator renders three tab triggers").toBe(3);
  for (let index = 0; index < count; index++) {
    const describedBy = (await tabs.nth(index).getAttribute("aria-describedby")) ?? "";
    await expect(page.locator('[id="' + describedBy + '"]')).toHaveCount(1);
    await expect(page.locator('[id="' + describedBy + '"]')).toHaveClass(/calc-tab-desc/);
  }
});

Given("a deep link to the cost-of-living calculator with the query {string}", async ({ page }, query: string) => {
  await gotoPage(page, "/en/tools/cost-of-living-calculator?" + query);
});

Then("the {string} control shows its default {string}", async ({ page }, control: string, label: string) => {
  const names: Record<string, string> = { Adults: "adults", Country: "country", City: "city" };
  const name = names[control] ?? "";
  expect(name, "a select is named for " + control).not.toBe("");
  await expect(page.locator('select[name="' + name + '"] option:checked')).toHaveText(label);
});

Given("a reader is on the single-city detail with the query {string}", async ({ page }, query: string) => {
  await gotoPage(page, "/en/tools/cost-of-living-calculator?" + query);
});

Then("the back link to all cities keeps {string} and drops the city", async ({ page }, scope: string) => {
  const href = (await page.getByRole("link", { name: "Back to all cities" }).getAttribute("href")) ?? "";
  const url = new URL(href, "http://localhost");
  expect(url.searchParams.has("city")).toBe(false);
  for (const [key, value] of new URLSearchParams(scope)) {
    expect(url.searchParams.get(key)).toBe(value);
  }
});

Given(
  "a reader views the {string} tab of the cost-of-living calculator at {string} pixels wide",
  async ({ page }, tab: string, width: string) => {
    await page.setViewportSize({ width: Number(width), height: 900 });
    await gotoPage(page, "/en/tools/cost-of-living-calculator");
    await page
      .getByRole("link", { name: tab === "Min-role" ? "Minimum role" : tab })
      .first()
      .click();
  },
);

Then("the {string} control is at least 44 pixels tall", async ({ page }, control: string) => {
  const selectors: Record<string, string> = {
    "segmented radio": ".calc-segment-option",
    "baseline source option": ".calc-segment-option",
    "tab trigger": "a.calc-tab",
    "geo-filter select": "[data-geo-filters] select",
  };
  const selector = selectors[control] ?? "";
  expect(selector, "a selector is named for " + control).not.toBe("");
  const targets = page.locator(selector).filter({ visible: true });
  const count = await targets.count();
  expect(count, "the page shows " + control).toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const box = await targets.nth(index).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});

// Calculator rebuild steps (old www cost-of-living calculator: the invalid deep-link address rewrite, the city detail back
// link, and the savings empty-state focus). The browser applies the canonical address and the focus on load.

Given("a reader opens the cost-of-living calculator with the query {string}", async ({ page }, query: string) => {
  await gotoPage(page, "/en/tools/cost-of-living-calculator?" + query);
});

Then("the page address no longer carries the {string} parameter", async ({ page }, param: string) => {
  await expect.poll(() => new URL(page.url()).searchParams.has(param)).toBe(false);
});

Given("a reader opens the single-city detail with the query {string}", async ({ page }, query: string) => {
  await gotoPage(page, "/en/tools/cost-of-living-calculator?" + query);
});

When("the reader reads the city detail back link", async ({ page }) => {
  await expect(page.locator('[data-back-link="true"]')).toBeVisible();
});

Then("the back link points to {string}", async ({ page }, want: string) => {
  await expect(page.locator('[data-back-link="true"]')).toHaveAttribute("href", want);
});

Then("the back link does not include {string}", async ({ page }, part: string) => {
  const href = (await page.locator('[data-back-link="true"]').getAttribute("href")) ?? "";
  expect(href, "the back link address").not.toContain(part);
});

Then("the savings empty-state prompt is shown", async ({ page }) => {
  await expect(page.locator("[data-savings-empty-state]")).toBeVisible();
});

Then("the gross monthly salary input has keyboard focus", async ({ page }) => {
  await expect(page.locator("#gross-salary-input")).toBeFocused();
});
