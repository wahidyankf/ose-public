import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
} from "#ui/primitives/dropdown-menu";
import { DropdownMenuFixtureGroup } from "./dropdown-menu-fixture-group";
import { DropdownMenuFixtureRadio } from "./dropdown-menu-fixture-radio";
import { DropdownMenuFixtureSubmenu } from "./dropdown-menu-fixture-submenu";

const FIRST_ITEM_LABEL = "Item 1";
const ACTIONS_MENU_LABEL = "Actions";
const ITEM_SHORTCUT = "Ctrl+I";
const CHECKBOX_ITEM_LABEL = "Checkbox item";
const RADIO_ITEM_LABEL = "Radio item";
const SUBMENU_LABEL = "More";
const SUBMENU_ITEM_LABEL = "Sub item";

const FIXTURE_OPEN_MENU_TEXT = "Open Menu";

describe("DropdownMenu primitive", () => {
  it("mounts trigger in the DOM", () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>{FIXTURE_OPEN_MENU_TEXT}</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>{FIRST_ITEM_LABEL}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(screen.getByText("Open Menu")).toBeTruthy();
  });

  it("renders every content subcomponent with its data-slot when open", () => {
    // DropdownMenuContent (and DropdownMenuSubContent) portal into `document.body`, outside the
    // `container` RTL scopes render output to — query the document instead.
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>{FIXTURE_OPEN_MENU_TEXT}</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>{ACTIONS_MENU_LABEL}</DropdownMenuLabel>
          <DropdownMenuFixtureGroup label={FIRST_ITEM_LABEL} shortcut={ITEM_SHORTCUT} />
          <DropdownMenuCheckboxItem checked>{CHECKBOX_ITEM_LABEL}</DropdownMenuCheckboxItem>
          <DropdownMenuFixtureRadio label={RADIO_ITEM_LABEL} />
          <DropdownMenuSeparator />
          <DropdownMenuFixtureSubmenu trigger={SUBMENU_LABEL} item={SUBMENU_ITEM_LABEL} />
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    expect(screen.getByText("Actions").dataset.slot ?? null).toBe("dropdown-menu-label");
    expect(document.body.querySelector("[data-slot='dropdown-menu-group']")).toBeTruthy();
    expect(screen.getByText("Ctrl+I").dataset.slot ?? null).toBe("dropdown-menu-shortcut");
    expect(document.body.querySelector("[data-slot='dropdown-menu-checkbox-item']")).toBeTruthy();
    expect(document.body.querySelector("[data-slot='dropdown-menu-radio-group']")).toBeTruthy();
    expect(document.body.querySelector("[data-slot='dropdown-menu-separator']")).toBeTruthy();
    expect(screen.getByText("More").dataset.slot ?? null).toBe("dropdown-menu-sub-trigger");
    expect(screen.getByText("Sub item").closest("[data-slot='dropdown-menu-sub-content']")).toBeTruthy();
  });
});
