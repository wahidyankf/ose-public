import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Tooltip, TooltipContent, TooltipProvider } from "#ui/primitives/tooltip";
import { TooltipTestTrigger } from "./tooltip-test-trigger";

const SAVE_TOOLTIP_TEXT = "Save draft";

describe("Tooltip scenarios", () => {
  // @scenario specs/libs/ts-web-ui/behaviours/tooltip/tooltip.feature: A tooltip shows on hover and on keyboard focus
  it("shows on hover and on keyboard focus", async () => {
    render(
      <TooltipProvider delayDuration={0}>
        <Tooltip>
          <TooltipTestTrigger />
          <TooltipContent>{SAVE_TOOLTIP_TEXT}</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    const trigger = screen.getByRole("button", { name: "Save" });

    fireEvent.pointerMove(trigger, { pointerType: "mouse" });
    const matchingTooltips = await screen.findAllByText("Save draft");
    expect(matchingTooltips.length).toBeGreaterThan(0);

    fireEvent.pointerLeave(trigger, { pointerType: "mouse" });
    fireEvent.focus(trigger);
    const visibleTooltips = await screen.findAllByText("Save draft");
    expect(visibleTooltips.length).toBeGreaterThan(0);
  });
});
