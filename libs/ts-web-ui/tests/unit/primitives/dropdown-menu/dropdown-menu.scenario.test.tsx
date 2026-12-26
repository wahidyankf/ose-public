import type { JSX } from "react/jsx-runtime";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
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

describe("DropdownMenu scenarios", () => {
  // @scenario specs/libs/ts-web-ui/behaviours/dropdown-menu/dropdown-menu.feature: A dropdown menu opens from its trigger and moves by keyboard
  it("opens from its trigger and moves focus by keyboard", () => {
    render(<AccountMenu />);

    openMenu(screen.getByText("Account"));

    expect(screen.getByRole("menuitem", { name: "Profile" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Billing" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Log out" })).toBeTruthy();

    fireEvent.keyDown(screen.getByRole("menu"), { key: "ArrowDown" });

    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Profile" }));
  });

  // @scenario specs/libs/ts-web-ui/behaviours/dropdown-menu/dropdown-menu.feature: Checkbox and radio items show and change their selection
  it("shows and changes checkbox and radio selection", () => {
    render(<ViewOptions />);

    openMenu(screen.getByText("View"));
    expect(screen.getByRole("menuitemcheckbox", { name: "Show hidden" }).getAttribute("aria-checked")).toBe("false");
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Show hidden" }));

    // Selecting an item closes the menu, so reopen it to read the new state.
    openMenu(screen.getByText("View"));
    expect(screen.getByRole("menuitemcheckbox", { name: "Show hidden" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Large" }));

    openMenu(screen.getByText("View"));
    expect(screen.getByRole("menuitemradio", { name: "Large" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menuitemradio", { name: "Small" }).getAttribute("aria-checked")).toBe("false");
  });
});
