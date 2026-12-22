import type { JSX } from "react";
import { XIcon } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { CLOSE_LABEL } from "./close-label";

export function SheetContentClose(): JSX.Element {
  return (
    <SheetPrimitive.Close className="absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-secondary">
      <XIcon className="size-4" />
      <span className="sr-only">{CLOSE_LABEL}</span>
    </SheetPrimitive.Close>
  );
}
