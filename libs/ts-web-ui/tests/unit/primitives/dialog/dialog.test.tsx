import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Dialog, DialogClose, DialogTrigger, DialogContent, DialogFooter, DialogTitle } from "#ui/primitives/dialog";
import { DialogTestHeader } from "./dialog-test-header";

const DIALOG_TRIGGER_LABEL = "Open Dialog";
const DIALOG_TITLE = "Dialog Title";
const DIALOG_FOOTER = "Footer";
const DISMISS_BUTTON_LABEL = "Dismiss";

const FIXTURE_TITLE_TEXT = "Title";

describe("Dialog primitive", () => {
  it("mounts trigger in the DOM", () => {
    render(
      <Dialog>
        <DialogTrigger>{DIALOG_TRIGGER_LABEL}</DialogTrigger>
        <DialogContent>
          <DialogTitle>{DIALOG_TITLE}</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByText("Open Dialog")).toBeTruthy();
  });

  it("renders header, footer, title, and description with their data-slots when open", () => {
    render(
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogTestHeader />
          <DialogFooter>{DIALOG_FOOTER}</DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByText("Title").dataset.slot ?? null).toBe("dialog-title");
    expect(screen.getByText("Description").dataset.slot ?? null).toBe("dialog-description");
    expect(screen.getByText("Footer").dataset.slot ?? null).toBe("dialog-footer");
  });

  it("renders the default close button when open", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>{FIXTURE_TITLE_TEXT}</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByText("Close")).toBeTruthy();
  });

  it("renders DialogClose with data-slot", () => {
    render(
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogTitle>{FIXTURE_TITLE_TEXT}</DialogTitle>
          <DialogClose>{DISMISS_BUTTON_LABEL}</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByText("Dismiss").dataset.slot ?? null).toBe("dialog-close");
  });
});
