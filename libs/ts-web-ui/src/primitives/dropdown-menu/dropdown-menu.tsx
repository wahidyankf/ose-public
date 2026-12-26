"use client";
import type { ComponentProps, JSX } from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

function DropdownMenu({ ...props }: ComponentProps<typeof DropdownMenuPrimitive.Root>): JSX.Element {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

export { DropdownMenu };

export { DropdownMenuPortal } from "./dropdown-menu-portal";
export { DropdownMenuTrigger } from "./dropdown-menu-trigger";
export { DropdownMenuContent } from "./dropdown-menu-content";
export { DropdownMenuGroup } from "./dropdown-menu-group";
export { DropdownMenuLabel } from "./dropdown-menu-label";
export { DropdownMenuItem } from "./dropdown-menu-item";
export { DropdownMenuCheckboxItem } from "./dropdown-menu-checkbox-item";
export { DropdownMenuRadioGroup } from "./dropdown-menu-radio-group";
export { DropdownMenuRadioItem } from "./dropdown-menu-radio-item";
export { DropdownMenuSeparator } from "./dropdown-menu-separator";
export { DropdownMenuShortcut } from "./dropdown-menu-shortcut";
export { DropdownMenuSub } from "./dropdown-menu-sub";
export { DropdownMenuSubTrigger } from "./dropdown-menu-sub-trigger";
export { DropdownMenuSubContent } from "./dropdown-menu-sub-content";
