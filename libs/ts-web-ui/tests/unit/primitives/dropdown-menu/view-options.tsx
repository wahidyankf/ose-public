import type { JSX } from "react/jsx-runtime";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
} from "#ui/primitives/dropdown-menu";
import { VIEW_MENU_LABEL } from "./view-menu-label";
import { HIDDEN_ITEMS_LABEL } from "./hidden-items-label";
import { ViewSizeGroup } from "./view-size-group";

export function ViewOptions(): JSX.Element {
  const [showHidden, setShowHidden] = useState(false);
  const [size, setSize] = useState("small");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>{VIEW_MENU_LABEL}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuCheckboxItem checked={showHidden} onCheckedChange={setShowHidden}>
          {HIDDEN_ITEMS_LABEL}
        </DropdownMenuCheckboxItem>
        <ViewSizeGroup size={size} onSizeChange={setSize} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
