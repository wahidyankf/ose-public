import type { JSX } from "react";
import { GitBranch } from "lucide-react";
import { DropdownMenuItem } from "./dropdown-menu";

const GITHUB_LABEL = "GitHub";

export function DropdownStoryGithubItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <GitBranch />
      <span>{GITHUB_LABEL}</span>
    </DropdownMenuItem>
  );
}
