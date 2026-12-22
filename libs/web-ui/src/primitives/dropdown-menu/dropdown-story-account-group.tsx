import type { JSX } from "react/jsx-runtime";
import { DropdownMenuGroup } from "./dropdown-menu";
import {
  DropdownStoryBillingItem,
  DropdownStoryKeyboardShortcutsItem,
  DropdownStoryProfileItem,
  DropdownStorySettingsItem,
} from "./dropdown-story-parts";

export function DropdownStoryAccountGroup(): JSX.Element {
  return (
    <DropdownMenuGroup>
      <DropdownStoryProfileItem />
      <DropdownStoryBillingItem />
      <DropdownStorySettingsItem />
      <DropdownStoryKeyboardShortcutsItem />
    </DropdownMenuGroup>
  );
}
