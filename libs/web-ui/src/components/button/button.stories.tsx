import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchIcon, PlusIcon, TrashIcon } from "lucide-react";

import { Button } from "./button";

const XS_LABEL = "XS";
const SMALL_LABEL = "Small";
const LARGE_LABEL = "Large";
const ADD_ITEM_LABEL = "Add item";
const SEARCH_LABEL = "Search";
const DELETE_LABEL = "Delete";
const DEFAULT_LABEL = "Default";
const DESTRUCTIVE_LABEL = "Destructive";
const OUTLINE_LABEL = "Outline";
const SECONDARY_LABEL = "Secondary";
const GHOST_LABEL = "Ghost";
const LINK_LABEL = "Link";
const LINK_BUTTON_TEXT = "Link rendered as button";

const meta: Meta<typeof Button> = {
  title: "Feedback/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "destructive", "outline", "secondary", "ghost", "link", "teal", "sage"],
    },
    size: {
      control: "select",
      options: ["default", "xs", "sm", "lg", "xl", "icon", "icon-xs", "icon-sm", "icon-lg"],
    },
    disabled: { control: "boolean" },
    children: { control: "text" },
  },
  args: {
    children: "Button",
    variant: "default",
    size: "default",
    disabled: false,
  },
};

export default meta;

type Story = StoryObj<typeof Button>;

export const Default: Story = {};

export const Interactive: Story = {
  args: {
    children: "Click me",
    variant: "default",
    size: "default",
  },
};

export const VariantDefault: Story = {
  name: "Variant / Default",
  args: { variant: "default", children: "Default" },
};

export const VariantDestructive: Story = {
  name: "Variant / Destructive",
  args: { variant: "destructive", children: "Destructive" },
};

export const VariantOutline: Story = {
  name: "Variant / Outline",
  args: { variant: "outline", children: "Outline" },
};

export const VariantSecondary: Story = {
  name: "Variant / Secondary",
  args: { variant: "secondary", children: "Secondary" },
};

export const VariantGhost: Story = {
  name: "Variant / Ghost",
  args: { variant: "ghost", children: "Ghost" },
};

export const VariantLink: Story = {
  name: "Variant / Link",
  args: { variant: "link", children: "Link" },
};

export const AllVariants: Story = {
  name: "All Variants",
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button variant="default">{DEFAULT_LABEL}</Button>
      <Button variant="destructive">{DESTRUCTIVE_LABEL}</Button>
      <Button variant="outline">{OUTLINE_LABEL}</Button>
      <Button variant="secondary">{SECONDARY_LABEL}</Button>
      <Button variant="ghost">{GHOST_LABEL}</Button>
      <Button variant="link">{LINK_LABEL}</Button>
    </div>
  ),
};

export const SizeDefault: Story = {
  name: "Size / Default",
  args: { size: "default", children: "Default size" },
};

export const SizeXs: Story = {
  name: "Size / XS",
  args: { size: "xs", children: "Extra small" },
};

export const SizeSm: Story = {
  name: "Size / SM",
  args: { size: "sm", children: "Small" },
};

export const SizeLg: Story = {
  name: "Size / LG",
  args: { size: "lg", children: "Large" },
};

export const AllSizes: Story = {
  name: "All Sizes",
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="xs">{XS_LABEL}</Button>
      <Button size="sm">{SMALL_LABEL}</Button>
      <Button size="default">{DEFAULT_LABEL}</Button>
      <Button size="lg">{LARGE_LABEL}</Button>
    </div>
  ),
};

export const IconSizes: Story = {
  name: "Icon Sizes",
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="icon-xs" aria-label="Search extra small">
        <SearchIcon />
      </Button>
      <Button size="icon-sm" aria-label="Search small">
        <SearchIcon />
      </Button>
      <Button size="icon" aria-label="Search default">
        <SearchIcon />
      </Button>
      <Button size="icon-lg" aria-label="Search large">
        <SearchIcon />
      </Button>
    </div>
  ),
};

export const WithLeadingIcon: Story = {
  name: "With Leading Icon",
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button>
        <PlusIcon />
        {ADD_ITEM_LABEL}
      </Button>
      <Button variant="outline">
        <SearchIcon />
        {SEARCH_LABEL}
      </Button>
      <Button variant="destructive">
        <TrashIcon />
        {DELETE_LABEL}
      </Button>
    </div>
  ),
};

export const Disabled: Story = {
  args: { disabled: true, children: "Disabled" },
};

export const AllVariantsDisabled: Story = {
  name: "All Variants Disabled",
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button variant="default" disabled>
        {DEFAULT_LABEL}
      </Button>
      <Button variant="destructive" disabled>
        {DESTRUCTIVE_LABEL}
      </Button>
      <Button variant="outline" disabled>
        {OUTLINE_LABEL}
      </Button>
      <Button variant="secondary" disabled>
        {SECONDARY_LABEL}
      </Button>
      <Button variant="ghost" disabled>
        {GHOST_LABEL}
      </Button>
      <Button variant="link" disabled>
        {LINK_LABEL}
      </Button>
    </div>
  ),
};

export const VariantTeal: Story = {
  name: "Variant / Teal",
  args: { variant: "teal", children: "Teal" },
};

export const VariantSage: Story = {
  name: "Variant / Sage",
  args: { variant: "sage", children: "Sage" },
};

export const SizeXL: Story = {
  name: "Size / XL",
  args: { size: "xl", children: "Extra Large" },
};

export const AsChildLink: Story = {
  name: "AsChild (renders as <a>)",
  render: () => (
    <Button asChild>
      <a href="https://example.com/docs">{LINK_BUTTON_TEXT}</a>
    </Button>
  ),
};
