import path from "path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup } from "@testing-library/react";
import { expect } from "vitest";

import { HomeContent } from "@/features/home";

const feature = await loadFeature(
  path.resolve(__dirname, "../../../../../../specs/apps/organiclever/www/behaviours/frontend/home/home.feature"),
);

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  AfterEachScenario(() => {
    cleanup();
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon headline visible
  Scenario("Coming-soon headline visible", ({ When, Then }) => {
    When("I navigate to the coming-soon page", () => {
      cleanup();
      render(<HomeContent />);
    });

    Then('I see text "OrganicLever is coming soon."', () => {
      expect(screen.getByText(/OrganicLever is coming soon\./i)).toBeDefined();
    });
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon page explains the product is paused
  Scenario("Coming-soon page explains the product is paused", ({ When, Then }) => {
    When("I navigate to the coming-soon page", () => {
      cleanup();
      render(<HomeContent />);
    });

    Then('I see text "The OrganicLever product is paused for now"', () => {
      expect(screen.getByText(/The OrganicLever product is paused for now/i)).toBeDefined();
    });
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon page has no forms
  Scenario("Coming-soon page has no forms", ({ When, Then }) => {
    When("I navigate to the coming-soon page", () => {
      cleanup();
      render(<HomeContent />);
    });

    Then("the page has no forms", () => {
      expect(document.querySelectorAll("form")).toHaveLength(0);
      expect(document.querySelectorAll("input, select, textarea")).toHaveLength(0);
    });
  });
});
