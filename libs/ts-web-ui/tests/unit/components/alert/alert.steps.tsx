import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect } from "vitest";

import { Alert, AlertTitle, AlertDescription } from "#ui/components/alert";
import { ALERT_VARIANTS, requireFixtureChoice } from "#ui/utils/fixture-choice";

const ERROR_TITLE = "Error";
const ALERT_TRAILING_CONTENT = " content";

const FIXTURE_WARNING_TEXT = "Warning";
const FIXTURE_SOMETHING_HAPPENED_TEXT = "Something happened";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/alert/alert.feature"),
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
  // @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: Renders default alert with title and description
  Scenario("Renders default alert with title and description", ({ When, Then, And }: StepView) => {
    let alert: HTMLElement;

    When('the Alert is rendered with title "Warning" and description "Something happened"', () => {
      cleanup();
      render(
        <Alert>
          <AlertTitle>{FIXTURE_WARNING_TEXT}</AlertTitle>
          <AlertDescription>{FIXTURE_SOMETHING_HAPPENED_TEXT}</AlertDescription>
        </Alert>,
      );
      alert = screen.getByRole("alert");
    });

    Then('an element with role "alert" should be present', () => {
      expect(alert).toBeDefined();
    });

    And('the alert title "Warning" should be present', () => {
      expect(alert.textContent).toContain("Warning");
    });

    And('the alert description "Something happened" should be present', () => {
      expect(alert.textContent).toContain("Something happened");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: A destructive alert shows its content in the destructive colour
  Scenario("A destructive alert shows its content in the destructive colour", ({ When, Then }: StepView) => {
    let alert: HTMLElement;

    When('the Alert is rendered with variant "destructive" and content "Error"', () => {
      cleanup();
      render(<Alert variant="destructive">{ERROR_TITLE}</Alert>);
      alert = screen.getByRole("alert");
    });

    // Unit proof: jsdom loads no Tailwind stylesheet, so the unit level checks the destructive token
    // class the component applies. The computed colour is proven end to end in a real browser.
    Then("the alert text should be drawn in the destructive colour", () => {
      expect(alert.className).toContain("text-destructive");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: Has no accessibility violations
  Scenario("Has no accessibility violations", ({ When, Then }: StepView) => {
    let container: HTMLElement;

    When('the Alert is rendered with title "Warning" and description "Something happened"', () => {
      cleanup();
      ({ container } = render(
        <Alert>
          <AlertTitle>{FIXTURE_WARNING_TEXT}</AlertTitle>
          <AlertDescription>{FIXTURE_SOMETHING_HAPPENED_TEXT}</AlertDescription>
        </Alert>,
      ));
    });

    Then("the alert should have no accessibility violations", async () => {
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: Each alert variant is marked with its name
  ScenarioOutline(
    "Each alert variant is marked with its name",
    ({ When, Then }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      let alert: HTMLElement;
      const variant = requireFixtureChoice(ALERT_VARIANTS, examples.variant, "alert variant");

      When('I render an Alert with variant "<variant>"', () => {
        cleanup();
        render(
          <Alert variant={variant}>
            {variant}
            {ALERT_TRAILING_CONTENT}
          </Alert>,
        );
        alert = screen.getByRole("alert");
      });

      Then('the alert should have data-variant "<variant>"', () => {
        expect(alert.dataset.variant ?? null).toBe(variant);
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: AlertTitle and AlertDescription are announced with the alert
  Scenario("AlertTitle and AlertDescription are announced with the alert", ({ When, Then }: StepView) => {
    let alert: HTMLElement;

    When('the Alert is rendered with title "Warning" and description "Something happened"', () => {
      cleanup();
      render(
        <Alert>
          <AlertTitle>{FIXTURE_WARNING_TEXT}</AlertTitle>
          <AlertDescription>{FIXTURE_SOMETHING_HAPPENED_TEXT}</AlertDescription>
        </Alert>,
      );
      alert = screen.getByRole("alert");
    });

    Then("the alert should announce its title and description", () => {
      expect(alert.getAttribute("role")).toBe("alert");
      expect(alert.textContent).toContain("Warning");
      expect(alert.textContent).toContain("Something happened");
    });
  });
});
