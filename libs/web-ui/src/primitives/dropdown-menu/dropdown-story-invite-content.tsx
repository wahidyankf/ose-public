import type { JSX } from "react/jsx-runtime";
import { DropdownMenuSeparator, DropdownMenuSubContent } from "./dropdown-menu";
import { DropdownStoryEmailItem, DropdownStoryMessageItem, DropdownStoryMoreItem } from "./dropdown-story-parts";

export function DropdownStoryInviteContent(): JSX.Element {
  return (
    <DropdownMenuSubContent>
      <DropdownStoryEmailItem />
      <DropdownStoryMessageItem />
      <DropdownMenuSeparator />
      <DropdownStoryMoreItem />
    </DropdownMenuSubContent>
  );
}
