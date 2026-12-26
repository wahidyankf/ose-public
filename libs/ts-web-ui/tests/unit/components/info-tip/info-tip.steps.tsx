import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { expect } from "vitest";

import { InfoTip } from "#ui/components/info-tip";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/info-tip/info-tip.feature"),
);

type FeatureContext = Parameters<Parameters<typeof describeFeature>[1]>[0];
type FeatureView = Readonly<{
  Scenario: (
    description: string,
    callback: Parameters<FeatureContext["Scenario"]>[1],
  ) => ReturnType<FeatureContext["Scenario"]>;
}>;
type ScenarioContext = Parameters<Parameters<FeatureContext["Scenario"]>[1]>[0];
type StepView = Readonly<Pick<ScenarioContext, "Given" | "When" | "Then" | "And" | "But">>;

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/info-tip/info-tip.feature: Trigger button renders
  Scenario("Trigger button renders", ({ When, Then }: StepView) => {
    let trigger: HTMLElement;

    When('I render an InfoTip with title "Volume" and text "Adjust the volume"', () => {
      cleanup();
      render(<InfoTip title="Volume" text="Adjust the volume" />);
      trigger = screen.getByRole("button", { name: "Volume" });
    });

    Then('the trigger button with aria-label "Volume" should be visible', () => {
      expect(trigger.getAttribute("aria-label")).toBe("Volume");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/info-tip/info-tip.feature: Click trigger opens Sheet
  Scenario("Click trigger opens Sheet", ({ Given, When, Then }: StepView) => {
    let sheetDescription: HTMLElement;

    Given('I render an InfoTip with title "Volume" and text "Adjust the volume"', () => {
      cleanup();
      render(<InfoTip title="Volume" text="Adjust the volume" />);
      expect(screen.getByRole("button", { name: "Volume" })).toBeDefined();
    });

    When("the user clicks the trigger button", () => {
      cleanup();
      render(<InfoTip title="Volume" text="Adjust the volume" />);
      fireEvent.click(screen.getByRole("button", { name: "Volume" }));
      sheetDescription = screen.getByText("Adjust the volume");
    });

    Then('the Sheet with title "Volume" should be visible', () => {
      expect(sheetDescription.textContent).toBe("Adjust the volume");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/info-tip/info-tip.feature: Sheet close button closes Sheet
  Scenario("Sheet close button closes Sheet", ({ Given, When, Then, And }: StepView) => {
    let sheetClosed = false;

    Given('I render an InfoTip with title "Volume" and text "Adjust the volume"', () => {
      cleanup();
      render(<InfoTip title="Volume" text="Adjust the volume" />);
      expect(screen.getByRole("button", { name: "Volume" })).toBeDefined();
    });

    When("the user clicks the trigger button", () => {
      cleanup();
      render(<InfoTip title="Volume" text="Adjust the volume" />);
      fireEvent.click(screen.getByRole("button", { name: "Volume" }));
      expect(screen.getByText("Adjust the volume")).toBeDefined();
    });

    And("the user clicks the close button", () => {
      cleanup();
      render(<InfoTip title="Volume" text="Adjust the volume" />);
      fireEvent.click(screen.getByRole("button", { name: "Volume" }));
      fireEvent.click(screen.getByRole("button", { name: /got it/iu }));
      sheetClosed = screen.queryByText("Adjust the volume") === null;
    });

    Then("the Sheet should not be visible", () => {
      expect(sheetClosed).toBe(true);
    });
  });
});
