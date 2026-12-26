import { SMALL_LABEL, LARGE_LABEL } from "./harness-helpers";
import type { JSX } from "react";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "#ui/index";

export function DropdownOptionsSizeGroup({
  size,
  setSize,
}: Readonly<{ size: string; setSize: (value: string) => void }>): JSX.Element {
  return (
    <DropdownMenuRadioGroup value={size} onValueChange={setSize}>
      <DropdownMenuRadioItem value="small">{SMALL_LABEL}</DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="large">{LARGE_LABEL}</DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
  );
}
