import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./card";
import { Button } from "#ui/primitives/button";
import { CardActionEdit } from "./card-action-edit";

const CARD_TITLE_LABEL = "Card Title";
const CARD_DESCRIPTION = "Card description goes here.";
const CARD_BODY_TEXT = "Card content area with your main information.";
const ACTION_LABEL = "Action";
const CARD_WITH_ACTION_LABEL = "Card with Action";
const ACTION_CARD_DESCRIPTION = "A card demonstrating the action slot.";
const ACTION_CARD_BODY = "Content area for the card body.";
const SIMPLE_CARD_CONTENT = "A simple card with only content.";

const meta: Meta<typeof Card> = {
  title: "Primitives/Card",
  component: Card,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>{CARD_TITLE_LABEL}</CardTitle>
        <CardDescription>{CARD_DESCRIPTION}</CardDescription>
      </CardHeader>
      <CardContent>
        <p>{CARD_BODY_TEXT}</p>
      </CardContent>
      <CardFooter>
        <Button size="sm">{ACTION_LABEL}</Button>
      </CardFooter>
    </Card>
  ),
};

export const WithAction: Story = {
  name: "With Action",
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>{CARD_WITH_ACTION_LABEL}</CardTitle>
        <CardDescription>{ACTION_CARD_DESCRIPTION}</CardDescription>
        <CardActionEdit />
      </CardHeader>
      <CardContent>
        <p>{ACTION_CARD_BODY}</p>
      </CardContent>
    </Card>
  ),
};

export const Simple: Story = {
  render: () => (
    <Card className="w-80">
      <CardContent>
        <p>{SIMPLE_CARD_CONTENT}</p>
      </CardContent>
    </Card>
  ),
};
