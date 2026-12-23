"use client";
import type { ComponentProps, JSX } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

export function TooltipTrigger({ ...props }: ComponentProps<typeof TooltipPrimitive.Trigger>): JSX.Element {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}
