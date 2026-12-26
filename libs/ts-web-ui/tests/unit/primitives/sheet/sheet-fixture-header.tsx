import type { JSX } from "react";
import { SheetDescription, SheetHeader, SheetTitle } from "#ui/primitives/sheet";

export function SheetFixtureHeader({
  title,
  description,
}: Readonly<{ title: string; description?: string }>): JSX.Element {
  return (
    <SheetHeader>
      <SheetTitle>{title}</SheetTitle>
      {description === undefined ? null : <SheetDescription>{description}</SheetDescription>}
    </SheetHeader>
  );
}
