import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { vi, expect } from "vitest";

import { Sheet } from "#ui/components/sheet";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/sheet/sheet.feature"),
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
  // @scenario specs/libs/ts-web-ui/behaviours/sheet/sheet.feature: Title renders
  Scenario("Title renders", ({ When, Then }: StepView) => {
    let title: HTMLElement;

    When('I render a Sheet with title "Settings"', () => {
      cleanup();
      render(<Sheet title="Settings" onClose={vi.fn<NonNullable<Parameters<typeof Sheet>[0]["onClose"]>>()} />);
      title = screen.getByText("Settings");
    });

    Then('the heading "Settings" should be visible', () => {
      expect(title.textContent).toBe("Settings");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/sheet/sheet.feature: Close button closes sheet
  Scenario("Close button closes sheet", ({ Given, When, Then }: StepView) => {
    const onCloseMock = vi.fn<NonNullable<Parameters<typeof Sheet>[0]["onClose"]>>();

    Given('I render a Sheet with title "Settings" and an onClose handler', () => {
      cleanup();
      render(<Sheet title="Settings" onClose={onCloseMock} />);
      expect(screen.getByRole("button", { name: /close/iu })).toBeDefined();
    });

    When("the user clicks the close button", () => {
      cleanup();
      render(<Sheet title="Settings" onClose={onCloseMock} />);
      fireEvent.click(screen.getByRole("button", { name: /close/iu }));
    });

    Then("onClose should be called", () => {
      expect(onCloseMock).toHaveBeenCalled();
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/sheet/sheet.feature: Has accessible title
  Scenario("Has accessible title", ({ When, Then }: StepView) => {
    let dialog: HTMLElement;

    When('I render a Sheet with title "My Sheet"', () => {
      cleanup();
      render(<Sheet title="My Sheet" onClose={vi.fn<NonNullable<Parameters<typeof Sheet>[0]["onClose"]>>()} />);
      dialog = screen.getByRole("dialog", { name: "My Sheet" });
    });

    Then('the dialog should have accessible label "My Sheet"', () => {
      expect(dialog.getAttribute("aria-labelledby")).not.toBeNull();
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/sheet/sheet.feature: Pressing Escape or clicking the overlay closes the sheet
  ScenarioOutline(
    "Pressing Escape or clicking the overlay closes the sheet",
    ({ Given, When, Then }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      const action = examples.action ?? "";
      const onCloseMock = vi.fn<NonNullable<Parameters<typeof Sheet>[0]["onClose"]>>();

      Given('I render a Sheet with title "Settings" and an onClose handler', () => {
        cleanup();
        onCloseMock.mockClear();
      });

      // The DOM is cleaned between steps, so the open sheet and the action are produced in this step.
      When("the user <action>", () => {
        cleanup();
        render(<Sheet title="Settings" onClose={onCloseMock} />);
        expect(screen.getByRole("dialog", { name: "Settings" })).toBeDefined();
        if (action === "presses Escape") {
          fireEvent.keyDown(document, { key: "Escape" });
        } else {
          const overlay = document.querySelector(".fixed.inset-0");
          expect(overlay).not.toBeNull();
          if (overlay !== null) {
            fireEvent.click(overlay);
          }
        }
      });

      Then("onClose should be called", () => {
        expect(onCloseMock).toHaveBeenCalled();
      });
    },
  );
});
