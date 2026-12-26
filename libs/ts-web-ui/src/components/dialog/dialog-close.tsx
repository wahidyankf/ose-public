"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";

export function DialogClose({ ...props }: ComponentProps<typeof DialogPrimitive.Close>): JSX.Element {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}
