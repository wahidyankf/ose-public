import type { ComponentProps, JSX } from "react";
import { cn } from "#ui/utils/cn";

/**
 * Container with a rounded border and subtle shadow. Compose with CardHeader, CardContent, and CardFooter.
 * @param {ComponentProps<"div">} props - Div attributes and content forwarded to the card container.
 * @param {(ComponentProps<"div">)["className"]} props.className - Classes merged with the default card surface.
 * @returns {JSX.Element} A div with the card slot and surface styles.
 * @example
 * <Card><CardHeader><CardTitle>Title</CardTitle></CardHeader><CardContent>Body</CardContent></Card>
 */
function Card({ className, ...props }: ComponentProps<"div">): JSX.Element {
  return (
    <div
      data-slot="card"
      className={cn("rounded-xl border bg-card text-card-foreground shadow-sm", className)}
      {...props}
    />
  );
}

export { Card };

export { CardHeader } from "./card-header";
export { CardFooter } from "./card-footer";
export { CardTitle } from "./card-title";
export { CardDescription } from "./card-description";
export { CardContent } from "./card-content";
