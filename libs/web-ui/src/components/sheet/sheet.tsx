"use client";

import type { JSX, ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { SheetPanel } from "./sheet-panel";

export interface SheetProps {
  readonly title: string;
  readonly onClose: () => void;
  readonly children?: ReactNode;
}

export function Sheet({ title, onClose, children }: SheetProps): JSX.Element {
  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="data-[state=open]:animate-in data-[state=open]:fade-in data-[state=closed]:animate-out data-[state=closed]:fade-out fixed inset-0 bg-[oklch(14%_0.01_60/0.45)]"
          onClick={onClose}
        />
        <SheetPanel title={title} onClose={onClose}>
          {children}
        </SheetPanel>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
