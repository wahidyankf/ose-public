"use client";

import type { ComponentProps, JSX } from "react";
import { Label as LabelPrimitive } from "radix-ui";

import { cn } from "#ui/utils/cn";

/**
 * Accessible form label built on Radix Label. Automatically dims when its paired input is disabled.
 * @param {ComponentProps<typeof LabelPrimitive.Root>} props - Attributes and content forwarded to the Radix label.
 * @param {(ComponentProps<typeof LabelPrimitive.Root>)["className"]} props.className - Classes merged with the disabled-state and typography styles.
 * @returns {JSX.Element} The Radix label element that can associate with a form control.
 * @example
 * <Label htmlFor="email">Email address</Label>
 */
function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>): JSX.Element {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
