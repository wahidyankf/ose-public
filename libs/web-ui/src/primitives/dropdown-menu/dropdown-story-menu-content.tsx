import type { JSX } from "react";
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "./dropdown-menu";

const EDIT_LABEL = "Edit";
const DUPLICATE_LABEL = "Duplicate";
const DELETE_LABEL = "Delete";

export function DropdownStoryMenuContent(): JSX.Element {
  return (
    <DropdownMenuContent>
      <DropdownMenuItem>{EDIT_LABEL}</DropdownMenuItem>
      <DropdownMenuItem>{DUPLICATE_LABEL}</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive">{DELETE_LABEL}</DropdownMenuItem>
    </DropdownMenuContent>
  );
}
