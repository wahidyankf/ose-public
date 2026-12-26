import type { JSX } from "react";
import { Keyboard } from "lucide-react";
import { DropdownMenuItem } from "./dropdown-menu";

const KEYBOARD_SHORTCUTS_LABEL = "Keyboard shortcuts";

export function DropdownStoryKeyboardShortcutsItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <Keyboard />
      <span>{KEYBOARD_SHORTCUTS_LABEL}</span>
    </DropdownMenuItem>
  );
}
