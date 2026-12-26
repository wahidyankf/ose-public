import { VIEW_LABEL, SHOW_HIDDEN_LABEL } from "./harness-helpers";
import type { JSX } from "react/jsx-runtime";
import { useState } from "react";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "#ui/index";
import { DropdownOptionsSizeGroup } from "./dropdown-options-size-group";

export function DropdownOptions(): JSX.Element {
  const [showHidden, setShowHidden] = useState(false);
  const [size, setSize] = useState("small");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-testid="menu-trigger">{VIEW_LABEL}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuCheckboxItem checked={showHidden} onCheckedChange={setShowHidden}>
          {SHOW_HIDDEN_LABEL}
        </DropdownMenuCheckboxItem>
        <DropdownOptionsSizeGroup size={size} setSize={setSize} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
