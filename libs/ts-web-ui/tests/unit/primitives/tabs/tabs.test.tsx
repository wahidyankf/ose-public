import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "#ui/primitives/tabs";

const FIRST_TAB_LABEL = "Tab 1";
const FIRST_TAB_CONTENT = "Content 1";

describe("Tabs primitive", () => {
  it("mounts in the DOM", () => {
    render(
      <Tabs defaultValue="tab1">
        <TabsList>
          <TabsTrigger value="tab1">{FIRST_TAB_LABEL}</TabsTrigger>
        </TabsList>
        <TabsContent value="tab1">{FIRST_TAB_CONTENT}</TabsContent>
      </Tabs>,
    );
    expect(screen.getByText("Tab 1")).toBeTruthy();
  });
});
