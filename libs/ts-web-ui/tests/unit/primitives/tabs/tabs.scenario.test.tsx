import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "#ui/primitives/tabs";

const OVERVIEW_TAB_LABEL = "Overview";
const DETAILS_TAB_LABEL = "Details";
const OVERVIEW_PANEL_TEXT = "Overview panel";
const DETAILS_PANEL_TEXT = "Details panel";

describe("Tabs scenarios", () => {
  // @scenario specs/libs/ts-web-ui/behaviours/tabs/tabs.feature: Activating a tab shows its panel and hides the others
  it("shows the activated tab's panel and hides the others", () => {
    render(
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">{OVERVIEW_TAB_LABEL}</TabsTrigger>
          <TabsTrigger value="details">{DETAILS_TAB_LABEL}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">{OVERVIEW_PANEL_TEXT}</TabsContent>
        <TabsContent value="details">{DETAILS_PANEL_TEXT}</TabsContent>
      </Tabs>,
    );
    expect(screen.getByText("Overview panel")).toBeTruthy();

    // Radix activates a tab on a primary mouse-down, not on click.
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Details" }), { button: 0, ctrlKey: false });

    expect(screen.getByText("Details panel")).toBeTruthy();
    expect(screen.queryByText("Overview panel")).toBeNull();
  });
});
