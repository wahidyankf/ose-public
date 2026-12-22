import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

function Card({ className, ...props }: ComponentProps<"div">): JSX.Element {
  return (
    <div
      data-slot="card"
      className={cn("flex flex-col gap-6 rounded-xl border bg-card py-6 text-card-foreground shadow-sm", className)}
      {...props}
    />
  );
}

export { Card };

export { CardHeader } from "./card-header";
export { CardFooter } from "./card-footer";
export { CardTitle } from "./card-title";
export { CardAction } from "./card-action";
export { CardDescription } from "./card-description";
export { CardContent } from "./card-content";
