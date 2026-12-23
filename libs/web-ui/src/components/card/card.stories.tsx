import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "#ui/components/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";
import { CardStoryEmailField } from "./card-story-email-field";
import { CardStoryNameField } from "./card-story-name-field";

const CARD_TITLE_LABEL = "Card title";
const CARD_DESCRIPTION = "Card description providing additional context.";
const CARD_BODY_TEXT = "Card body content goes here.";
const ACTION_LABEL = "Action";
const HEADER_ONLY_CARD_LABEL = "Header only card";
const HEADER_ONLY_DESCRIPTION = "A card showing just the header section.";
const CONTENT_ONLY_TEXT = "A card with only content and no header or footer.";
const NO_FOOTER_CARD_LABEL = "No footer card";
const NO_FOOTER_DESCRIPTION = "This card does not have a footer section.";
const NO_FOOTER_TEXT = "Content without an action footer.";
const MULTIPLE_ACTIONS_LABEL = "Multiple actions";
const MULTIPLE_ACTIONS_DESCRIPTION = "Card with primary and secondary actions in the footer.";
const REVIEW_TEXT = "Review the details before proceeding.";
const CANCEL_LABEL = "Cancel";
const CONFIRM_LABEL = "Confirm";
const CREATE_ACCOUNT_DESCRIPTION = "Enter your information to create a new account.";
const CREATE_ACCOUNT_LABEL = "Create account";
const TITLE_ONLY_LABEL = "Title without description";
const TITLE_ONLY_CONTENT = "Card content when there is no description.";

const meta: Meta<typeof Card> = {
  title: "Layout/Card",
  component: Card,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>{CARD_TITLE_LABEL}</CardTitle>
        <CardDescription>{CARD_DESCRIPTION}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{CARD_BODY_TEXT}</p>
      </CardContent>
      <CardFooter>
        <Button variant="outline" className="w-full">
          {ACTION_LABEL}
        </Button>
      </CardFooter>
    </Card>
  ),
};

export const HeaderOnly: Story = {
  name: "Header Only",
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>{HEADER_ONLY_CARD_LABEL}</CardTitle>
        <CardDescription>{HEADER_ONLY_DESCRIPTION}</CardDescription>
      </CardHeader>
    </Card>
  ),
};

export const ContentOnly: Story = {
  name: "Content Only",
  render: () => (
    <Card>
      <CardContent className="pt-6">
        <p className="text-sm text-muted-foreground">{CONTENT_ONLY_TEXT}</p>
      </CardContent>
    </Card>
  ),
};

export const WithoutFooter: Story = {
  name: "Without Footer",
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>{NO_FOOTER_CARD_LABEL}</CardTitle>
        <CardDescription>{NO_FOOTER_DESCRIPTION}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{NO_FOOTER_TEXT}</p>
      </CardContent>
    </Card>
  ),
};

export const WithMultipleActions: Story = {
  name: "With Multiple Actions",
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>{MULTIPLE_ACTIONS_LABEL}</CardTitle>
        <CardDescription>{MULTIPLE_ACTIONS_DESCRIPTION}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{REVIEW_TEXT}</p>
      </CardContent>
      <CardFooter className="gap-2">
        <Button variant="outline" className="flex-1">
          {CANCEL_LABEL}
        </Button>
        <Button className="flex-1">{CONFIRM_LABEL}</Button>
      </CardFooter>
    </Card>
  ),
};

export const AsFormCard: Story = {
  name: "As Form Card",
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>{CREATE_ACCOUNT_LABEL}</CardTitle>
        <CardDescription>{CREATE_ACCOUNT_DESCRIPTION}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <CardStoryNameField />
        <CardStoryEmailField />
      </CardContent>
      <CardFooter>
        <Button className="w-full">{CREATE_ACCOUNT_LABEL}</Button>
      </CardFooter>
    </Card>
  ),
};

export const TitleOnly: Story = {
  name: "Title Without Description",
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>{TITLE_ONLY_LABEL}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{TITLE_ONLY_CONTENT}</p>
      </CardContent>
    </Card>
  ),
};
