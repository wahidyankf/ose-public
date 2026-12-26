import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect } from "vitest";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "#ui/components/card";

const BINARY_BASE = 2;
function hasFlag(mask: number, flag: number): boolean {
  return Math.floor(mask / flag) % BINARY_BASE === 1;
}

const CARD_TITLE = "Card Title";
const CARD_DESCRIPTION = "Card description text";
const CARD_CONTENT = "Card content here";
const CARD_FOOTER = "Card footer here";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/card/card.feature"),
);

function renderCard(): ReturnType<typeof render> {
  return render(
    <Card>
      <CardHeader>
        <CardTitle>{CARD_TITLE}</CardTitle>
        <CardDescription>{CARD_DESCRIPTION}</CardDescription>
      </CardHeader>
      <CardContent>{CARD_CONTENT}</CardContent>
      <CardFooter>{CARD_FOOTER}</CardFooter>
    </Card>,
  );
}

type FeatureContext = Parameters<Parameters<typeof describeFeature>[1]>[0];
type FeatureView = Readonly<{
  Scenario: (
    description: string,
    callback: Parameters<FeatureContext["Scenario"]>[1],
  ) => ReturnType<FeatureContext["Scenario"]>;
}>;
type ScenarioContext = Parameters<Parameters<FeatureContext["Scenario"]>[1]>[0];
type StepView = Readonly<Pick<ScenarioContext, "Given" | "When" | "Then" | "And" | "But">>;

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/card/card.feature: A card shows its title, description, content, and footer
  Scenario("A card shows its title, description, content, and footer", ({ When, Then }: StepView) => {
    let title: HTMLElement;
    let description: HTMLElement;
    let content: HTMLElement;
    let footer: HTMLElement;

    When(
      'the Card is rendered with title "Card Title", description "Card description text", content "Card content here", and footer "Card footer here"',
      () => {
        cleanup();
        renderCard();
        title = screen.getByText("Card Title");
        description = screen.getByText("Card description text");
        content = screen.getByText("Card content here");
        footer = screen.getByText("Card footer here");
      },
    );

    Then("the card shows its title, description, content, and footer in that order", () => {
      const following = Node.DOCUMENT_POSITION_FOLLOWING;
      expect(title.textContent).toBe("Card Title");
      expect(description.textContent).toBe("Card description text");
      expect(content.textContent).toBe("Card content here");
      expect(footer.textContent).toBe("Card footer here");
      expect(hasFlag(title.compareDocumentPosition(description), following)).toBeTruthy();
      expect(hasFlag(description.compareDocumentPosition(content), following)).toBeTruthy();
      expect(hasFlag(content.compareDocumentPosition(footer), following)).toBeTruthy();
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/card/card.feature: Has no accessibility violations
  Scenario("Has no accessibility violations", ({ When, Then }: StepView) => {
    let container: HTMLElement;

    When(
      'the Card is rendered with title "Card Title", description "Card description text", content "Card content here", and footer "Card footer here"',
      () => {
        cleanup();
        ({ container } = renderCard());
      },
    );

    Then("the card should have no accessibility violations", async () => {
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
