import type { JSX } from "react";

const NAME_LABEL = "Name";

export function CardStoryNameField(): JSX.Element {
  return (
    <div className="grid gap-1.5">
      <label htmlFor="card-name" className="text-sm font-medium">
        {NAME_LABEL}
      </label>
      <input
        id="card-name"
        placeholder="John Doe"
        className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}
