import type { Meta, StoryObj } from "@storybook/react-vite";
import { Sheet } from "./sheet";

const SHEET_CONTENT = "Sheet content goes here.";
const PARAGRAPH_PREFIX = "Paragraph ";
const PARAGRAPH_SUFFIX = ": Lorem ipsum dolor sit amet.";
const PARAGRAPH_COUNT = 8;
const PARAGRAPH_NUMBERS = Array.from({ length: PARAGRAPH_COUNT }, (_value, index) => index + 1);

const meta = {
  title: "Feedback/Sheet",
  component: Sheet,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithTitle: Story = {
  args: {
    title: "Settings",
    onClose: () => {
      /* The static story keeps the sheet open. */
    },
    children: <p>{SHEET_CONTENT}</p>,
  },
};

export const LongContent: Story = {
  args: {
    title: "Long Content Sheet",
    onClose: () => {
      /* The static story keeps the sheet open. */
    },
    children: (
      <div>
        {PARAGRAPH_NUMBERS.map((number) => (
          <p key={number}>
            {PARAGRAPH_PREFIX}
            {number}
            {PARAGRAPH_SUFFIX}
          </p>
        ))}
      </div>
    ),
  },
};
