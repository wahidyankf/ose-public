import type { JSX } from "react";
import { DropdownMenuTrigger } from "./dropdown-menu";
import { Button } from "#ui/primitives/button";

const OPEN_MENU_LABEL = "Open Menu";

export function DropdownStoryTrigger(): JSX.Element {
  return (
    <DropdownMenuTrigger asChild>
      <Button variant="outline">{OPEN_MENU_LABEL}</Button>
    </DropdownMenuTrigger>
  );
}
