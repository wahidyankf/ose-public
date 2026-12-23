"use client";
import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

export function DialogHeader({ className, ...props }: ComponentProps<"div">): JSX.Element {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  );
}
