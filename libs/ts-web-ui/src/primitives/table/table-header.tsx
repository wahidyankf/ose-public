import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

export function TableHeader({ className, ...props }: ComponentProps<"thead">): JSX.Element {
  return <thead data-slot="table-header" className={cn("[&_tr]:border-b", className)} {...props} />;
}
