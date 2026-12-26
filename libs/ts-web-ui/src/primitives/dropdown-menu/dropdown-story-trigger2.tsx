import type { JSX } from "react";
import { DropdownMenuTrigger } from "./dropdown-menu";
import { Button } from "#ui/primitives/button";

const ACTIONS_LABEL = "Actions";

export function DropdownStoryTrigger2(): JSX.Element {
  return (
    <DropdownMenuTrigger asChild>
      <Button variant="outline">{ACTIONS_LABEL}</Button>
    </DropdownMenuTrigger>
  );
}
