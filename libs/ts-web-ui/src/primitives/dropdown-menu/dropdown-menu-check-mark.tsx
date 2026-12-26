import type { JSX } from "react";
import { CheckIcon } from "lucide-react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

export function DropdownMenuCheckMark(): JSX.Element {
  return (
    <DropdownMenuPrimitive.ItemIndicator>
      <CheckIcon className="size-4" />
    </DropdownMenuPrimitive.ItemIndicator>
  );
}
