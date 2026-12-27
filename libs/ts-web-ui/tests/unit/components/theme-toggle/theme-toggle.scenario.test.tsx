import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { screen, fireEvent } from "@testing-library/react";
import { expect } from "vitest";
import { ThemeToggle } from "#ui/components/theme-toggle";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/theme-toggle/theme-toggle.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/theme-toggle/theme-toggle.feature: The toggle switches the theme, relabels itself, and remembers the choice
  Scenario(
    "The toggle switches the theme, relabels itself, and remembers the choice",
    ({ Given, When, Then, And }: StepView) => {
      Given('the theme is "light"', () => {
        localStorage.clear();
        document.documentElement.classList.remove("light-theme");
        localStorage.setItem("theme", "light");
        mountAcrossSteps(<ThemeToggle />);
        expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeTruthy();
      });

      When("the user clicks the theme toggle", () => {
        fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
      });

      Then('the page theme is "dark" and the toggle is labelled "Switch to light theme"', () => {
        expect(document.documentElement.classList.contains("light-theme")).toBe(false);
        expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeTruthy();
      });

      And('the stored theme is "dark"', () => {
        expect(localStorage.getItem("theme")).toBe("dark");
      });
    },
  );
});
