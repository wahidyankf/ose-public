import type { JSX } from "react";
import { User } from "lucide-react";
import { DropdownMenuItem, DropdownMenuShortcut } from "./dropdown-menu";

const PROFILE_LABEL = "Profile";
const PROFILE_SHORTCUT_KEY = "P";

export function DropdownStoryProfileItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <User />
      <span>{PROFILE_LABEL}</span>
      <DropdownMenuShortcut>{PROFILE_SHORTCUT_KEY}</DropdownMenuShortcut>
    </DropdownMenuItem>
  );
}
