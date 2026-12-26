import type { JSX } from "react";
import { TooltipContent } from "./tooltip";

const BOTTOM_TOOLTIP_LABEL = "Bottom tooltip";

export function TooltipDemoBottomContent(): JSX.Element {
  return (
    <TooltipContent side="bottom">
      <p>{BOTTOM_TOOLTIP_LABEL}</p>
    </TooltipContent>
  );
}
