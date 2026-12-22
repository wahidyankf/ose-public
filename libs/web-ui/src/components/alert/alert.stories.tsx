import type { Meta, StoryObj } from "@storybook/react-vite";
import { AlertCircle, CheckCircle } from "lucide-react";

import { Alert, AlertTitle, AlertDescription } from "./alert";

const HEADS_UP_LABEL = "Heads up!";
const HEADS_UP_MESSAGE = "You can add components to your app using the cli.";
const ALERT_TITLE_LABEL = "Alert title";
const ALERT_DESCRIPTION = "Alert description goes here with more details about the message.";
const DEFAULT_ALERT_LABEL = "Default alert";
const DEFAULT_ALERT_MESSAGE = "This is a default informational alert message.";
const SESSION_EXPIRED_MESSAGE = "Your session has expired. Please log in again.";
const SAVED_CHANGES_MESSAGE = "Your changes have been saved successfully.";
const ERROR_LABEL = "Error";
const RETRY_LATER_MESSAGE = "Something went wrong. Please try again later.";
const SIMPLE_NOTIFICATION_LABEL = "Simple notification";
const BRIEF_NOTIFICATION_MESSAGE = "A brief message without a title.";
const SUCCESS_LABEL = "Success";
const SUCCESS_MESSAGE = "Operation completed successfully.";
const WARNING_LABEL = "Warning";
const WARNING_MESSAGE = "Proceed with caution — this action may have consequences.";
const INFO_LABEL = "Info";
const INFO_MESSAGE = "Here is some useful information for you.";
const DEFAULT_LABEL = "Default";
const DEFAULT_INFORMATION_MESSAGE = "Informational message for the user.";
const DESTRUCTIVE_LABEL = "Destructive";
const RETRY_MESSAGE = "Something went wrong. Please try again.";

const meta: Meta<typeof Alert> = {
  title: "Feedback/Alert",
  component: Alert,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "destructive", "success", "warning", "info"],
    },
  },
  args: {
    variant: "default",
  },
};

export default meta;

type Story = StoryObj<typeof Alert>;

export const Default: Story = {
  render: ({ variant }) => (
    <Alert variant={variant}>
      <AlertTitle>{HEADS_UP_LABEL}</AlertTitle>
      <AlertDescription>{HEADS_UP_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const Interactive: Story = {
  render: ({ variant }) => (
    <Alert variant={variant}>
      <AlertTitle>{ALERT_TITLE_LABEL}</AlertTitle>
      <AlertDescription>{ALERT_DESCRIPTION}</AlertDescription>
    </Alert>
  ),
};

export const VariantDefault: Story = {
  name: "Variant / Default",
  render: () => (
    <Alert variant="default">
      <AlertTitle>{DEFAULT_ALERT_LABEL}</AlertTitle>
      <AlertDescription>{DEFAULT_ALERT_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const VariantDestructive: Story = {
  name: "Variant / Destructive",
  render: () => (
    <Alert variant="destructive">
      <AlertTitle>{ERROR_LABEL}</AlertTitle>
      <AlertDescription>{SESSION_EXPIRED_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const WithIconDefault: Story = {
  name: "With Icon / Default",
  render: () => (
    <Alert variant="default">
      <CheckCircle />
      <AlertTitle>{SUCCESS_LABEL}</AlertTitle>
      <AlertDescription>{SAVED_CHANGES_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const WithIconDestructive: Story = {
  name: "With Icon / Destructive",
  render: () => (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>{ERROR_LABEL}</AlertTitle>
      <AlertDescription>{RETRY_LATER_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const TitleOnly: Story = {
  name: "Title Only",
  render: () => (
    <Alert>
      <AlertTitle>{SIMPLE_NOTIFICATION_LABEL}</AlertTitle>
    </Alert>
  ),
};

export const DescriptionOnly: Story = {
  name: "Description Only",
  render: () => (
    <Alert>
      <AlertDescription>{BRIEF_NOTIFICATION_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const VariantSuccess: Story = {
  name: "Variant / Success",
  render: () => (
    <Alert variant="success">
      <CheckCircle />
      <AlertTitle>{SUCCESS_LABEL}</AlertTitle>
      <AlertDescription>{SUCCESS_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const VariantWarning: Story = {
  name: "Variant / Warning",
  render: () => (
    <Alert variant="warning">
      <AlertCircle />
      <AlertTitle>{WARNING_LABEL}</AlertTitle>
      <AlertDescription>{WARNING_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const VariantInfo: Story = {
  name: "Variant / Info",
  render: () => (
    <Alert variant="info">
      <AlertTitle>{INFO_LABEL}</AlertTitle>
      <AlertDescription>{INFO_MESSAGE}</AlertDescription>
    </Alert>
  ),
};

export const AllVariants: Story = {
  name: "All Variants",
  render: () => (
    <div className="flex flex-col gap-4">
      <Alert variant="default">
        <CheckCircle />
        <AlertTitle>{DEFAULT_LABEL}</AlertTitle>
        <AlertDescription>{DEFAULT_INFORMATION_MESSAGE}</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>{DESTRUCTIVE_LABEL}</AlertTitle>
        <AlertDescription>{RETRY_MESSAGE}</AlertDescription>
      </Alert>
    </div>
  ),
};
