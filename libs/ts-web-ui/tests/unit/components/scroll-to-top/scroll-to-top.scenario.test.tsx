import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { ScrollToTop } from "#ui/components/scroll-to-top";

const BELOW_THRESHOLD_SCROLL_Y_PX = 100;
const ABOVE_THRESHOLD_SCROLL_Y_PX = 400;

function setPageScrollY(y: number): void {
  Object.defineProperty(globalThis, "pageYOffset", { configurable: true, value: y });
  act(() => {
    globalThis.dispatchEvent(new Event("scroll"));
  });
}

describe("ScrollToTop scenarios", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setPageScrollY(0);
  });

  // @scenario specs/libs/ts-web-ui/behaviours/scroll-to-top/scroll-to-top.feature: The button appears past the threshold and scrolls the page to the top
  it("appears past the threshold and scrolls the page to the top", () => {
    const scrollTo = vi.spyOn(globalThis, "scrollTo").mockImplementation(() => {
      /* JSDOM does not implement scrolling; the spy records the request. */
    });
    setPageScrollY(BELOW_THRESHOLD_SCROLL_Y_PX);
    render(<ScrollToTop threshold={300} />);
    expect(screen.queryByRole("button", { name: "Scroll to top" })).toBeNull();

    setPageScrollY(ABOVE_THRESHOLD_SCROLL_Y_PX);
    const button = screen.getByRole("button", { name: "Scroll to top" });

    fireEvent.click(button);

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });
});
