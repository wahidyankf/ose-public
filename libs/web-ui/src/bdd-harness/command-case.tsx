import type { JSX } from "react/jsx-runtime";
import { Command, CommandInput } from "#ui/index";
import { EventProbe } from "./event-probe";
import { CommandItemList } from "./command-item-list";

export function CommandCase({
  event,
  onPick,
}: Readonly<{ event: string; onPick: (item: string) => void }>): JSX.Element {
  return (
    <div>
      <Command>
        <CommandInput placeholder="Type a command..." />
        <CommandItemList onPick={onPick} />
      </Command>
      <EventProbe value={event} />
    </div>
  );
}
