import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup } from "@testing-library/react";
import { expect } from "vitest";

import { HomeContent } from "@/features/home";
import { contrastRatio, LANDING_ACCESSIBILITY_COLORS } from "@/features/home/core/accessibility-style";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/apps/organiclever/www/behaviours/frontend/accessibility/accessibility.feature`,
);

type Step = (name: string, callback: () => void) => void;
interface Steps {
  readonly Given: Step;
  readonly When: Step;
  readonly Then: Step;
  readonly And: Step;
}
interface Feature {
  readonly Scenario: (name: string, define: (steps: Steps) => void) => void;
  readonly Background: (define: (steps: { readonly Given: Step }) => void) => void;
}
const MINIMUM_CONTRAST_RATIO = 4.5;

describeFeature(feature, ({ Scenario, Background }: Feature) => {
  Background(({ Given }: { readonly Given: Step }) => {
    Given("the app is running", () => {
      cleanup();
      expect(HomeContent).toBeTypeOf("function");
    });
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/accessibility/accessibility.feature: Pages have proper heading hierarchy
  Scenario("Pages have proper heading hierarchy", ({ When, Then, And }: Steps) => {
    When("I navigate to any page", () => {
      render(<HomeContent />);
    });

    Then("each page should have exactly one h1 element", () => {
      const h1Elements = screen.getAllByRole("heading", { level: 1 });
      expect(h1Elements).toHaveLength(1);
    });

    And("heading levels should not skip (no h1 followed by h3)", () => {
      const headings = screen.queryAllByRole("heading");
      const levels = headings.map(({ tagName }: { readonly tagName: string }) => Number(tagName.replace("H", "")));
      for (let i = 1; i < levels.length; i++) {
        const prev = levels[i - 1] ?? 0;
        const curr = levels[i] ?? 0;
        if (curr > prev) {
          expect(curr - prev).toBeLessThanOrEqual(1);
        }
      }
    });
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/accessibility/accessibility.feature: Color contrast meets WCAG AA requirements
  Scenario("Color contrast meets WCAG AA requirements", ({ When, Then, And }: Steps) => {
    When("I navigate to any page", () => {
      render(<HomeContent />);
    });

    Then("all text should meet WCAG AA contrast ratio (4.5:1 for normal text)", () => {
      expect(
        contrastRatio(LANDING_ACCESSIBILITY_COLORS.text, LANDING_ACCESSIBILITY_COLORS.background),
      ).toBeGreaterThanOrEqual(MINIMUM_CONTRAST_RATIO);
    });

    And("all interactive elements should have sufficient contrast", () => {
      expect(
        contrastRatio(LANDING_ACCESSIBILITY_COLORS.interactiveText, LANDING_ACCESSIBILITY_COLORS.interactiveBackground),
      ).toBeGreaterThanOrEqual(MINIMUM_CONTRAST_RATIO);
    });
  });

  // @scenario specs/apps/organiclever/www/behaviours/frontend/accessibility/accessibility.feature: Images have text alternatives
  Scenario("Images have text alternatives", ({ When, Then }: Steps) => {
    When("I navigate to any page", () => {
      render(<HomeContent />);
    });

    Then("images should have alt attributes", () => {
      const images = document.querySelectorAll("img");
      for (const img of images) {
        expect(img.getAttribute("alt")).not.toBeNull();
      }
    });
  });
});
