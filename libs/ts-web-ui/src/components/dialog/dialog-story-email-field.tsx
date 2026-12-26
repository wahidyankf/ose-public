import type { JSX } from "react";

const EMAIL_LABEL = "Email";

export function DialogStoryEmailField(): JSX.Element {
  return (
    <div className="grid gap-1.5">
      <label htmlFor="email" className="text-sm font-medium">
        {EMAIL_LABEL}
      </label>
      <input
        id="email"
        defaultValue="john@example.com"
        className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm outline-none"
      />
    </div>
  );
}
