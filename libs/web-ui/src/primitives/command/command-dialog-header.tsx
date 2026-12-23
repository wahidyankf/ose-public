import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "#ui/primitives/dialog";

export function CommandDialogHeader({
  title,
  description,
}: Readonly<{ title: string; description: string }>): JSX.Element {
  return (
    <DialogHeader className="sr-only">
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
    </DialogHeader>
  );
}
