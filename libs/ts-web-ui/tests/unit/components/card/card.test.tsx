import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, it, expect } from "vitest";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "#ui/components/card";

const SHORT_CARD_TITLE = "Title";
const SHORT_CARD_DESCRIPTION = "Description";
const CARD_FOOTER = "Footer";
const CARD_TITLE = "Card Title";
const CARD_DESCRIPTION = "Card description text";
const CARD_CONTENT = "Card content here";
const PLAN_TITLE = "Plan";

const FIXTURE_CONTENT_TEXT = "Content";

describe("Card", () => {
  it("renders with data-slot", () => {
    render(<Card data-testid="card">{FIXTURE_CONTENT_TEXT}</Card>);
    const card = screen.getByTestId("card");
    expect(card.dataset.slot ?? null).toBe("card");
  });

  it("renders all subcomponents with data-slots", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>{SHORT_CARD_TITLE}</CardTitle>
          <CardDescription>{SHORT_CARD_DESCRIPTION}</CardDescription>
        </CardHeader>
        <CardContent>{FIXTURE_CONTENT_TEXT}</CardContent>
        <CardFooter>{CARD_FOOTER}</CardFooter>
      </Card>,
    );
    expect(screen.getByText("Title").dataset.slot ?? null).toBe("card-title");
    expect(screen.getByText("Description").dataset.slot ?? null).toBe("card-description");
    expect(screen.getByText("Content").dataset.slot ?? null).toBe("card-content");
    expect(screen.getByText("Footer").dataset.slot ?? null).toBe("card-footer");
  });

  it("forwards className", () => {
    render(
      <Card data-testid="card" className="custom">
        {FIXTURE_CONTENT_TEXT}
      </Card>,
    );
    expect(screen.getByTestId("card").className).toContain("custom");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>{CARD_TITLE}</CardTitle>
          <CardDescription>{CARD_DESCRIPTION}</CardDescription>
        </CardHeader>
        <CardContent>{CARD_CONTENT}</CardContent>
      </Card>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

describe("CardTitle children", () => {
  it("renders its children as the heading text", () => {
    render(<CardTitle>{PLAN_TITLE}</CardTitle>);
    expect(screen.getByRole("heading", { name: "Plan" })).toBeTruthy();
  });
});
