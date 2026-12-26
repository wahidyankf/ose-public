import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect } from "vitest";

import { Button } from "#ui/components/button";
import { BUTTON_VARIANTS, BUTTON_SIZES, requireFixtureChoice } from "#ui/utils/fixture-choice";

const PRIMARY_BUTTON_LABEL = "Click me";
const ICON_BUTTON_TEXT = "X";
const DISABLED_BUTTON_LABEL = "Disabled";
const LINK_BUTTON_LABEL = "Link Button";
const ACCESSIBLE_BUTTON_LABEL = "Accessible Button";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/button/button.feature"),
);

type FeatureContext = Parameters<Parameters<typeof describeFeature>[1]>[0];
type FeatureView = Readonly<{
  Scenario: (
    description: string,
    callback: Parameters<FeatureContext["Scenario"]>[1],
  ) => ReturnType<FeatureContext["Scenario"]>;
  ScenarioOutline: (
    description: string,
    callback: Parameters<FeatureContext["ScenarioOutline"]>[1],
  ) => ReturnType<FeatureContext["ScenarioOutline"]>;
}>;
type ScenarioContext = Parameters<Parameters<FeatureContext["Scenario"]>[1]>[0];
type StepView = Readonly<Pick<ScenarioContext, "Given" | "When" | "Then" | "And" | "But">>;

describeFeature(feature, ({ Scenario, ScenarioOutline }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Renders with default variant and size
  Scenario("Renders with default variant and size", ({ When, Then, And }: StepView) => {
    let button: HTMLElement;

    When('the Button is rendered with label "Click me"', () => {
      cleanup();
      render(<Button>{PRIMARY_BUTTON_LABEL}</Button>);
      button = screen.getByRole("button", { name: "Click me" });
    });

    Then("the button element should be present in the document", () => {
      expect(button.textContent).toBe("Click me");
    });

    And('the button should have data-variant "default"', () => {
      expect(button.dataset.variant ?? null).toBe("default");
    });

    And('the button should have data-size "default"', () => {
      expect(button.dataset.size ?? null).toBe("default");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Each button variant is marked with its name
  ScenarioOutline(
    "Each button variant is marked with its name",
    ({ When, Then }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      const variant = requireFixtureChoice(BUTTON_VARIANTS, examples.variant, "button variant");
      let button: HTMLElement;

      When('I render a Button with variant "<variant>"', () => {
        cleanup();
        render(<Button variant={variant}>{variant}</Button>);
        button = screen.getByRole("button", { name: variant });
      });

      Then('the button should have data-variant "<variant>"', () => {
        expect(button.dataset.variant ?? null).toBe(variant);
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Each button size is marked with its name
  ScenarioOutline(
    "Each button size is marked with its name",
    ({ When, Then }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      const size = requireFixtureChoice(BUTTON_SIZES, examples.size, "button size");
      let button: HTMLElement;

      When('I render a Button with size "<size>"', () => {
        cleanup();
        render(
          <Button size={size} aria-label={`button-${size}`}>
            {ICON_BUTTON_TEXT}
          </Button>,
        );
        button = screen.getByRole("button", { name: `button-${size}` });
      });

      Then('the button should have data-size "<size>"', () => {
        expect(button.dataset.size ?? null).toBe(size);
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Supports disabled state
  Scenario("Supports disabled state", ({ When, Then }: StepView) => {
    let button: HTMLElement;

    When('the Button is rendered as disabled with label "Disabled"', () => {
      cleanup();
      render(<Button disabled>{DISABLED_BUTTON_LABEL}</Button>);
      button = screen.getByRole("button", { name: "Disabled" });
    });

    Then("the button element should have the disabled attribute", () => {
      expect(button.hasAttribute("disabled")).toBe(true);
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Renders as child element when asChild is true
  Scenario("Renders as child element when asChild is true", ({ When, Then, And }: StepView) => {
    let link: HTMLElement;

    When(
      'the Button is rendered with asChild wrapping an anchor to "https://example.com/test" with label "Link Button"',
      () => {
        cleanup();
        render(
          <Button asChild>
            <a href="https://example.com/test">{LINK_BUTTON_LABEL}</a>
          </Button>,
        );
        link = screen.getByRole("link", { name: "Link Button" });
      },
    );

    Then('a link element with label "Link Button" should be present', () => {
      expect(link.textContent).toBe("Link Button");
    });

    And('the link should have href "https://example.com/test"', () => {
      expect(link.getAttribute("href")).toBe("https://example.com/test");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Has no accessibility violations
  Scenario("Has no accessibility violations", ({ When, Then }: StepView) => {
    let container: HTMLElement;

    When('the Button is rendered with label "Accessible Button"', () => {
      cleanup();
      ({ container } = render(<Button>{ACCESSIBLE_BUTTON_LABEL}</Button>));
    });

    Then("the button should have no accessibility violations", async () => {
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
