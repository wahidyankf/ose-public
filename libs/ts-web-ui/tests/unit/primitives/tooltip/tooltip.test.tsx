import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "#ui/primitives/tooltip";

const HOVER_TRIGGER_LABEL = "Hover me";
const TOOLTIP_CONTENT = "Tooltip text";

describe("Tooltip primitive", () => {
  it("mounts trigger in the DOM", () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>{HOVER_TRIGGER_LABEL}</TooltipTrigger>
          <TooltipContent>{TOOLTIP_CONTENT}</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    expect(screen.getByText("Hover me")).toBeTruthy();
  });
});
