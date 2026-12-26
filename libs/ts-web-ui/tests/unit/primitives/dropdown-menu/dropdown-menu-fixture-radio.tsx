import type { JSX } from "react";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "#ui/primitives/dropdown-menu";

export function DropdownMenuFixtureRadio({ label }: Readonly<{ label: string }>): JSX.Element {
  return (
    <DropdownMenuRadioGroup value="a">
      <DropdownMenuRadioItem value="a">{label}</DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
  );
}
