import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";

const DEFAULT_LABEL = "Default";
const SECONDARY_LABEL = "Secondary";
const DESTRUCTIVE_LABEL = "Destructive";
const OUTLINE_LABEL = "Outline";
const GHOST_LABEL = "Ghost";
const LINK_LABEL = "Link";

const meta: Meta<typeof Badge> = {
  title: "Primitives/Badge",
  component: Badge,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "destructive", "outline", "ghost", "link"],
    },
  },
  args: {
    variant: "default",
    children: "Badge",
  },
};

export default meta;

type Story = StoryObj<typeof Badge>;

export const Default: Story = {};

export const AllVariants: Story = {
  name: "All Variants",
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge variant="default">{DEFAULT_LABEL}</Badge>
      <Badge variant="secondary">{SECONDARY_LABEL}</Badge>
      <Badge variant="destructive">{DESTRUCTIVE_LABEL}</Badge>
      <Badge variant="outline">{OUTLINE_LABEL}</Badge>
      <Badge variant="ghost">{GHOST_LABEL}</Badge>
      <Badge variant="link">{LINK_LABEL}</Badge>
    </div>
  ),
};

export const Interactive: Story = {
  args: {
    variant: "default",
    children: "Interactive Badge",
  },
};
