import type { JSX } from "react/jsx-runtime";
import { TooltipProvider } from "#ui/index";
import { SaveTooltip } from "./save-tooltip";

export function TooltipCase({ label, tooltip }: Readonly<{ label: string; tooltip: string }>): JSX.Element {
  return (
    <TooltipProvider delayDuration={0}>
      <SaveTooltip label={label} tooltip={tooltip} />
    </TooltipProvider>
  );
}
