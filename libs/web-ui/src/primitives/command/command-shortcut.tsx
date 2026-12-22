"use client";
import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

export function CommandShortcut({ className, ...props }: ComponentProps<"span">): JSX.Element {
  return (
    <span
      data-slot="command-shortcut"
      className={cn("ml-auto text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  );
}
