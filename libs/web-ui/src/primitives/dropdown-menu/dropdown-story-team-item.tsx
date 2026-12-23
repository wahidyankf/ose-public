import type { JSX } from "react";
import { Users } from "lucide-react";
import { DropdownMenuItem } from "./dropdown-menu";

const TEAM_LABEL = "Team";

export function DropdownStoryTeamItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <Users />
      <span>{TEAM_LABEL}</span>
    </DropdownMenuItem>
  );
}
