"use client";
import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

export function DropdownMenuShortcut({ className, ...props }: ComponentProps<"span">): JSX.Element {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn("ml-auto text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  );
}
