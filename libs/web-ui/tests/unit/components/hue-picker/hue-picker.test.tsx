import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect } from "vitest";
import { HuePicker } from "#ui/components/hue-picker";
import { HUES } from "#ui/index";

const EXPECTED_HUE_COUNT = 6;

describe("HuePicker", () => {
  it("renders 6 swatch buttons", () => {
    render(
      <HuePicker
        value="teal"
        onChange={() => {
          /* The fixture keeps its controlled hue fixed for rendering assertions. */
        }}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(EXPECTED_HUE_COUNT);
  });

  it("calls onChange when swatch clicked", () => {
    const onChange = vi.fn<NonNullable<Parameters<typeof HuePicker>[0]["onChange"]>>();
    render(<HuePicker value="teal" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "sage" }));
    expect(onChange).toHaveBeenCalledWith("sage");
  });

  it("selected swatch has aria-pressed true", () => {
    render(
      <HuePicker
        value="teal"
        onChange={() => {
          /* The fixture keeps its controlled hue fixed for rendering assertions. */
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "teal" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("unselected swatches have aria-pressed false", () => {
    render(
      <HuePicker
        value="teal"
        onChange={() => {
          /* The fixture keeps its controlled hue fixed for rendering assertions. */
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "sage" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("renders buttons for all HUES", () => {
    render(
      <HuePicker
        value="teal"
        onChange={() => {
          /* The fixture keeps its controlled hue fixed for rendering assertions. */
        }}
      />,
    );
    for (const hue of HUES) {
      expect(screen.getByRole("button", { name: hue })).toBeTruthy();
    }
  });
});
