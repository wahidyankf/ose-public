import type { JSX } from "react/jsx-runtime";
import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect } from "vitest";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "#ui/components/dialog";

const FIXTURE_OPEN_TEXT = "Open";
const FIXTURE_TEST_DIALOG_TEXT = "Test Dialog";
const FIXTURE_DIALOG_DESCRIPTION_TEXT_TEXT = "Dialog description text";

function dialogHeaderFixture(): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{FIXTURE_TEST_DIALOG_TEXT}</DialogTitle>
      <DialogDescription>{FIXTURE_DIALOG_DESCRIPTION_TEXT_TEXT}</DialogDescription>
    </DialogHeader>
  );
}

function triggeredDialogFixture(): JSX.Element {
  const header = dialogHeaderFixture();
  const content = <DialogContent>{header}</DialogContent>;
  return (
    <Dialog>
      <DialogTrigger>{FIXTURE_OPEN_TEXT}</DialogTrigger>
      {content}
    </Dialog>
  );
}

function dialogWithoutCloseFixture(): JSX.Element {
  const header = dialogHeaderFixture();
  const content = <DialogContent showCloseButton={false}>{header}</DialogContent>;
  return <Dialog open>{content}</Dialog>;
}

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/dialog/dialog.feature"),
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
  // @scenario specs/libs/ts-web-ui/behaviours/dialog/dialog.feature: Activating the trigger opens a dialog showing its title
  Scenario("Activating the trigger opens a dialog showing its title", ({ When, And, Then }: StepView) => {
    let openedTitle: string | null = null;

    When('the Dialog is rendered with a trigger labeled "Open" and a title "Test Dialog"', () => {
      cleanup();
      render(triggeredDialogFixture());
    });

    // Each step renders its own tree: the DOM is cleaned between steps, so the activation and its
    // result are captured here in the same step that performs them.
    And('the user activates the trigger labeled "Open"', () => {
      cleanup();
      render(triggeredDialogFixture());
      fireEvent.click(screen.getByRole("button", { name: "Open" }));
      openedTitle =
        screen.getByRole("dialog", { name: "Test Dialog" }).getAttribute("role") === "dialog" ? "Test Dialog" : null;
    });

    Then('the dialog titled "Test Dialog" should be visible', () => {
      expect(openedTitle).toBe("Test Dialog");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/dialog/dialog.feature: Has no accessibility violations
  Scenario("Has no accessibility violations", ({ When, Then }: StepView) => {
    let container: HTMLElement;

    When('the Dialog is rendered open with title "Test Dialog"', () => {
      cleanup();
      ({ container } = render(dialogWithoutCloseFixture()));
    });

    Then("the dialog should have no accessibility violations", async () => {
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/dialog/dialog.feature: A dialog closes with its close button and with Escape
  ScenarioOutline(
    "A dialog closes with its close button and with Escape",
    ({ Given, When, Then }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      const action = examples.action ?? "";

      let stillOpen = true;

      Given('the Dialog is open with title "Test Dialog"', () => {
        cleanup();
      });

      // The DOM is cleaned between steps, so the open dialog, the action, and the result are all
      // produced inside this one step.
      When("the user <action>", () => {
        cleanup();
        render(triggeredDialogFixture());
        fireEvent.click(screen.getByRole("button", { name: "Open" }));
        expect(screen.getByRole("dialog", { name: "Test Dialog" })).toBeDefined();
        if (action === "clicks the close button") {
          fireEvent.click(screen.getByRole("button", { name: "Close" }));
        } else {
          fireEvent.keyDown(document, { key: "Escape" });
        }
        stillOpen = screen.queryByRole("dialog") !== null;
      });

      Then("the dialog should be closed", () => {
        expect(stillOpen).toBe(false);
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/dialog/dialog.feature: DialogContent omits the close button when showCloseButton is false
  Scenario("DialogContent omits the close button when showCloseButton is false", ({ When, Then }: StepView) => {
    let closeButtonFound = true;

    When("the Dialog content is rendered with showCloseButton false", () => {
      cleanup();
      render(dialogWithoutCloseFixture());
      closeButtonFound = screen.queryByRole("button", { name: "Close" }) !== null;
    });

    Then("the dialog should have no close button", () => {
      expect(closeButtonFound).toBe(false);
    });
  });
});
