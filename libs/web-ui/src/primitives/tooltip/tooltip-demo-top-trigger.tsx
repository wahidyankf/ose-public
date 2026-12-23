import type { JSX } from "react";
import { TooltipTrigger } from "./tooltip";
import { Button } from "#ui/primitives/button";

const TOP_LABEL = "Top";

export function TooltipDemoTopTrigger(): JSX.Element {
  return (
    <TooltipTrigger asChild>
      <Button variant="outline" size="sm">
        {TOP_LABEL}
      </Button>
    </TooltipTrigger>
  );
}
