import type { JSX } from "react";
import { Cloud } from "lucide-react";
import { DropdownMenuItem } from "./dropdown-menu";

const API_LABEL = "API";

export function DropdownStoryApiItem(): JSX.Element {
  return (
    <DropdownMenuItem disabled>
      <Cloud />
      <span>{API_LABEL}</span>
    </DropdownMenuItem>
  );
}
