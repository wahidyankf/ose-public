import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { vi, expect } from "vitest";

import type { TabItem } from "#ui/components/tab-bar";
import { TabBar } from "#ui/components/tab-bar";

const EXPECTED_TAB_COUNT = 3;

const tabs: TabItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "history", label: "History", icon: "history" },
  { id: "settings", label: "Settings", icon: "settings" },
];

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/tab-bar/tab-bar.feature"),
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
  // @scenario specs/libs/ts-web-ui/behaviours/tab-bar/tab-bar.feature: Renders tabs
  Scenario("Renders tabs", ({ When, Then }: StepView) => {
    let renderedTabs: HTMLElement[];

    When('I render a TabBar with tabs "Home,History,Settings" and current "Home"', () => {
      cleanup();
      render(
        <TabBar tabs={tabs} current="home" onChange={vi.fn<NonNullable<Parameters<typeof TabBar>[0]["onChange"]>>()} />,
      );
      renderedTabs = screen.getAllByRole("tab");
    });

    Then("the tab bar should show 3 tabs", () => {
      expect(renderedTabs).toHaveLength(EXPECTED_TAB_COUNT);
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/tab-bar/tab-bar.feature: Click triggers onChange
  Scenario("Click triggers onChange", ({ Given, When, Then }: StepView) => {
    const onChangeMock = vi.fn<NonNullable<Parameters<typeof TabBar>[0]["onChange"]>>();

    Given('I render a TabBar with tabs "Home,History,Settings" and current "Home"', () => {
      cleanup();
      render(<TabBar tabs={tabs} current="home" onChange={onChangeMock} />);
      expect(screen.getByRole("tab", { name: /history/iu })).toBeDefined();
    });

    When('the user clicks the "History" tab', () => {
      cleanup();
      render(<TabBar tabs={tabs} current="home" onChange={onChangeMock} />);
      fireEvent.click(screen.getByRole("tab", { name: /history/iu }));
    });

    Then('onChange should be called with "history"', () => {
      expect(onChangeMock).toHaveBeenCalledWith("history");
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/tab-bar/tab-bar.feature: Each tab reports whether it is the selected tab
  ScenarioOutline(
    "Each tab reports whether it is the selected tab",
    ({ When, Then }: StepView, examples: Readonly<Record<string, string | null | undefined>>) => {
      const tabName = examples.tab ?? "";
      let selectedValue: string | null = null;

      When('I render a TabBar with tabs "Home,History,Settings" and current "home"', () => {
        cleanup();
        render(
          <TabBar
            tabs={tabs}
            current="home"
            onChange={vi.fn<NonNullable<Parameters<typeof TabBar>[0]["onChange"]>>()}
          />,
        );
        selectedValue = screen.getByRole("tab", { name: new RegExp(tabName, "iu") }).getAttribute("aria-selected");
      });

      Then('the "<tab>" tab should have aria-selected "<selected>"', () => {
        expect(selectedValue).toBe(String(examples.selected));
      });
    },
  );
});
