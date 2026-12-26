import type { JSX } from "react/jsx-runtime";
import { DropdownMenuSub } from "./dropdown-menu";
import { DropdownStoryInviteTrigger } from "./dropdown-story-parts";
import { DropdownStoryInviteContent } from "./dropdown-story-invite-content";

export function DropdownStoryInviteSub(): JSX.Element {
  return (
    <DropdownMenuSub>
      <DropdownStoryInviteTrigger />
      <DropdownStoryInviteContent />
    </DropdownMenuSub>
  );
}
