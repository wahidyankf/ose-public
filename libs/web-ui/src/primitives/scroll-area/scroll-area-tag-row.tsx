import type { JSX } from "react";
import { Separator } from "#ui/primitives/separator";

export function ScrollAreaTagRow({ tag }: Readonly<{ tag: string }>): JSX.Element {
  return (
    <div key={tag}>
      <div className="text-sm">{tag}</div>
      <Separator className="my-2" />
    </div>
  );
}
