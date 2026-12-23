import type { Meta, StoryObj } from "@storybook/react-vite";

import { Separator } from "./separator";

const SECTION_TITLE_LABEL = "Section Title";
const SECTION_DESCRIPTION = "Section description text.";
const ITEM_ONE_LABEL = "Item One";
const ITEM_TWO_LABEL = "Item Two";
const ITEM_THREE_LABEL = "Item Three";
const ABOVE_SEPARATOR_LABEL = "Above separator";
const BELOW_SEPARATOR_LABEL = "Below separator";
const LEFT_LABEL = "Left";
const RIGHT_LABEL = "Right";

const meta: Meta<typeof Separator> = {
  title: "Primitives/Separator",
  component: Separator,
  tags: ["autodocs"],
  argTypes: {
    orientation: {
      control: "select",
      options: ["horizontal", "vertical"],
    },
    decorative: { control: "boolean" },
  },
  args: {
    orientation: "horizontal",
    decorative: true,
  },
};

export default meta;

type Story = StoryObj<typeof Separator>;

export const Default: Story = {
  render: () => (
    <div className="w-64">
      <div className="space-y-1">
        <h4 className="text-sm leading-none font-medium">{SECTION_TITLE_LABEL}</h4>
        <p className="text-sm text-muted-foreground">{SECTION_DESCRIPTION}</p>
      </div>
      <Separator className="my-4" />
      <div className="flex h-5 items-center space-x-4 text-sm">
        <div>{ITEM_ONE_LABEL}</div>
        <Separator orientation="vertical" />
        <div>{ITEM_TWO_LABEL}</div>
        <Separator orientation="vertical" />
        <div>{ITEM_THREE_LABEL}</div>
      </div>
    </div>
  ),
};

export const Horizontal: Story = {
  render: () => (
    <div className="w-64">
      <p className="text-sm">{ABOVE_SEPARATOR_LABEL}</p>
      <Separator className="my-2" />
      <p className="text-sm">{BELOW_SEPARATOR_LABEL}</p>
    </div>
  ),
};

export const Vertical: Story = {
  render: () => (
    <div className="flex h-8 items-center gap-2 text-sm">
      <span>{LEFT_LABEL}</span>
      <Separator orientation="vertical" />
      <span>{RIGHT_LABEL}</span>
    </div>
  ),
};
