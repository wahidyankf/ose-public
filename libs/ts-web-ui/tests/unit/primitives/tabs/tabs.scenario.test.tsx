import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { screen, fireEvent } from "@testing-library/react";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";
import { expect } from "vitest";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "#ui/primitives/tabs";

const OVERVIEW_TAB_LABEL = "Overview";
const DETAILS_TAB_LABEL = "Details";
const OVERVIEW_PANEL_TEXT = "Overview panel";
const DETAILS_PANEL_TEXT = "Details panel";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/tabs/tabs.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/tabs/tabs.feature: Activating a tab shows its panel and hides the others
  Scenario("Activating a tab shows its panel and hides the others", ({ Given, When, Then, And }: StepView) => {
    Given('tabs "Overview" and "Details" with the "Overview" panel showing', () => {
      mountAcrossSteps(
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">{OVERVIEW_TAB_LABEL}</TabsTrigger>
            <TabsTrigger value="details">{DETAILS_TAB_LABEL}</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">{OVERVIEW_PANEL_TEXT}</TabsContent>
          <TabsContent value="details">{DETAILS_PANEL_TEXT}</TabsContent>
        </Tabs>,
      );
      expect(screen.getByText("Overview panel")).toBeTruthy();
    });

    When('the user activates the "Details" tab', () => {
      // Radix activates a tab on a primary mouse-down, not on click.
      fireEvent.mouseDown(screen.getByRole("tab", { name: "Details" }), { button: 0, ctrlKey: false });
    });

    Then('the "Details" panel is shown', () => {
      expect(screen.getByText("Details panel")).toBeTruthy();
    });

    And('the "Overview" panel is hidden', () => {
      expect(screen.queryByText("Overview panel")).toBeNull();
    });
  });
});
