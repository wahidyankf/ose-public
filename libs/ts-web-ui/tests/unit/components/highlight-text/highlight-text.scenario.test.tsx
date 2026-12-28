import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";
import { expect } from "vitest";
import { HighlightText } from "#ui/components/highlight-text";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/highlight-text/highlight-text.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/highlight-text/highlight-text.feature: Every case-insensitive match is marked
  Scenario("Every case-insensitive match is marked", ({ Given, Then }: StepView) => {
    let container: HTMLElement;

    Given('the text "Salt and salt, not pepper" is highlighted for the search "salt"', () => {
      container = mountAcrossSteps(<HighlightText text="Salt and salt, not pepper" searchTerm="salt" />);
    });

    Then('the marked parts are "Salt" and "salt"', () => {
      const marks = Array.from(
        container.querySelectorAll("mark"),
        (mark: Readonly<Pick<Node, "textContent">>) => mark.textContent,
      );

      expect(marks).toEqual(["Salt", "salt"]);
    });
  });
});
