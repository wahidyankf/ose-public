import type { JSX } from "react/jsx-runtime";
import { DropdownMenuGroup } from "./dropdown-menu";
import { DropdownStoryTeamItem } from "./dropdown-story-parts";
import { DropdownStoryInviteSub } from "./dropdown-story-invite-sub";

export function DropdownStoryTeamGroup(): JSX.Element {
  return (
    <DropdownMenuGroup>
      <DropdownStoryTeamItem />
      <DropdownStoryInviteSub />
    </DropdownMenuGroup>
  );
}
