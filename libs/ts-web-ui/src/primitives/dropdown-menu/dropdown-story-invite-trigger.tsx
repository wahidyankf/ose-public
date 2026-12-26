import type { JSX } from "react";
import { UserPlus } from "lucide-react";
import { DropdownMenuSubTrigger } from "./dropdown-menu";

const INVITE_USERS_LABEL = "Invite users";

export function DropdownStoryInviteTrigger(): JSX.Element {
  return (
    <DropdownMenuSubTrigger>
      <UserPlus />
      <span>{INVITE_USERS_LABEL}</span>
    </DropdownMenuSubTrigger>
  );
}
