import type { JSX, ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { SheetHeaderBar } from "./sheet-header-bar";

export function SheetPanel({
  title,
  onClose,
  children,
}: Readonly<{ title: string; onClose: () => void; children: ReactNode }>): JSX.Element {
  return (
    <DialogPrimitive.Content className="data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom fixed bottom-0 left-1/2 w-full max-w-[480px] -translate-x-1/2 rounded-t-3xl bg-card shadow-lg outline-none">
      <SheetHeaderBar title={title} onClose={onClose} />
      <div className="px-5 py-4">{children}</div>
    </DialogPrimitive.Content>
  );
}
