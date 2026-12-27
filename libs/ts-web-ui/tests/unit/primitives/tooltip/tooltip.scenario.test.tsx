import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { screen, fireEvent } from "@testing-library/react";
import { expect } from "vitest";
import { Tooltip, TooltipContent, TooltipProvider } from "#ui/primitives/tooltip";
import { TooltipTestTrigger } from "./tooltip-test-trigger";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";

const SAVE_TOOLTIP_TEXT = "Save draft";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/tooltip/tooltip.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/tooltip/tooltip.feature: A tooltip shows on hover and on keyboard focus
  Scenario("A tooltip shows on hover and on keyboard focus", ({ Given, When, Then }: StepView) => {
    let trigger: HTMLElement;

    Given('a button labelled "Save" with the tooltip "Save draft"', () => {
      mountAcrossSteps(
        <TooltipProvider delayDuration={0}>
          <Tooltip>
            <TooltipTestTrigger />
            <TooltipContent>{SAVE_TOOLTIP_TEXT}</TooltipContent>
          </Tooltip>
        </TooltipProvider>,
      );
      trigger = screen.getByRole("button", { name: "Save" });
    });

    When("the user hovers the button", () => {
      fireEvent.pointerMove(trigger, { pointerType: "mouse" });
    });

    Then('the tooltip "Save draft" is shown', async () => {
      const matchingTooltips = await screen.findAllByText("Save draft");
      expect(matchingTooltips.length).toBeGreaterThan(0);
    });

    When("the user moves the pointer away and focuses the button with the keyboard", () => {
      fireEvent.pointerLeave(trigger, { pointerType: "mouse" });
      fireEvent.focus(trigger);
    });

    Then('the tooltip "Save draft" is shown on keyboard focus', async () => {
      const visibleTooltips = await screen.findAllByText("Save draft");
      expect(visibleTooltips.length).toBeGreaterThan(0);
    });
  });
});
