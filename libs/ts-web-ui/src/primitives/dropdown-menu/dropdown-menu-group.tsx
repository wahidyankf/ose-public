"use client";
import type { ComponentProps, JSX } from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

export function DropdownMenuGroup({ ...props }: ComponentProps<typeof DropdownMenuPrimitive.Group>): JSX.Element {
  return <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}
