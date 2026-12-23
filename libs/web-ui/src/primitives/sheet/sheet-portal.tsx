"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as SheetPrimitive } from "radix-ui";

export function SheetPortal({ ...props }: ComponentProps<typeof SheetPrimitive.Portal>): JSX.Element {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}
