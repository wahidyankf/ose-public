import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";

const DESTRUCTIVE_LABEL = "Destructive";
const OUTLINE_LABEL = "Outline";
const SECONDARY_LABEL = "Secondary";
const GHOST_LABEL = "Ghost";
const LINK_LABEL = "Link";
const EXTRA_SMALL_LABEL = "Extra Small";
const SMALL_LABEL = "Small";
const DEFAULT_LABEL = "Default";
const LARGE_LABEL = "Large";

const meta: Meta<typeof Button> = {
  title: "Primitives/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "destructive", "outline", "secondary", "ghost", "link"],
    },
    size: {
      control: "select",
      options: ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"],
    },
    disabled: { control: "boolean" },
  },
  args: {
    variant: "default",
    size: "default",
    children: "Button",
  },
};

export default meta;

type Story = StoryObj<typeof Button>;

export const Default: Story = {};

export const AllVariants: Story = {
  name: "All Variants",
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button variant="default">{DEFAULT_LABEL}</Button>
      <Button variant="destructive">{DESTRUCTIVE_LABEL}</Button>
      <Button variant="outline">{OUTLINE_LABEL}</Button>
      <Button variant="secondary">{SECONDARY_LABEL}</Button>
      <Button variant="ghost">{GHOST_LABEL}</Button>
      <Button variant="link">{LINK_LABEL}</Button>
    </div>
  ),
};

export const AllSizes: Story = {
  name: "All Sizes",
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="xs">{EXTRA_SMALL_LABEL}</Button>
      <Button size="sm">{SMALL_LABEL}</Button>
      <Button size="default">{DEFAULT_LABEL}</Button>
      <Button size="lg">{LARGE_LABEL}</Button>
    </div>
  ),
};

export const Disabled: Story = {
  args: {
    disabled: true,
    children: "Disabled Button",
  },
};

export const Interactive: Story = {
  args: {
    variant: "default",
    size: "default",
    children: "Click me",
  },
};
