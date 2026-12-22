import type { JSX } from "react/jsx-runtime";
import { DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator } from "./dropdown-menu";
import {
  DropdownStoryApiItem,
  DropdownStoryGithubItem,
  DropdownStoryLogoutItem,
  DropdownStorySupportItem,
} from "./dropdown-story-parts";
import { DropdownStoryAccountGroup } from "./dropdown-story-account-group";
import { DropdownStoryTeamGroup } from "./dropdown-story-team-group";

const MY_ACCOUNT_LABEL = "My Account";

export function DropdownStoryAccountMenuContent(): JSX.Element {
  return (
    <DropdownMenuContent className="w-56">
      <DropdownMenuLabel>{MY_ACCOUNT_LABEL}</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownStoryAccountGroup />
      <DropdownMenuSeparator />
      <DropdownStoryTeamGroup />
      <DropdownMenuSeparator />
      <DropdownStoryGithubItem />
      <DropdownStorySupportItem />
      <DropdownStoryApiItem />
      <DropdownMenuSeparator />
      <DropdownStoryLogoutItem />
    </DropdownMenuContent>
  );
}
