import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toggle } from "./toggle";

const meta = {
  title: "Input/Toggle",
  component: Toggle,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {
  args: {
    value: false,
    onChange: () => {
      /* The static story displays a fixed controlled value. */
    },
  },
};
export const On: Story = {
  args: {
    value: true,
    onChange: () => {
      /* The static story displays a fixed controlled value. */
    },
  },
};
export const WithLabel: Story = {
  args: {
    value: false,
    onChange: () => {
      /* The static story displays a fixed controlled value. */
    },
    label: "Enable notifications",
  },
};
export const Disabled: Story = {
  args: {
    value: false,
    onChange: () => {
      /* The static story displays a fixed controlled value. */
    },
    disabled: true,
  },
};
