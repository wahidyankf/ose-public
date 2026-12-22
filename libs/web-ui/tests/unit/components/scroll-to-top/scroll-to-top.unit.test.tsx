import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, fireEvent } from "@testing-library/react";
import { ScrollToTop } from "#ui/components/scroll-to-top";

const SCROLLED_OFFSET_PX = 400;
const BEYOND_CUSTOM_THRESHOLD_OFFSET_PX = 600;

describe("ScrollToTop", () => {
  beforeEach(() => {
    vi.spyOn(globalThis, "scrollTo").mockImplementation(() => {
      /* JSDOM does not implement scrolling; the spy records the request. */
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders nothing when page is at the top", () => {
    const { queryByRole } = render(<ScrollToTop />);
    expect(queryByRole("button")).toBeNull();
  });

  it("renders button when page is scrolled down", async () => {
    const { queryByRole } = render(<ScrollToTop />);

    vi.spyOn(globalThis, "pageYOffset", "get").mockReturnValue(SCROLLED_OFFSET_PX);
    fireEvent.scroll(globalThis.window);

    await act(async () => {
      /* Flush the React update queued by the preceding scroll. */
    });

    expect(queryByRole("button")).not.toBeNull();
  });

  it("scrolls to top when button is clicked", async () => {
    const { getByRole } = render(<ScrollToTop />);

    vi.spyOn(globalThis, "pageYOffset", "get").mockReturnValue(SCROLLED_OFFSET_PX);
    fireEvent.scroll(globalThis.window);

    await act(async () => {
      /* Flush the React update queued by the preceding scroll. */
    });

    const button = getByRole("button");
    fireEvent.click(button);

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "smooth",
    });
  });

  it("has correct accessibility attributes", async () => {
    const { getByRole } = render(<ScrollToTop />);

    vi.spyOn(globalThis, "pageYOffset", "get").mockReturnValue(SCROLLED_OFFSET_PX);
    fireEvent.scroll(globalThis.window);

    await act(async () => {
      /* Flush the React update queued by the preceding scroll. */
    });

    const button = getByRole("button");
    expect(button.getAttribute("aria-label")).toBe("Scroll to top");
  });

  it("respects custom threshold prop", async () => {
    const { queryByRole } = render(<ScrollToTop threshold={500} />);

    vi.spyOn(globalThis, "pageYOffset", "get").mockReturnValue(SCROLLED_OFFSET_PX);
    fireEvent.scroll(globalThis.window);

    await act(async () => {
      /* Flush the React update queued by the preceding scroll. */
    });

    expect(queryByRole("button")).toBeNull();

    vi.spyOn(globalThis, "pageYOffset", "get").mockReturnValue(BEYOND_CUSTOM_THRESHOLD_OFFSET_PX);
    fireEvent.scroll(globalThis.window);

    await act(async () => {
      /* Flush the React update queued by the preceding scroll. */
    });

    expect(queryByRole("button")).not.toBeNull();
  });

  it("applies custom buttonClassName when provided", async () => {
    const { getByRole } = render(<ScrollToTop buttonClassName="custom-btn" />);

    vi.spyOn(globalThis, "pageYOffset", "get").mockReturnValue(SCROLLED_OFFSET_PX);
    fireEvent.scroll(globalThis.window);

    await act(async () => {
      /* Flush the React update queued by the preceding scroll. */
    });

    const button = getByRole("button");
    expect([...button.classList]).toContain("custom-btn");
  });

  it("wraps the button in a div carrying className when className is provided", async () => {
    const { container } = render(<ScrollToTop className="wrapper" />);

    vi.spyOn(globalThis, "pageYOffset", "get").mockReturnValue(SCROLLED_OFFSET_PX);
    fireEvent.scroll(globalThis.window);

    await act(async () => {
      /* Flush the React update queued by the preceding scroll. */
    });

    const wrapper = container.querySelector("div.wrapper");
    expect(wrapper).not.toBeNull();
    expect(wrapper?.querySelector("button")).not.toBeNull();
  });
});
