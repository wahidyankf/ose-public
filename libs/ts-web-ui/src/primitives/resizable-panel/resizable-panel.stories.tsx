import type { Meta, StoryObj } from "@storybook/react-vite";

import { ResizablePanel } from "./resizable-panel";
import { ResizableStoryWidthInstructions } from "./resizable-story-width-instructions";
import { ResizableStoryDefaultContent } from "./resizable-story-default-content";
import { ResizableStoryOverflowContent } from "./resizable-story-overflow-content";
import { ResizableStoryResizeInstructions } from "./resizable-story-resize-instructions";

const meta: Meta<typeof ResizablePanel> = {
  title: "Primitives/ResizablePanel",
  component: ResizablePanel,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof ResizablePanel>;

export const Default: Story = {
  render: () => {
    const resizeInstructions = <ResizableStoryResizeInstructions />;
    return (
      <div className="flex h-64 border border-border">
        <ResizablePanel storageKey="storybook-resizable-panel-default" defaultWidth={250} viewportPx={1000}>
          <ResizableStoryDefaultContent />
        </ResizablePanel>
        {resizeInstructions}
      </div>
    );
  },
};

export const NarrowContentOverflow: Story = {
  name: "Narrow Content (Overflow)",
  render: () => {
    const widthInstructions = <ResizableStoryWidthInstructions />;
    return (
      <div className="flex h-64 border border-border">
        <ResizablePanel storageKey="storybook-resizable-panel-overflow" defaultWidth={150} viewportPx={1000}>
          <ResizableStoryOverflowContent />
        </ResizablePanel>
        {widthInstructions}
      </div>
    );
  },
};
