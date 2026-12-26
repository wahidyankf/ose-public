import type { Meta, StoryObj } from "@storybook/react-vite";
import { HuePicker } from "./hue-picker";

const meta = {
  title: "Foundation/HuePicker",
  component: HuePicker,
  parameters: { layout: "centered" },
} satisfies Meta<typeof HuePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    value: "teal",
    onChange: () => {
      /* The story displays a fixed controlled hue. */
    },
  },
};

export const SageSelected: Story = {
  args: {
    value: "sage",
    onChange: () => {
      /* The story displays a fixed controlled hue. */
    },
  },
};
