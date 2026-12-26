import type { Meta, StoryObj } from "@storybook/react-vite";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
import { Button } from "#ui/primitives/button";
import {
  TooltipDemoBottomContent,
  TooltipDemoBottomTrigger,
  TooltipDemoRightContent,
  TooltipDemoRightTrigger,
  TooltipDemoLeftContent,
  TooltipDemoLeftTrigger,
  TooltipDemoTopContent,
  TooltipDemoTopTrigger,
} from "./tooltip-demo-parts";

const HOVER_ME_LABEL = "Hover me";
const THIS_IS_A_TOOLTIP_LABEL = "This is a tooltip";
const HOVER_FOR_OFFSET_TOOLTIP_LABEL = "Hover for offset tooltip";
const TOOLTIP_WITH_SIDE_OFFSET_LABEL = "Tooltip with side offset";

const meta: Meta<typeof Tooltip> = {
  title: "Primitives/Tooltip",
  component: Tooltip,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <TooltipProvider>
        <div className="flex items-center justify-center p-8">
          <Story />
        </div>
      </TooltipProvider>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Tooltip>;

export const Default: Story = {
  render: () => {
    const trigger = (
      <TooltipTrigger asChild>
        <Button variant="outline">{HOVER_ME_LABEL}</Button>
      </TooltipTrigger>
    );
    const tooltipContent = (
      <TooltipContent>
        <p>{THIS_IS_A_TOOLTIP_LABEL}</p>
      </TooltipContent>
    );
    return (
      <Tooltip>
        {trigger}
        {tooltipContent}
      </Tooltip>
    );
  },
};

export const WithOffset: Story = {
  name: "With Offset",
  render: () => {
    const trigger = (
      <TooltipTrigger asChild>
        <Button variant="outline">{HOVER_FOR_OFFSET_TOOLTIP_LABEL}</Button>
      </TooltipTrigger>
    );
    const tooltipContent = (
      <TooltipContent sideOffset={8}>
        <p>{TOOLTIP_WITH_SIDE_OFFSET_LABEL}</p>
      </TooltipContent>
    );
    return (
      <Tooltip>
        {trigger}
        {tooltipContent}
      </Tooltip>
    );
  },
};

export const AllSides: Story = {
  name: "All Sides",
  render: () => {
    const topTrigger = <TooltipDemoTopTrigger />;
    const topContent = <TooltipDemoTopContent />;
    const leftTrigger = <TooltipDemoLeftTrigger />;
    const leftContent = <TooltipDemoLeftContent />;
    const rightTrigger = <TooltipDemoRightTrigger />;
    const rightContent = <TooltipDemoRightContent />;
    const horizontalTooltips = (
      <div className="flex gap-8">
        <Tooltip>
          {leftTrigger}
          {leftContent}
        </Tooltip>
        <Tooltip>
          {rightTrigger}
          {rightContent}
        </Tooltip>
      </div>
    );
    const bottomTrigger = <TooltipDemoBottomTrigger />;
    const bottomContent = <TooltipDemoBottomContent />;
    return (
      <div className="flex flex-col items-center gap-4">
        <Tooltip>
          {topTrigger}
          {topContent}
        </Tooltip>
        {horizontalTooltips}
        <Tooltip>
          {bottomTrigger}
          {bottomContent}
        </Tooltip>
      </div>
    );
  },
};
