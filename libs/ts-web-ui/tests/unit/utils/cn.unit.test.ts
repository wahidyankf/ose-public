import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";

import { cn } from "#ui/utils/cn";
import type { FeatureView, StepView } from "#ui-test/scenario-views";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../specs/libs/ts-web-ui/behaviours/utils/cn.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/utils/cn.feature: cn joins class names and lets the later Tailwind utility win a conflict
  Scenario("cn joins class names and lets the later Tailwind utility win a conflict", ({ When, Then }: StepView) => {
    let joined = "";
    When('cn is called with "px-2 text-sm" and "px-4"', () => {
      joined = cn("px-2 text-sm", "px-4");
    });
    Then('the joined class name is "text-sm px-4"', () => {
      expect(joined).toBe("text-sm px-4");
    });
  });
});
