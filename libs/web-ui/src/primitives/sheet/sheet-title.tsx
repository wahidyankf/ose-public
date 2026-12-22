"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { cn } from "#ui/utils/cn";

export function SheetTitle({ className, ...props }: ComponentProps<typeof SheetPrimitive.Title>): JSX.Element {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("font-semibold text-foreground", className)}
      {...props}
    />
  );
}
