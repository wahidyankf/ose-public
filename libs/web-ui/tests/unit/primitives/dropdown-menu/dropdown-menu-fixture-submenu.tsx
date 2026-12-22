import type { JSX } from "react";
import {
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "#ui/primitives/dropdown-menu";

export function DropdownMenuFixtureSubmenu({
  trigger,
  item,
}: Readonly<{ trigger: string; item: string }>): JSX.Element {
  return (
    <DropdownMenuSub open>
      <DropdownMenuSubTrigger>{trigger}</DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuItem>{item}</DropdownMenuItem>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
