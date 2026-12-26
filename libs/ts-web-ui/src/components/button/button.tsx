import type { ComponentProps, JSX } from "react";
import type { VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "#ui/utils/cn";
import { buttonVariants } from "./button-variants";

/** CVA variant config for Button. Provides `variant` (default, destructive, outline, secondary, ghost, link)
 * and `size` (default, xs, sm, lg, icon, icon-xs, icon-sm, icon-lg) axes.
 */

/**
 * Primary action button with multiple variants and sizes. Supports `asChild` to render as a custom element via Radix Slot.
 * @param {ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; }} props - Variant options and attributes forwarded to the rendered element.
 * @param {(ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; })["className"]} props.className - Classes merged with the selected button styles.
 * @param {(ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; })["variant"]} props.variant - Visual treatment, defaulting to the primary style.
 * @param {(ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; })["size"]} props.size - Control size, defaulting to the standard size.
 * @param {(ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; })["asChild"]} props.asChild - Whether to compose through a Radix Slot instead of a button element.
 * @returns {JSX.Element} A button or Slot with the selected variant and size.
 * @example
 * <Button variant="destructive" size="sm">Delete</Button>
 */
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }): JSX.Element {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button };
