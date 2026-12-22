import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";

import { Dialog, DialogClose, DialogContent, DialogTitle, DialogFooter, DialogTrigger } from "#ui/components/dialog";
import { DialogTestHeader } from "./dialog-test-header";

const DIALOG_TRIGGER_LABEL = "Open";
const DIALOG_FOOTER = "Footer";
const DISMISS_BUTTON_LABEL = "Dismiss";

const FIXTURE_TITLE_TEXT = "Title";

describe("Dialog", () => {
  it("renders trigger with data-slot", () => {
    render(
      <Dialog>
        <DialogTrigger>{DIALOG_TRIGGER_LABEL}</DialogTrigger>
      </Dialog>,
    );
    expect(screen.getByText("Open").dataset.slot ?? null).toBe("dialog-trigger");
  });

  it("renders open dialog content with data-slots", () => {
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
    expect(screen.getByText("Footer").closest("[data-slot='dialog-footer']")).toBeDefined();
  });

  it("renders close button by default", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>{FIXTURE_TITLE_TEXT}</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByText("Close")).toBeDefined();
  });

  it("hides close button when showCloseButton=false", () => {
    render(
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogTitle>{FIXTURE_TITLE_TEXT}</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.queryByText("Close")).toBeNull();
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
