import type { JSX } from "react/jsx-runtime";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { screen, fireEvent } from "@testing-library/react";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";
import { expect } from "vitest";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "#ui/primitives/dropdown-menu";
import { ViewOptions } from "./view-options";

const ACCOUNT_MENU_LABEL = "Account";
const PROFILE_ITEM_LABEL = "Profile";
const BILLING_ITEM_LABEL = "Billing";
const LOGOUT_ITEM_LABEL = "Log out";

/**
 * Radix opens a menu on a primary pointer-down on its trigger.
 * @param {HTMLElement} trigger - The rendered menu trigger receiving the primary mouse pointer event.
 */
function openMenu(trigger: HTMLElement): void {
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: "mouse" });
}

function AccountMenu(): JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>{ACCOUNT_MENU_LABEL}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{PROFILE_ITEM_LABEL}</DropdownMenuItem>
        <DropdownMenuItem>{BILLING_ITEM_LABEL}</DropdownMenuItem>
        <DropdownMenuItem>{LOGOUT_ITEM_LABEL}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/dropdown-menu/dropdown-menu.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/dropdown-menu/dropdown-menu.feature: A dropdown menu opens from its trigger and moves by keyboard
  Scenario("A dropdown menu opens from its trigger and moves by keyboard", ({ Given, When, Then }: StepView) => {
    Given('a dropdown menu with the items "Profile", "Billing", and "Log out"', () => {
      mountAcrossSteps(<AccountMenu />);
    });

    When("the user clicks the menu trigger", () => {
      openMenu(screen.getByText("Account"));
    });

    Then('the menu lists the items "Profile", "Billing", and "Log out"', () => {
      expect(screen.getByRole("menuitem", { name: "Profile" })).toBeTruthy();
      expect(screen.getByRole("menuitem", { name: "Billing" })).toBeTruthy();
      expect(screen.getByRole("menuitem", { name: "Log out" })).toBeTruthy();
    });

    When("the user presses ArrowDown in the menu", () => {
      fireEvent.keyDown(screen.getByRole("menu"), { key: "ArrowDown" });
    });

    Then('the item "Profile" has keyboard focus', () => {
      expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Profile" }));
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/dropdown-menu/dropdown-menu.feature: Checkbox and radio items show and change their selection
  Scenario("Checkbox and radio items show and change their selection", ({ Given, When, Then }: StepView) => {
    Given('a dropdown menu with the checkbox item "Show hidden" and the radio items "Small" and "Large"', () => {
      mountAcrossSteps(<ViewOptions />);
      openMenu(screen.getByText("View"));
      expect(screen.getByRole("menuitemcheckbox", { name: "Show hidden" }).getAttribute("aria-checked")).toBe("false");
    });

    When('the user clicks the checkbox item "Show hidden"', () => {
      fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Show hidden" }));
    });

    Then('the checkbox item "Show hidden" is checked', () => {
      // Selecting an item closes the menu, so reopen it to read the new state.
      openMenu(screen.getByText("View"));
      expect(screen.getByRole("menuitemcheckbox", { name: "Show hidden" }).getAttribute("aria-checked")).toBe("true");
    });

    When('the user selects the radio item "Large"', () => {
      fireEvent.click(screen.getByRole("menuitemradio", { name: "Large" }));
    });

    Then('the radio item "Large" is checked and the radio item "Small" is not checked', () => {
      openMenu(screen.getByText("View"));
      expect(screen.getByRole("menuitemradio", { name: "Large" }).getAttribute("aria-checked")).toBe("true");
      expect(screen.getByRole("menuitemradio", { name: "Small" }).getAttribute("aria-checked")).toBe("false");
    });
  });
});
