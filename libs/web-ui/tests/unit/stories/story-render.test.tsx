// @vitest-environment jsdom
import { composeStories } from "@storybook/react-vite";
import { fireEvent, render } from "@testing-library/react";
import type { ComponentType } from "react";
import { describe, expect, it } from "vitest";

const [
  cardStories,
  dialogStories,
  cardPrimitiveStories,
  dialogPrimitiveStories,
  dropdownMenuStories,
  resizablePanelStories,
  scrollAreaStories,
  sheetStories,
  tableStories,
  tooltipStories,
  searchComponentStories,
] = await Promise.all([
  import("#ui/components/card/card.stories"),
  import("#ui/components/dialog/dialog.stories"),
  import("#ui/primitives/card/card.stories"),
  import("#ui/primitives/dialog/dialog.stories"),
  import("#ui/primitives/dropdown-menu/dropdown-menu.stories"),
  import("#ui/primitives/resizable-panel/resizable-panel.stories"),
  import("#ui/primitives/scroll-area/scroll-area.stories"),
  import("#ui/primitives/sheet/sheet.stories"),
  import("#ui/primitives/table/table.stories"),
  import("#ui/primitives/tooltip/tooltip.stories"),
  import("#ui/components/search-component/search-component.stories"),
]);

type ModuleStories = Readonly<{ id: string; stories: Readonly<Record<string, ComponentType>> }>;
type CaseStory = Readonly<{ id: string; Story: ComponentType }>;

const moduleStories: readonly ModuleStories[] = [
  { id: "components/card", stories: composeStories(cardStories) },
  { id: "components/dialog", stories: composeStories(dialogStories) },
  { id: "primitives/card", stories: composeStories(cardPrimitiveStories) },
  { id: "primitives/dialog", stories: composeStories(dialogPrimitiveStories) },
  { id: "primitives/dropdown-menu", stories: composeStories(dropdownMenuStories) },
  { id: "primitives/resizable-panel", stories: composeStories(resizablePanelStories) },
  { id: "primitives/scroll-area", stories: composeStories(scrollAreaStories) },
  { id: "primitives/sheet", stories: composeStories(sheetStories) },
  { id: "primitives/table", stories: composeStories(tableStories) },
  { id: "primitives/tooltip", stories: composeStories(tooltipStories) },
  { id: "components/search-component", stories: composeStories(searchComponentStories) },
];

const cases: readonly CaseStory[] = moduleStories.flatMap((entry) =>
  Object.keys(entry.stories).flatMap((name) => {
    const Story = entry.stories[name];
    return Story === undefined ? [] : [{ id: `${entry.id}/${name}`, Story }];
  }),
);

// Triggers open overlays (dialog, sheet, menu, tooltip) so the content inside them renders too.
function openTriggers(container: HTMLElement): void {
  for (const button of container.querySelectorAll("button")) {
    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.click(button);
    fireEvent.focus(button);
  }
}

describe("story renders", () => {
  it.each(cases)("renders the $id story and its open overlays", ({ Story }: CaseStory) => {
    const { container } = render(<Story />);
    openTriggers(container);
    expect(container.innerHTML).not.toBe("");
  });
});
