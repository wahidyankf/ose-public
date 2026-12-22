import type { JSX } from "react";
import { TooltipContent } from "./tooltip";

const RIGHT_TOOLTIP_LABEL = "Right tooltip";

export function TooltipDemoRightContent(): JSX.Element {
  return (
    <TooltipContent side="right">
      <p>{RIGHT_TOOLTIP_LABEL}</p>
    </TooltipContent>
  );
}
