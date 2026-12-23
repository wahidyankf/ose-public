import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, it, expect } from "vitest";

import { Badge } from "#ui/components/badge";

const TEST_BADGE_TEXT = "test";
const DEFAULT_BADGE_TEXT = "workout";
const SOLID_BADGE_TEXT = "solid";
const OUTLINE_BADGE_TEXT = "chip";
const MEDIUM_BADGE_TEXT = "md";
const TEAL_BADGE_TEXT = "teal";

const FIXTURE_LABEL_TEXT = "label";

describe("Badge", () => {
  it("renders with data-slot", () => {
    render(<Badge>{TEST_BADGE_TEXT}</Badge>);
    const badge = screen.getByText("test");
    expect(badge.dataset.slot ?? null).toBe("badge");
  });

  it("renders children", () => {
    render(<Badge>{DEFAULT_BADGE_TEXT}</Badge>);
    expect(screen.getByText("workout")).toBeDefined();
  });

  it("forwards className", () => {
    render(<Badge className="custom">{FIXTURE_LABEL_TEXT}</Badge>);
    expect(screen.getByText("label").className).toContain("custom");
  });

  it("default variant has solid bg class", () => {
    render(<Badge>{SOLID_BADGE_TEXT}</Badge>);
    expect(screen.getByText("solid").className).toContain("bg-[var(--hue-color)]");
  });

  it("outline variant has border class", () => {
    render(<Badge variant="outline">{OUTLINE_BADGE_TEXT}</Badge>);
    expect(screen.getByText("chip").className).toContain("border");
  });

  it("md size has text-[13px] class", () => {
    render(<Badge size="md">{MEDIUM_BADGE_TEXT}</Badge>);
    expect(screen.getByText("md").className).toContain("text-[13px]");
  });

  it("applies hue CSS variables via style", () => {
    render(<Badge hue="teal">{TEAL_BADGE_TEXT}</Badge>);
    const el = screen.getByText("teal");
    expect(el.style.getPropertyValue("--hue-color")).toBe("var(--hue-teal)");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Badge>{FIXTURE_LABEL_TEXT}</Badge>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
