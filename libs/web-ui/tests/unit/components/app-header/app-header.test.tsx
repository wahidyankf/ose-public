import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect } from "vitest";
import { AppHeader } from "#ui/components/app-header";

const HEADER_ACTION_LABEL = "Edit";

describe("AppHeader", () => {
  it("renders title", () => {
    render(<AppHeader title="Workouts" />);
    expect(screen.getByText("Workouts")).toBeTruthy();
  });

  it("shows back button when onBack provided", () => {
    render(
      <AppHeader
        title="Details"
        onBack={() => {
          /* The fixture renders the back control without navigating. */
        }}
      />,
    );
    expect(screen.getByRole("button", { name: /go back/iu })).toBeTruthy();
  });

  it("hides back button when onBack absent", () => {
    render(<AppHeader title="Home" />);
    expect(screen.queryByRole("button", { name: /go back/iu })).toBeNull();
  });

  it("calls onBack when back button clicked", () => {
    const onBack = vi.fn<NonNullable<Parameters<typeof AppHeader>[0]["onBack"]>>();
    render(<AppHeader title="Details" onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: /go back/iu }));
    expect(onBack).toHaveBeenCalled();
  });

  it("renders subtitle", () => {
    render(<AppHeader title="Workouts" subtitle="Today" />);
    expect(screen.getByText("Today")).toBeTruthy();
  });

  it("renders trailing content", () => {
    render(<AppHeader title="Workouts" trailing={<span>{HEADER_ACTION_LABEL}</span>} />);
    expect(screen.getByText("Edit")).toBeTruthy();
  });
});
