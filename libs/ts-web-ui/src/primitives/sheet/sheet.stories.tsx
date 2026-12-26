import type { Meta, StoryObj } from "@storybook/react-vite";

import { Sheet, SheetContent } from "./sheet";
import {
  SheetStoryHeader4,
  SheetStoryTrigger4,
  SheetStoryHeader3,
  SheetStoryTrigger3,
  SheetStoryBodyText2,
  SheetStoryHeader2,
  SheetStoryTrigger2,
  SheetStoryFooter,
  SheetStoryBodyText,
  SheetStoryHeader,
  SheetStoryTrigger,
} from "./sheet-story-parts";

const meta: Meta<typeof Sheet> = {
  title: "Primitives/Sheet",
  component: Sheet,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Sheet>;

export const Default: Story = {
  render: () => {
    const trigger = <SheetStoryTrigger />;
    const header = <SheetStoryHeader />;
    const bodyText = <SheetStoryBodyText />;
    const footer = <SheetStoryFooter />;
    return (
      <Sheet>
        {trigger}
        <SheetContent>
          {header}
          {bodyText}
          {footer}
        </SheetContent>
      </Sheet>
    );
  },
};

export const LeftSide: Story = {
  name: "Left Side",
  render: () => {
    const trigger = <SheetStoryTrigger2 />;
    const header = <SheetStoryHeader2 />;
    const bodyText = <SheetStoryBodyText2 />;
    return (
      <Sheet>
        {trigger}
        <SheetContent side="left">
          {header}
          {bodyText}
        </SheetContent>
      </Sheet>
    );
  },
};

export const TopSide: Story = {
  name: "Top Side",
  render: () => {
    const trigger = <SheetStoryTrigger3 />;
    const header = <SheetStoryHeader3 />;
    return (
      <Sheet>
        {trigger}
        <SheetContent side="top">{header}</SheetContent>
      </Sheet>
    );
  },
};

export const BottomSide: Story = {
  name: "Bottom Side",
  render: () => {
    const trigger = <SheetStoryTrigger4 />;
    const header = <SheetStoryHeader4 />;
    return (
      <Sheet>
        {trigger}
        <SheetContent side="bottom">{header}</SheetContent>
      </Sheet>
    );
  },
};
