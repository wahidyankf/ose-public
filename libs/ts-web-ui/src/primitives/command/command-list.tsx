"use client";
import type { ComponentProps, JSX } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { cn } from "#ui/utils/cn";

export function CommandList({ className, ...props }: ComponentProps<typeof CommandPrimitive.List>): JSX.Element {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn("max-h-[300px] scroll-py-1 overflow-x-hidden overflow-y-auto", className)}
      {...props}
    />
  );
}
