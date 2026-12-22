import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter } from "#ui/primitives/card";

const CARD_BODY_TEXT = "Card body content";
const CARD_DESCRIPTION = "Card description text";
const CARD_ACTION_LABEL = "Action";
const CARD_FOOTER = "Footer content";

const FIXTURE_CARD_TITLE_TEXT = "Card Title";

describe("Card primitive", () => {
  it("mounts in the DOM", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>{FIXTURE_CARD_TITLE_TEXT}</CardTitle>
        </CardHeader>
        <CardContent>{CARD_BODY_TEXT}</CardContent>
      </Card>,
    );
    expect(screen.getByText("Card Title")).toBeTruthy();
  });

  it("renders CardDescription, CardAction, and CardFooter with their data-slots", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>{FIXTURE_CARD_TITLE_TEXT}</CardTitle>
          <CardDescription>{CARD_DESCRIPTION}</CardDescription>
          <CardAction>{CARD_ACTION_LABEL}</CardAction>
        </CardHeader>
        <CardFooter>{CARD_FOOTER}</CardFooter>
      </Card>,
    );
    expect(screen.getByText("Card description text").dataset.slot ?? null).toBe("card-description");
    expect(screen.getByText("Action").dataset.slot ?? null).toBe("card-action");
    expect(screen.getByText("Footer content").dataset.slot ?? null).toBe("card-footer");
  });
});
