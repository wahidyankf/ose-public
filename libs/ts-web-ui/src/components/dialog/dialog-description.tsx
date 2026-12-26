"use client";
import type { ComponentProps, JSX } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "#ui/utils/cn";

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>): JSX.Element {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}
