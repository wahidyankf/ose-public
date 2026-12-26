import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Badge } from "#ui/primitives/badge";

const FIXTURE_NEW_TEXT = "New";

describe("Badge primitive", () => {
  it("mounts in the DOM", () => {
    render(<Badge>{FIXTURE_NEW_TEXT}</Badge>);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it("renders as its child element when asChild is true", () => {
    render(
      <Badge asChild>
        <a href="#new">{FIXTURE_NEW_TEXT}</a>
      </Badge>,
    );
    const link = screen.getByRole("link", { name: "New" });
    expect(link.dataset.slot ?? null).toBe("badge");
  });
});
