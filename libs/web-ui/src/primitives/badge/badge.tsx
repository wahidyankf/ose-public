import type { ComponentProps, JSX } from "react";
import type { VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "#ui/utils/cn";
import { badgeVariants } from "./badge-variants";

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }): JSX.Element {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp data-slot="badge" data-variant={variant} className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge };
