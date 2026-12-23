import type { Meta, StoryObj } from "@storybook/react-vite";

import { ScrollToTop } from "./scroll-to-top";

const SCROLL_BUTTON_EXPLANATION =
  "The ScrollToTop button appears after the user scrolls past the threshold. In this story the button is always rendered for demonstration purposes.";
const UP_ARROW_TEXT = "↑";
const SCROLL_INSTRUCTION = "Scroll down to see the button appear.";
const CONTENT_PARAGRAPH_PREFIX = "Content paragraph ";

const meta: Meta<typeof ScrollToTop> = {
  title: "Composites/ScrollToTop",
  component: ScrollToTop,
  tags: ["autodocs"],
  argTypes: {
    threshold: { control: "number" },
    className: { control: "text" },
    buttonClassName: { control: "text" },
  },
  args: {
    threshold: 300,
  },
};

export default meta;

type Story = StoryObj<typeof ScrollToTop>;

export const Default: Story = {
  render: () => (
    <div className="relative h-96 overflow-y-auto rounded-md border p-4">
      <p className="mb-4 text-sm text-muted-foreground">{SCROLL_BUTTON_EXPLANATION}</p>
      {/* Render a visible placeholder since the scroll event won't fire in a story */}
      <button
        type="button"
        className="fixed right-4 bottom-20 z-50 rounded-full bg-yellow-400 p-2 text-gray-900 shadow-lg transition-colors duration-300 hover:bg-yellow-300"
        aria-label="Scroll to top"
        onClick={() => {
          /* This visible placeholder has no page scroll handler. */
        }}
      >
        {UP_ARROW_TEXT}
      </button>
    </div>
  ),
};

export const WithScrollableContent: Story = {
  name: "With Scrollable Content",
  render: () => (
    <div style={{ height: "200px", overflow: "auto", border: "1px solid #ccc", padding: "1rem" }}>
      <p className="text-sm text-muted-foreground">{SCROLL_INSTRUCTION}</p>
      <ScrollToTop threshold={50} />
      {Array.from({ length: 20 }, (_, i) => (
        <p key={i} className="my-2 text-sm">
          {CONTENT_PARAGRAPH_PREFIX}
          {i + 1}
        </p>
      ))}
    </div>
  ),
};
