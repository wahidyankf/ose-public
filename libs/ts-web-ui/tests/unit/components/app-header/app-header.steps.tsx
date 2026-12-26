import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { vi, expect } from "vitest";

import { AppHeader } from "#ui/components/app-header";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/app-header/app-header.feature"),
);

type FeatureContext = Parameters<Parameters<typeof describeFeature>[1]>[0];
type FeatureView = Readonly<{
  Scenario: (
    description: string,
    callback: Parameters<FeatureContext["Scenario"]>[1],
  ) => ReturnType<FeatureContext["Scenario"]>;
  ScenarioOutline: (
    description: string,
    callback: Parameters<FeatureContext["ScenarioOutline"]>[1],
  ) => ReturnType<FeatureContext["ScenarioOutline"]>;
}>;
type ScenarioContext = Parameters<Parameters<FeatureContext["Scenario"]>[1]>[0];
type StepView = Readonly<Pick<ScenarioContext, "Given" | "When" | "Then" | "And" | "But">>;

describeFeature(feature, ({ Scenario, ScenarioOutline }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/app-header/app-header.feature: Renders title
  Scenario("Renders title", ({ When, Then }: StepView) => {
    let header: HTMLElement;

    When('I render an AppHeader with title "Workouts"', () => {
      cleanup();
      render(<AppHeader title="Workouts" />);
      header = screen.getByText("Workouts");
    });

    Then('the heading "Workouts" should be visible', () => {
      expect(header.textContent).toBe("Workouts");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/app-header/app-header.feature: The back button is shown only when onBack is provided
  ScenarioOutline(
    "The back button is shown only when onBack is provided",
    ({ When, Then }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      const setup = examples.setup ?? "";
      let backButton: HTMLElement | null = null;

      When('I render an AppHeader with title "Details" <setup>', () => {
        cleanup();
        const withHandler = setup === "and an onBack handler";
        render(
          withHandler ? (
            <AppHeader title="Details" onBack={vi.fn<NonNullable<Parameters<typeof AppHeader>[0]["onBack"]>>()} />
          ) : (
            <AppHeader title="Details" />
          ),
        );
        backButton = screen.queryByRole("button", { name: /go back/iu });
      });

      Then("the back button should be <presence>", () => {
        if (examples.presence === "shown") {
          expect(backButton?.getAttribute("aria-label")).toBe("Go back");
        } else {
          expect(backButton).toBeNull();
        }
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/app-header/app-header.feature: Back button click triggers onBack
  Scenario("Back button click triggers onBack", ({ Given, When, Then }: StepView) => {
    const onBackMock = vi.fn<NonNullable<Parameters<typeof AppHeader>[0]["onBack"]>>();

    Given('I render an AppHeader with title "Details" and an onBack handler', () => {
      cleanup();
      render(<AppHeader title="Details" onBack={onBackMock} />);
      expect(screen.getByRole("button", { name: /go back/iu })).toBeDefined();
    });

    When("the user clicks the back button", () => {
      cleanup();
      render(<AppHeader title="Details" onBack={onBackMock} />);
      fireEvent.click(screen.getByRole("button", { name: /go back/iu }));
    });

    Then("onBack should be called", () => {
      expect(onBackMock).toHaveBeenCalled();
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/app-header/app-header.feature: Renders subtitle when provided
  Scenario("Renders subtitle when provided", ({ When, Then }: StepView) => {
    let subtitle: HTMLElement;

    When('I render an AppHeader with title "Workouts" and subtitle "Today"', () => {
      cleanup();
      render(<AppHeader title="Workouts" subtitle="Today" />);
      subtitle = screen.getByText("Today");
    });

    Then('the text "Today" should be visible', () => {
      expect(subtitle.textContent).toBe("Today");
    });
  });
});
