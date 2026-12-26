import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

export function CardHeader({ className, ...props }: ComponentProps<"div">): JSX.Element {
  return <div data-slot="card-header" className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />;
}
