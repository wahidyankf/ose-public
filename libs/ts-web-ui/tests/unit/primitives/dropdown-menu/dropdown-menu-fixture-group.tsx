import type { JSX } from "react";
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuShortcut } from "#ui/primitives/dropdown-menu";

export function DropdownMenuFixtureGroup({
  label,
  shortcut,
}: Readonly<{ label: string; shortcut: string }>): JSX.Element {
  return (
    <DropdownMenuGroup>
      <DropdownMenuItem>
        {label}
        <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>
      </DropdownMenuItem>
    </DropdownMenuGroup>
  );
}
