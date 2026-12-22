import type { JSX } from "react";
import { Plus } from "lucide-react";
import { DropdownMenuItem } from "./dropdown-menu";

const MORE_MENU_LABEL = "More...";

export function DropdownStoryMoreItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <Plus />
      <span>{MORE_MENU_LABEL}</span>
    </DropdownMenuItem>
  );
}
