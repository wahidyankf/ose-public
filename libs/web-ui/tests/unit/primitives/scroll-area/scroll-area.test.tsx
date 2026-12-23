import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ScrollArea, ScrollBar } from "#ui/primitives/scroll-area";

const SCROLLABLE_CONTENT = "Scrollable content";
const SIZED_SCROLL_CONTENT = "content";

describe("ScrollArea primitive", () => {
  it("mounts in the DOM", () => {
    const { container } = render(<ScrollArea>{SCROLLABLE_CONTENT}</ScrollArea>);
    expect(container.querySelector("[data-slot='scroll-area']")).toBeTruthy();
  });

  it("renders a horizontal-orientation ScrollBar", () => {
    // The jsdom environment never reports overflow, so Radix's default `type="hover"` visibility heuristic keeps a
    // real scrollbar unmounted regardless of `forceMount` (a nested, un-forwarded `Presence` gate).
    // `type="always"` (forwarded through `ScrollArea`'s `{...props}`) selects Radix's unconditional
    // `ScrollAreaScrollbarVisible` variant instead, so the `orientation === "horizontal"` class
    // branch actually executes.
    const { container } = render(
      <ScrollArea type="always">
        <ScrollBar orientation="horizontal" />
        {SIZED_SCROLL_CONTENT}
      </ScrollArea>,
    );
    const scrollbar = container.querySelector("[data-slot='scroll-area-scrollbar'][data-orientation='horizontal']");
    expect(scrollbar).not.toBeNull();
  });
});
