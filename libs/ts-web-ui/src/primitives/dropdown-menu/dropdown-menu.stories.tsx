import type { Meta, StoryObj } from "@storybook/react-vite";
import { DropdownMenu } from "./dropdown-menu";
import { DropdownStoryAccountMenuContent } from "./dropdown-story-account-menu-content";
import { DropdownStoryMenuContent, DropdownStoryTrigger, DropdownStoryTrigger2 } from "./dropdown-story-parts";

const meta: Meta<typeof DropdownMenu> = {
  title: "Primitives/DropdownMenu",
  component: DropdownMenu,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof DropdownMenu>;

export const Default: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownStoryTrigger />
      <DropdownStoryAccountMenuContent />
    </DropdownMenu>
  ),
};

export const Simple: Story = {
  render: () => {
    const trigger = <DropdownStoryTrigger2 />;
    const menuContent = <DropdownStoryMenuContent />;
    return (
      <DropdownMenu>
        {trigger}
        {menuContent}
      </DropdownMenu>
    );
  },
};
