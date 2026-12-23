import type { JSX } from "react";
import { TooltipContent } from "./tooltip";

const TOP_TOOLTIP_LABEL = "Top tooltip";

export function TooltipDemoTopContent(): JSX.Element {
  return (
    <TooltipContent side="top">
      <p>{TOP_TOOLTIP_LABEL}</p>
    </TooltipContent>
  );
}
