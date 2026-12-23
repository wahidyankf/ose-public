import type { JSX } from "react";
import { LifeBuoy } from "lucide-react";
import { DropdownMenuItem } from "./dropdown-menu";

const SUPPORT_LABEL = "Support";

export function DropdownStorySupportItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <LifeBuoy />
      <span>{SUPPORT_LABEL}</span>
    </DropdownMenuItem>
  );
}
