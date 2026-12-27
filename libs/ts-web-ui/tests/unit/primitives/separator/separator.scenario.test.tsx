import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";
import { expect } from "vitest";
import { Separator } from "#ui/primitives/separator";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/separator/separator.feature`,
);

function orientationOf(value: string | null | undefined): "horizontal" | "vertical" {
  if (value === "horizontal" || value === "vertical") {
    return value;
  }
  throw new TypeError(`unknown separator orientation ${String(value)}`);
}

describeFeature(feature, ({ ScenarioOutline }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/separator/separator.feature: A separator renders horizontal or vertical and decorative by default
  ScenarioOutline(
    "A separator renders horizontal or vertical and decorative by default",
    ({ Given, Then, And }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      let separator: HTMLElement | null;

      Given('a separator with orientation "<orientation>" and decorative "<decorative>"', () => {
        const container = mountAcrossSteps(
          <Separator orientation={orientationOf(examples.orientation)} decorative={examples.decorative === "true"} />,
        );
        separator = container.querySelector<HTMLElement>('[data-slot="separator"]');
      });

      Then('the separator has the orientation "<orientation>"', () => {
        expect(separator?.dataset.orientation).toBe(examples.orientation);
      });

      And('the separator has the role "<role>"', () => {
        expect(separator?.getAttribute("role")).toBe(examples.role);
      });
    },
  );
});
