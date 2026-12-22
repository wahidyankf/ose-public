import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

export function TableCaption({ className, ...props }: ComponentProps<"caption">): JSX.Element {
  return (
    <caption data-slot="table-caption" className={cn("mt-4 text-sm text-muted-foreground", className)} {...props} />
  );
}
