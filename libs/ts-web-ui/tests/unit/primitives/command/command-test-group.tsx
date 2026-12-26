import type { JSX } from "react";
import { CommandGroup, CommandItem, CommandShortcut } from "#ui/primitives/command";

const COMMAND_OPTION_LABEL = "Option 1";
const COMMAND_SHORTCUT_TEXT = "Ctrl+K";

export function CommandTestGroup(): JSX.Element {
  return (
    <CommandGroup heading="Group">
      <CommandItem>
        {COMMAND_OPTION_LABEL}
        <CommandShortcut>{COMMAND_SHORTCUT_TEXT}</CommandShortcut>
      </CommandItem>
    </CommandGroup>
  );
}
