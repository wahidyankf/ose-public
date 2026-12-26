import type { JSX } from "react";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "#ui/primitives/dropdown-menu";
import { LARGE_SIZE_LABEL } from "./large-size-label";
import { SMALL_SIZE_LABEL } from "./small-size-label";

export function ViewSizeGroup({
  size,
  onSizeChange,
}: Readonly<{ size: string; onSizeChange: (value: string) => void }>): JSX.Element {
  return (
    <DropdownMenuRadioGroup value={size} onValueChange={onSizeChange}>
      <DropdownMenuRadioItem value="small">{SMALL_SIZE_LABEL}</DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="large">{LARGE_SIZE_LABEL}</DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
  );
}
