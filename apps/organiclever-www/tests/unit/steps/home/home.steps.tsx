import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup } from "@testing-library/react";
import { expect } from "vitest";

import { HomeContent } from "@/features/home";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/apps/organiclever/www/behaviours/frontend/home/home.feature`,
);

type Step = (name: string, callback: () => void) => void;
interface Steps {
  readonly When: Step;
  readonly Then: Step;
}
interface Feature {
  readonly Scenario: (name: string, define: (steps: Steps) => void) => void;
  readonly AfterEachScenario: (callback: () => void) => void;
}

describeFeature(feature, ({ Scenario, AfterEachScenario: afterEachScenario }: Feature) => {
  afterEachScenario(() => {
    cleanup();
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon headline visible
  Scenario("Coming-soon headline visible", ({ When, Then }: Steps) => {
    When("I navigate to the coming-soon page", () => {
      cleanup();
      render(<HomeContent />);
    });

    Then('I see text "OrganicLever is coming soon."', () => {
      expect(screen.getByText(/OrganicLever is coming soon\./iu)).toBeDefined();
    });
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon page explains the product is paused
  Scenario("Coming-soon page explains the product is paused", ({ When, Then }: Steps) => {
    When("I navigate to the coming-soon page", () => {
      cleanup();
      render(<HomeContent />);
    });

    Then('I see text "The OrganicLever product is paused for now"', () => {
      expect(screen.getByText(/The OrganicLever product is paused for now/iu)).toBeDefined();
    });
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/home/home.feature: Coming-soon page has no forms
  Scenario("Coming-soon page has no forms", ({ When, Then }: Steps) => {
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
