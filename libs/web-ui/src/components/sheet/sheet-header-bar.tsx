import type { JSX } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";

const CLOSE_GLYPH = "×";

export function SheetHeaderBar({ title, onClose }: Readonly<{ title: string; onClose: () => void }>): JSX.Element {
  return (
    <div className="flex items-center justify-between border-b px-5 py-4">
      <DialogPrimitive.Title asChild>
        <h2 className="text-lg font-semibold">{title}</h2>
      </DialogPrimitive.Title>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary"
      >
        {CLOSE_GLYPH}
      </button>
    </div>
  );
}
