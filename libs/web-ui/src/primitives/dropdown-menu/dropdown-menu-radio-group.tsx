"use client";
import type { ComponentProps, JSX } from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

export function DropdownMenuRadioGroup({
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>): JSX.Element {
  return <DropdownMenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;
}
