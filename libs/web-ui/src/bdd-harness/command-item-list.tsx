import type { JSX } from "react/jsx-runtime";
import { CommandEmpty, CommandItem, CommandList } from "#ui/index";
import { EMPTY_COMMAND_MESSAGE } from "./harness-helpers";

export function CommandItemList({ onPick }: Readonly<{ onPick: (item: string) => void }>): JSX.Element {
  return (
    <CommandList>
      <CommandEmpty>{EMPTY_COMMAND_MESSAGE}</CommandEmpty>
      {["Home", "Settings", "Sign out"].map((item) => (
        <CommandItem
          key={item}
          value={item}
          onSelect={() => {
            onPick(item);
          }}
        >
          {item}
        </CommandItem>
      ))}
    </CommandList>
  );
}
