"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as SheetPrimitive } from "radix-ui";

function Sheet({ ...props }: ComponentProps<typeof SheetPrimitive.Root>): JSX.Element {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

export { Sheet };

export { SheetTrigger } from "./sheet-trigger";
export { SheetClose } from "./sheet-close";
export { SheetContent } from "./sheet-content";
export { SheetHeader } from "./sheet-header";
export { SheetFooter } from "./sheet-footer";
export { SheetTitle } from "./sheet-title";
export { SheetDescription } from "./sheet-description";
export { SheetPortal } from "./sheet-portal";
export { SheetOverlay } from "./sheet-overlay";
