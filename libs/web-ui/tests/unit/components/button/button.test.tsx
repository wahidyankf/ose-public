import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, it, expect } from "vitest";

import { Button } from "#ui/components/button";
import { buttonVariants } from "#ui/index";

const PRIMARY_BUTTON_LABEL = "Click me";
const ICON_BUTTON_TEXT = "X";
const TEST_BUTTON_LABEL = "Test";
const DISABLED_BUTTON_LABEL = "Disabled";
const LINK_BUTTON_LABEL = "Link Button";
const ACCESSIBLE_BUTTON_LABEL = "Accessible Button";
const TEAL_BUTTON_LABEL = "Teal Button";
const SAGE_BUTTON_LABEL = "Sage Button";

const FIXTURE_CLICK_TEXT = "Click";

describe("Button", () => {
  it("renders with default variant and size", () => {
    render(<Button>{PRIMARY_BUTTON_LABEL}</Button>);
    const button = screen.getByRole("button", { name: "Click me" });
    expect(button).toBeDefined();
    expect(button.dataset.slot ?? null).toBe("button");
    expect(button.dataset.variant ?? null).toBe("default");
    expect(button.dataset.size ?? null).toBe("default");
  });

  it("renders all variant types without crashing", () => {
    const variants = ["default", "destructive", "outline", "secondary", "ghost", "link"] as const;
    for (const variant of variants) {
      const { unmount } = render(<Button variant={variant}>{variant}</Button>);
      expect(screen.getByRole("button", { name: variant })).toBeDefined();
      unmount();
    }
  });

  it("renders all size types without crashing", () => {
    const sizes = ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"] as const;
    for (const size of sizes) {
      const { unmount } = render(
        <Button size={size} aria-label={`button-${size}`}>
          {ICON_BUTTON_TEXT}
        </Button>,
      );
      expect(screen.getByRole("button", { name: `button-${size}` })).toBeDefined();
      unmount();
    }
  });

  it("forwards className via cn()", () => {
    render(<Button className="custom-class">{TEST_BUTTON_LABEL}</Button>);
    expect(screen.getByRole("button").className).toContain("custom-class");
  });

  it("supports disabled state", () => {
    render(<Button disabled>{DISABLED_BUTTON_LABEL}</Button>);
    expect(screen.getByRole("button").hasAttribute("disabled")).toBe(true);
  });

  it("renders as child element when asChild is true", () => {
    render(
      <Button asChild>
        <a href="https://example.com/test">{LINK_BUTTON_LABEL}</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Link Button" });
    expect(link).toBeDefined();
    expect(link.getAttribute("href")).toBe("https://example.com/test");
  });

  it("exports buttonVariants for external use", () => {
    expect(typeof buttonVariants).toBe("function");
    const classes = buttonVariants({ variant: "destructive", size: "sm" });
    expect(classes).toContain("bg-destructive");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Button>{ACCESSIBLE_BUTTON_LABEL}</Button>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("icon-only button with aria-label has no a11y violations", async () => {
    const { container } = render(
      <Button size="icon" aria-label="Close">
        {ICON_BUTTON_TEXT}
      </Button>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders with variant teal", () => {
    render(<Button variant="teal">{FIXTURE_CLICK_TEXT}</Button>);
    const button = screen.getByRole("button", { name: "Click" });
    expect(button.dataset.variant ?? null).toBe("teal");
  });

  it("renders with variant sage", () => {
    render(<Button variant="sage">{FIXTURE_CLICK_TEXT}</Button>);
    const button = screen.getByRole("button", { name: "Click" });
    expect(button.dataset.variant ?? null).toBe("sage");
  });

  it("renders with size xl", () => {
    render(<Button size="xl">{FIXTURE_CLICK_TEXT}</Button>);
    const button = screen.getByRole("button", { name: "Click" });
    expect(button.dataset.size ?? null).toBe("xl");
  });

  it("teal variant has no accessibility violations", async () => {
    const { container } = render(<Button variant="teal">{TEAL_BUTTON_LABEL}</Button>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("sage variant has no accessibility violations", async () => {
    const { container } = render(<Button variant="sage">{SAGE_BUTTON_LABEL}</Button>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
