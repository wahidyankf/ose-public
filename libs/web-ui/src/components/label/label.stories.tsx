import type { Meta, StoryObj } from "@storybook/react-vite";

import { Input } from "#ui/components/input";
import { Label } from "./label";

const EMAIL_ADDRESS_LABEL = "Email address";
const DISABLED_FIELD_LABEL = "Disabled field";
const REQUIRED_NAME_LABEL_PREFIX = "Full name ";
const REQUIRED_FIELD_MARK = "*";
const INVALID_EMAIL_MESSAGE = "Please enter a valid email address.";
const NAME_LABEL = "Name";
const EMAIL_LABEL = "Email";
const PASSWORD_LABEL = "Password";

const meta: Meta<typeof Label> = {
  title: "Forms/Label",
  component: Label,
  tags: ["autodocs"],
  argTypes: {
    children: { control: "text" },
    htmlFor: { control: "text" },
  },
  args: {
    children: "Label text",
  },
};

export default meta;

type Story = StoryObj<typeof Label>;

export const Default: Story = {};

export const Interactive: Story = {
  args: {
    children: "Your label",
    htmlFor: "interactive-input",
  },
};

export const PairedWithInput: Story = {
  name: "Paired With Input",
  render: () => (
    <div className="grid w-80 gap-1.5">
      <Label htmlFor="email">{EMAIL_ADDRESS_LABEL}</Label>
      <Input id="email" type="email" placeholder="you@example.com" />
    </div>
  ),
};

export const PairedWithDisabledInput: Story = {
  name: "Paired With Disabled Input (peer-disabled)",
  render: () => (
    <div className="grid w-80 gap-1.5">
      <Label htmlFor="disabled-input">{DISABLED_FIELD_LABEL}</Label>
      <Input id="disabled-input" disabled placeholder="Cannot edit this field" />
    </div>
  ),
};

export const Required: Story = {
  name: "Required Field",
  render: () => (
    <div className="grid w-80 gap-1.5">
      <Label htmlFor="required-input">
        {REQUIRED_NAME_LABEL_PREFIX}
        <span className="text-destructive">{REQUIRED_FIELD_MARK}</span>
      </Label>
      <Input id="required-input" placeholder="John Doe" required />
    </div>
  ),
};

export const InvalidField: Story = {
  name: "Invalid Field",
  render: () => (
    <div className="grid w-80 gap-1.5">
      <Label htmlFor="invalid-input">{EMAIL_LABEL}</Label>
      <Input id="invalid-input" type="email" aria-invalid defaultValue="not-an-email" />
      <p className="text-xs text-destructive">{INVALID_EMAIL_MESSAGE}</p>
    </div>
  ),
};

export const FormGroup: Story = {
  name: "Form Group",
  render: () => (
    <div className="grid w-80 gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="form-name">{NAME_LABEL}</Label>
        <Input id="form-name" placeholder="John Doe" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="form-email">{EMAIL_LABEL}</Label>
        <Input id="form-email" type="email" placeholder="you@example.com" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="form-password">{PASSWORD_LABEL}</Label>
        <Input id="form-password" type="password" placeholder="••••••••" />
      </div>
    </div>
  ),
};
