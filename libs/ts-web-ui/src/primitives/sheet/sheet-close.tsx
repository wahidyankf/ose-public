"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as SheetPrimitive } from "radix-ui";

export function SheetClose({ ...props }: ComponentProps<typeof SheetPrimitive.Close>): JSX.Element {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}
