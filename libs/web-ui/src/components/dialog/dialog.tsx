"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";

/**
 * Root dialog component that manages open/closed state. Compose with DialogTrigger and DialogContent.
 * @returns {JSX.Element} The Radix root element that supplies dialog state to its descendants.
 * @example
 * <Dialog><DialogTrigger asChild><Button>Open</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Title</DialogTitle></DialogHeader></DialogContent></Dialog>
 */
function Dialog({ ...props }: ComponentProps<typeof DialogPrimitive.Root>): JSX.Element {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

export { Dialog };

export { DialogClose } from "./dialog-close";
export { DialogContent } from "./dialog-content";
export { DialogDescription } from "./dialog-description";
export { DialogFooter } from "./dialog-footer";
export { DialogHeader } from "./dialog-header";
export { DialogOverlay } from "./dialog-overlay";
export { DialogPortal } from "./dialog-portal";
export { DialogTitle } from "./dialog-title";
export { DialogTrigger } from "./dialog-trigger";
