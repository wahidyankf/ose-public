import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Sheet, SheetClose, SheetTrigger, SheetContent, SheetFooter, SheetTitle } from "#ui/primitives/sheet";
import { SheetFixtureHeader } from "./sheet-fixture-header";

const SHEET_TRIGGER_LABEL = "Open";
const SHEET_TITLE = "Sheet Title";
const SHEET_DESCRIPTION = "Description";
const SHEET_FOOTER = "Footer";
const DISMISS_BUTTON_LABEL = "Dismiss";

const FIXTURE_TITLE_TEXT = "Title";

describe("Sheet primitive", () => {
  it("mounts trigger in the DOM", () => {
    render(
      <Sheet>
        <SheetTrigger>{SHEET_TRIGGER_LABEL}</SheetTrigger>
        <SheetContent>
          <SheetFixtureHeader title={SHEET_TITLE} />
        </SheetContent>
      </Sheet>,
    );
    expect(screen.getByText("Open")).toBeTruthy();
  });

  it("renders header, footer, title, and description with their data-slots when open", () => {
    render(
      <Sheet open>
        <SheetContent showCloseButton={false}>
          <SheetFixtureHeader title={FIXTURE_TITLE_TEXT} description={SHEET_DESCRIPTION} />
          <SheetFooter>{SHEET_FOOTER}</SheetFooter>
        </SheetContent>
      </Sheet>,
    );
    expect(screen.getByText("Title").dataset.slot ?? null).toBe("sheet-title");
    expect(screen.getByText("Description").dataset.slot ?? null).toBe("sheet-description");
    expect(screen.getByText("Footer").dataset.slot ?? null).toBe("sheet-footer");
  });

  it("renders the default close button when open", () => {
    render(
      <Sheet open>
        <SheetContent>
          <SheetTitle>{FIXTURE_TITLE_TEXT}</SheetTitle>
        </SheetContent>
      </Sheet>,
    );
    expect(screen.getByText("Close")).toBeTruthy();
  });

  it("renders SheetClose with data-slot", () => {
    render(
      <Sheet open>
        <SheetContent showCloseButton={false}>
          <SheetTitle>{FIXTURE_TITLE_TEXT}</SheetTitle>
          <SheetClose>{DISMISS_BUTTON_LABEL}</SheetClose>
        </SheetContent>
      </Sheet>,
    );
    expect(screen.getByText("Dismiss").dataset.slot ?? null).toBe("sheet-close");
  });
});
