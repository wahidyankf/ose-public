import type { JSX } from "react";
import { CircleIcon } from "lucide-react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

export function DropdownMenuRadioMark(): JSX.Element {
  return (
    <DropdownMenuPrimitive.ItemIndicator>
      <CircleIcon className="size-2 fill-current" />
    </DropdownMenuPrimitive.ItemIndicator>
  );
}
