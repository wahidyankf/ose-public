"use client";
import type { ComponentProps, JSX } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { cn } from "#ui/utils/cn";

export function CommandSeparator({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive.Separator>): JSX.Element {
  return (
    <CommandPrimitive.Separator
      data-slot="command-separator"
      className={cn("-mx-1 h-px bg-border", className)}
      {...props}
    />
  );
}
