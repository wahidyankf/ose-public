import type { Meta, StoryObj } from "@storybook/react-vite";

import { Dialog, DialogContent } from "./dialog";
import {
  DialogStoryFooter5,
  DialogStoryTermsText,
  DialogStoryHeader5,
  DialogStoryTrigger5,
  DialogStoryFooter4,
  DialogStoryEmailField,
  DialogStoryNameField,
  DialogStoryHeader4,
  DialogStoryTrigger4,
  DialogStoryFooter3,
  DialogStoryHeader3,
  DialogStoryTrigger3,
  DialogStoryFooter2,
  DialogStoryHeader2,
  DialogStoryTrigger2,
  DialogStoryFooter,
  DialogStoryHeader,
  DialogStoryTrigger,
} from "./dialog-story-parts";

const DIALOG_BODY_TEXT = "Dialog body content goes here.";

const meta: Meta<typeof Dialog> = {
  title: "Overlay/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
};

export default meta;

type Story = StoryObj<typeof Dialog>;

export const Default: Story = {
  render: () => {
    const trigger = <DialogStoryTrigger />;
    const header = <DialogStoryHeader />;
    const footer = <DialogStoryFooter />;
    const content = (
      <DialogContent>
        {header}
        <p className="text-sm">{DIALOG_BODY_TEXT}</p>
        {footer}
      </DialogContent>
    );
    return (
      <Dialog>
        {trigger}
        {content}
      </Dialog>
    );
  },
};

export const WithConfirmAction: Story = {
  name: "With Confirm Action",
  render: () => {
    const trigger = <DialogStoryTrigger2 />;
    const header = <DialogStoryHeader2 />;
    const footer = <DialogStoryFooter2 />;
    return (
      <Dialog>
        {trigger}
        <DialogContent>
          {header}
          {footer}
        </DialogContent>
      </Dialog>
    );
  },
};

export const WithoutCloseButton: Story = {
  name: "Without Close Button",
  render: () => {
    const trigger = <DialogStoryTrigger3 />;
    const header = <DialogStoryHeader3 />;
    const footer = <DialogStoryFooter3 />;
    return (
      <Dialog>
        {trigger}
        <DialogContent showCloseButton={false}>
          {header}
          {footer}
        </DialogContent>
      </Dialog>
    );
  },
};

export const FormDialog: Story = {
  name: "Form Dialog",
  render: () => {
    const trigger = <DialogStoryTrigger4 />;
    const header = <DialogStoryHeader4 />;
    const nameField = <DialogStoryNameField />;
    const emailField = <DialogStoryEmailField />;
    const footer = <DialogStoryFooter4 />;
    const content = (
      <DialogContent>
        {header}
        <div className="grid gap-4 py-2">
          {nameField}
          {emailField}
        </div>
        {footer}
      </DialogContent>
    );
    return (
      <Dialog>
        {trigger}
        {content}
      </Dialog>
    );
  },
};

export const LongContent: Story = {
  name: "Long Content",
  render: () => {
    const trigger = <DialogStoryTrigger5 />;
    const header = <DialogStoryHeader5 />;
    const termsText = <DialogStoryTermsText />;
    const footer = <DialogStoryFooter5 />;
    return (
      <Dialog>
        {trigger}
        <DialogContent>
          {header}
          {termsText}
          {footer}
        </DialogContent>
      </Dialog>
    );
  },
};
