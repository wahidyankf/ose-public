import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppHeader } from "./app-header";
import { Button } from "#ui/components/button";

const EDIT_LABEL = "Edit";

const meta = {
  title: "Navigation/AppHeader",
  component: AppHeader,
  parameters: { layout: "padded" },
} satisfies Meta<typeof AppHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithBack: Story = {
  args: {
    title: "Workout Details",
    onBack: () => {
      /* The static story displays the back control without a navigation target. */
    },
  },
};
export const WithoutBack: Story = { args: { title: "Home" } };
export const WithSubtitle: Story = {
  args: {
    title: "Workouts",
    subtitle: "Today · 3 sessions",
    onBack: () => {
      /* The static story displays the back control without a navigation target. */
    },
  },
};
export const WithTrailing: Story = {
  args: {
    title: "Profile",
    onBack: () => {
      /* The static story displays the back control without a navigation target. */
    },
    trailing: (
      <Button variant="ghost" size="sm">
        {EDIT_LABEL}
      </Button>
    ),
  },
};
