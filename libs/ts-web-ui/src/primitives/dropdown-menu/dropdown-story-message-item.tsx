import type { JSX } from "react";
import { MessageSquare } from "lucide-react";
import { DropdownMenuItem } from "./dropdown-menu";

const MESSAGE_LABEL = "Message";

export function DropdownStoryMessageItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <MessageSquare />
      <span>{MESSAGE_LABEL}</span>
    </DropdownMenuItem>
  );
}
