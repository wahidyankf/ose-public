import type { Meta, StoryObj } from "@storybook/react-vite";

import { Dialog, DialogContent, DialogTrigger } from "./dialog";
import { Button } from "#ui/primitives/button";
import { NoCloseDialogFooter } from "./no-close-dialog-footer";
import { NoCloseDialogHeader } from "./no-close-dialog-header";
import { DefaultDialogFooter } from "./default-dialog-footer";
import { DefaultDialogHeader } from "./default-dialog-header";

const OPEN_DIALOG_LABEL = "Open Dialog";
const DIALOG_BODY_TEXT = "Dialog body content goes here.";
const OPEN_WITHOUT_CLOSE_LABEL = "Open Dialog (no close button)";

const meta: Meta<typeof Dialog> = {
  title: "Primitives/Dialog",
  component: Dialog,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Dialog>;

export const Default: Story = {
  render: () => {
    const trigger = (
      <DialogTrigger asChild>
        <Button variant="outline">{OPEN_DIALOG_LABEL}</Button>
      </DialogTrigger>
    );
    const header = <DefaultDialogHeader />;
    const footer = <DefaultDialogFooter />;
    const content = (
      <DialogContent>
        {header}
        <p className="text-sm text-muted-foreground">{DIALOG_BODY_TEXT}</p>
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

export const WithoutCloseButton: Story = {
  name: "Without Close Button",
  render: () => {
    const trigger = (
      <DialogTrigger asChild>
        <Button variant="outline">{OPEN_WITHOUT_CLOSE_LABEL}</Button>
      </DialogTrigger>
    );
    const header = <NoCloseDialogHeader />;
    const footer = <NoCloseDialogFooter />;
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
