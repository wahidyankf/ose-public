import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect } from "vitest";

import { Textarea } from "#ui/components/textarea";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/textarea/textarea.feature"),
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
  // @scenario specs/libs/ts-web-ui/behaviours/textarea/textarea.feature: Renders with placeholder
  Scenario("Renders with placeholder", ({ When, Then, And }: StepView) => {
    let textarea: HTMLTextAreaElement;

    When('I render a Textarea with placeholder "Write here…"', () => {
      cleanup();
      render(<Textarea placeholder="Write here…" aria-label="notes" />);
      textarea = screen.getByRole("textbox");
    });

    Then("I see the textarea element", () => {
      expect(textarea).toBeDefined();
    });

    And('the placeholder text is "Write here…"', () => {
      expect(textarea.getAttribute("placeholder")).toBe("Write here…");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/textarea/textarea.feature: Accepts input
  Scenario("Accepts input", ({ Given, When, Then }: StepView) => {
    let textarea: HTMLTextAreaElement;

    Given("I render a controlled Textarea", () => {
      cleanup();
      render(<Textarea aria-label="notes" defaultValue="" />);
      textarea = screen.getByRole("textbox");
    });

    When('I type "hello"', () => {
      fireEvent.change(textarea, { target: { value: "hello" } });
    });

    Then('the textarea value is "hello"', () => {
      expect(textarea.value).toBe("hello");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/textarea/textarea.feature: Disabled state
  Scenario("Disabled state", ({ When, Then }: StepView) => {
    let textarea: HTMLTextAreaElement;

    When("I render a Textarea with disabled prop", () => {
      cleanup();
      render(<Textarea aria-label="notes" disabled />);
      textarea = screen.getByRole("textbox");
    });

    Then("the textarea is not interactive", () => {
      expect(textarea.hasAttribute("disabled")).toBe(true);
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/textarea/textarea.feature: Focus ring visible on keyboard focus
  Scenario("Focus ring visible on keyboard focus", ({ Given, When, Then }: StepView) => {
    let textarea: HTMLTextAreaElement;
    let focusedThroughKeyboard = false;

    Given("I render a Textarea", () => {
      cleanup();
      render(<Textarea aria-label="notes" />);
      textarea = screen.getByRole("textbox");
    });

    When("I focus the textarea via keyboard", async () => {
      const user = userEvent.setup();
      cleanup();
      render(<Textarea aria-label="notes" />);
      textarea = screen.getByRole("textbox");
      await user.tab();
      focusedThroughKeyboard = document.activeElement === textarea;
    });

    Then("a focus ring is visible", () => {
      expect(focusedThroughKeyboard).toBe(true);
      expect(textarea.className).toContain("focus-visible:");
    });
  });
});
