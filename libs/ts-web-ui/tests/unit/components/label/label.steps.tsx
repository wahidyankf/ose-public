import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { expect } from "vitest";

import { Label } from "#ui/components/label";

const FIXTURE_EMAIL_TEXT = "Email";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/label/label.feature"),
);

function renderLabelWithInput(): ReturnType<typeof render> {
  return render(
    <div>
      <Label htmlFor="email-input">{FIXTURE_EMAIL_TEXT}</Label>
      <input id="email-input" type="email" />
    </div>,
  );
}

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
  // @scenario specs/libs/ts-web-ui/behaviours/label/label.feature: A label shows its text
  Scenario("A label shows its text", ({ When, Then }: StepView) => {
    let label: HTMLElement;

    When('the Label is rendered with text "Email"', () => {
      cleanup();
      render(<Label>{FIXTURE_EMAIL_TEXT}</Label>);
      label = screen.getByText("Email");
    });

    Then('the label element with text "Email" should be present', () => {
      expect(label.textContent).toBe("Email");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/label/label.feature: A label names its form control and focuses it when clicked
  Scenario("A label names its form control and focuses it when clicked", ({ When, Then, And }: StepView) => {
    When('the Label is rendered with text "Email" associated to input "email-input"', () => {
      cleanup();
      renderLabelWithInput();
      expect(screen.getByLabelText("Email").getAttribute("id")).toBe("email-input");
    });

    // The DOM is cleaned between steps, so the click is performed in the step that asserts it.
    Then("clicking the label focuses its input and names it", async () => {
      cleanup();
      renderLabelWithInput();
      const user = userEvent.setup();
      await user.click(screen.getByText("Email"));
      expect(document.activeElement).toBe(screen.getByLabelText("Email"));
    });

    And("the label and input association should have no accessibility violations", async () => {
      cleanup();
      const rendered = renderLabelWithInput().container;
      const results = await axe(rendered);
      expect(results).toHaveNoViolations();
    });
  });
});
