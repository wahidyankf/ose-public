import type { Meta, StoryObj } from "@storybook/react-vite";

import { BddHarness } from "./bdd-harness/bdd-harness";

const meta = {
  title: "Verification/BddHarness",
  component: BddHarness,
  parameters: { layout: "padded" },
} satisfies Meta<typeof BddHarness>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
