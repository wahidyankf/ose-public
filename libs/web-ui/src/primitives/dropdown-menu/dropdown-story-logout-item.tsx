import type { JSX } from "react";
import { LogOut } from "lucide-react";
import { DropdownMenuItem, DropdownMenuShortcut } from "./dropdown-menu";

const LOG_OUT_LABEL = "Log out";
const LOGOUT_SHORTCUT_KEY = "Q";

export function DropdownStoryLogoutItem(): JSX.Element {
  return (
    <DropdownMenuItem variant="destructive">
      <LogOut />
      <span>{LOG_OUT_LABEL}</span>
      <DropdownMenuShortcut>{LOGOUT_SHORTCUT_KEY}</DropdownMenuShortcut>
    </DropdownMenuItem>
  );
}
