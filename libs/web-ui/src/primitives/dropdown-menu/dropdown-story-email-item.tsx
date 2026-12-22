import type { JSX } from "react";
import { Mail } from "lucide-react";
import { DropdownMenuItem } from "./dropdown-menu";

const EMAIL_LABEL = "Email";

export function DropdownStoryEmailItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <Mail />
      <span>{EMAIL_LABEL}</span>
    </DropdownMenuItem>
  );
}
