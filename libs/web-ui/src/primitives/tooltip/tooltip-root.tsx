"use client";
import type { ComponentProps, JSX } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

export function Tooltip({ ...props }: ComponentProps<typeof TooltipPrimitive.Root>): JSX.Element {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}
