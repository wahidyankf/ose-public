import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, it, expect } from "vitest";

import { Label } from "#ui/components/label";

const NAME_FIELD_LABEL = "Name";

const FIXTURE_EMAIL_TEXT = "Email";

describe("Label", () => {
  it("renders with data-slot", () => {
    render(<Label>{FIXTURE_EMAIL_TEXT}</Label>);
    expect(screen.getByText("Email").dataset.slot ?? null).toBe("label");
  });

  it("forwards className", () => {
    render(<Label className="custom">{NAME_FIELD_LABEL}</Label>);
    expect(screen.getByText("Name").className).toContain("custom");
  });

  it("associates with input via htmlFor", async () => {
    const { container } = render(
      <div>
        <Label htmlFor="email-input">{FIXTURE_EMAIL_TEXT}</Label>
        <input id="email-input" type="email" />
      </div>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
