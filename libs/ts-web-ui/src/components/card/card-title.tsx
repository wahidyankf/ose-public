import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

export function CardTitle({ className, children, ...props }: ComponentProps<"h3">): JSX.Element {
  return (
    <h3 data-slot="card-title" className={cn("leading-none font-semibold tracking-tight", className)} {...props}>
      {children}
    </h3>
  );
}
