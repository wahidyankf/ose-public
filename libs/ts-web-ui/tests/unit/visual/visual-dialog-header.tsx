import type { JSX } from "react";
import { DialogDescription, DialogHeader, DialogTitle } from "#ui/components/dialog";

export function VisualDialogHeader({
  title,
  description,
}: Readonly<{ title: string; description: string }>): JSX.Element {
  return (
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
    </DialogHeader>
  );
}
