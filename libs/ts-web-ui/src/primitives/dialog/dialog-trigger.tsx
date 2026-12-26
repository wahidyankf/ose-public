"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";

export function DialogTrigger({ ...props }: ComponentProps<typeof DialogPrimitive.Trigger>): JSX.Element {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}
