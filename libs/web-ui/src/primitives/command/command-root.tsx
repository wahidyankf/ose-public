"use client";
import type { ComponentProps, JSX } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { cn } from "#ui/utils/cn";

export function Command({ className, ...props }: ComponentProps<typeof CommandPrimitive>): JSX.Element {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn(
        "flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground",
        className,
      )}
      {...props}
    />
  );
}
