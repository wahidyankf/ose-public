import type { JSX } from "react";
import { TooltipContent } from "./tooltip";

const LEFT_TOOLTIP_LABEL = "Left tooltip";

export function TooltipDemoLeftContent(): JSX.Element {
  return (
    <TooltipContent side="left">
      <p>{LEFT_TOOLTIP_LABEL}</p>
    </TooltipContent>
  );
}
