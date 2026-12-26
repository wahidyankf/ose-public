"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as SheetPrimitive } from "radix-ui";

export function SheetTrigger({ ...props }: ComponentProps<typeof SheetPrimitive.Trigger>): JSX.Element {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}
