import type { JSX } from "react";
import { Settings } from "lucide-react";
import { DropdownMenuItem, DropdownMenuShortcut } from "./dropdown-menu";

const SETTINGS_LABEL = "Settings";
const SETTINGS_SHORTCUT_KEY = "S";

export function DropdownStorySettingsItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <Settings />
      <span>{SETTINGS_LABEL}</span>
      <DropdownMenuShortcut>{SETTINGS_SHORTCUT_KEY}</DropdownMenuShortcut>
    </DropdownMenuItem>
  );
}
