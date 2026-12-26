import type { JSX } from "react/jsx-runtime";
import { Tooltip, TooltipContent, TooltipTrigger } from "#ui/index";

export function SaveTooltip({ label, tooltip }: Readonly<{ label: string; tooltip: string }>): JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button">{label}</button>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
