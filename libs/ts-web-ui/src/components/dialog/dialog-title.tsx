"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "#ui/utils/cn";

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>): JSX.Element {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  );
}
