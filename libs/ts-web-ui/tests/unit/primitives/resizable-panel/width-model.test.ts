import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { describe, it, expect } from "vitest";
import { clampWidth, parsePersistedWidth } from "#ui/primitives/resizable-panel/width-model";
import type { FeatureView, StepView } from "#ui-test/scenario-views";

const EXPECTED_MAXIMUM_WIDTH_PX = 350;
const EXPECTED_MINIMUM_WIDTH_PX = 150;
const EXPECTED_IN_RANGE_WIDTH_PX = 250;

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/resizable-panel/width-model.feature`,
);

describe("clampWidth", () => {
  it("clamps a requested width above the maximum to 35% of the viewport", () => {
    const requestedPx = 900;
    const viewportPx = 1000;
    const minPct = 15;
    const maxPct = 35;

    const result = clampWidth(requestedPx, viewportPx, minPct, maxPct);

    expect(result).toBe(EXPECTED_MAXIMUM_WIDTH_PX);
  });

  it("clamps a requested width below the minimum to 15% of the viewport", () => {
    const requestedPx = 50;
    const viewportPx = 1000;
    const minPct = 15;
    const maxPct = 35;

    const result = clampWidth(requestedPx, viewportPx, minPct, maxPct);

    expect(result).toBe(EXPECTED_MINIMUM_WIDTH_PX);
  });

  it("keeps a requested width already inside the band unchanged", () => {
    const requestedPx = 250;
    const viewportPx = 1000;
    const minPct = 15;
    const maxPct = 35;

    const result = clampWidth(requestedPx, viewportPx, minPct, maxPct);

    expect(result).toBe(EXPECTED_IN_RANGE_WIDTH_PX);
  });
});

describe("parsePersistedWidth", () => {
  it("rejects an unparseable persisted value", () => {
    const result = parsePersistedWidth("not-a-number");

    expect(result).toBeUndefined();
  });
});

describeFeature(feature, ({ ScenarioOutline }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/width-model.feature: parsePersistedWidth returns nothing for text that is not a number
  ScenarioOutline(
    "parsePersistedWidth returns nothing for text that is not a number",
    ({ When, Then }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      let parsed: number | undefined;

      When('parsePersistedWidth reads the stored text "<text>"', () => {
        const { text } = examples;
        if (text === undefined || text === null) {
          throw new TypeError("the outline has no text example");
        }
        parsed = parsePersistedWidth(text);
      });

      Then("the parsed width is nothing", () => {
        expect(parsed).toBeUndefined();
      });
    },
  );
});
