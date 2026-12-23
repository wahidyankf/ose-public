"use client";
import type { ComponentProps, JSX } from "react";
import { Command as CommandPrimitive } from "cmdk";

export function CommandEmpty({ ...props }: ComponentProps<typeof CommandPrimitive.Empty>): JSX.Element {
  return <CommandPrimitive.Empty data-slot="command-empty" className="py-6 text-center text-sm" {...props} />;
}
