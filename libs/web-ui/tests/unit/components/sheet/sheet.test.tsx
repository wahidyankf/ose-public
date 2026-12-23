import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect } from "vitest";
import { Sheet } from "#ui/components/sheet";

const SHEET_CHILD_TEXT = "Hello children";

describe("Sheet", () => {
  it("renders title", () => {
    render(
      <Sheet
        title="Settings"
        onClose={() => {
          /* This rendering case keeps the sheet open. */
        }}
      />,
    );
    expect(screen.getByText("Settings")).toBeTruthy();
  });

  it("renders close button", () => {
    render(
      <Sheet
        title="Settings"
        onClose={() => {
          /* This rendering case keeps the sheet open. */
        }}
      />,
    );
    expect(screen.getByRole("button", { name: /close/iu })).toBeTruthy();
  });

  it("calls onClose when close button clicked", () => {
    const onClose = vi.fn<NonNullable<Parameters<typeof Sheet>[0]["onClose"]>>();
    render(<Sheet title="Settings" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /close/iu }));
    expect(onClose).toHaveBeenCalled();
  });

  it("renders children", () => {
    render(
      <Sheet
        title="Settings"
        onClose={() => {
          /* This rendering case keeps the sheet open. */
        }}
      >
        {SHEET_CHILD_TEXT}
      </Sheet>,
    );
    expect(screen.getByText("Hello children")).toBeTruthy();
  });

  it("calls onClose when the underlying dialog's open state is changed to closed (e.g. Escape)", () => {
    const onClose = vi.fn<NonNullable<Parameters<typeof Sheet>[0]["onClose"]>>();
    render(<Sheet title="Settings" onClose={onClose} />);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape", code: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
