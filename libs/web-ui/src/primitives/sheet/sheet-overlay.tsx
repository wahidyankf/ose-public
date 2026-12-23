"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { cn } from "#ui/utils/cn";

export function SheetOverlay({ className, ...props }: ComponentProps<typeof SheetPrimitive.Overlay>): JSX.Element {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className,
      )}
      {...props}
    />
  );
}
