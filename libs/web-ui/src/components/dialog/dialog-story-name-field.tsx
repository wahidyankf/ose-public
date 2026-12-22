import type { JSX } from "react";

const NAME_LABEL = "Name";

export function DialogStoryNameField(): JSX.Element {
  return (
    <div className="grid gap-1.5">
      <label htmlFor="name" className="text-sm font-medium">
        {NAME_LABEL}
      </label>
      <input
        id="name"
        defaultValue="John Doe"
        className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm outline-none"
      />
    </div>
  );
}
