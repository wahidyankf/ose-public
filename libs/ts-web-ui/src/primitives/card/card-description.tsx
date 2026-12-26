import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

export function CardDescription({ className, ...props }: ComponentProps<"div">): JSX.Element {
  return <div data-slot="card-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}
