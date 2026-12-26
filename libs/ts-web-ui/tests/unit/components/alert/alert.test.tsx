import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, it, expect } from "vitest";

import { Alert, AlertTitle, AlertDescription } from "#ui/components/alert";

const ALERT_CONTENT = "Alert content";
const ERROR_TITLE = "Error";
const ALERT_TITLE = "Title";
const ALERT_DESCRIPTION = "Description";
const ALERT_MESSAGE = "Something happened";
const SUCCESS_MESSAGE = "Operation completed successfully.";
const WARNING_MESSAGE = "Proceed with caution.";
const INFORMATION_MESSAGE = "Here is some useful information.";

const FIXTURE_WARNING_TEXT = "Warning";
const FIXTURE_SUCCESS_TEXT = "Success";
const FIXTURE_INFO_TEXT = "Info";

describe("Alert", () => {
  it("renders with role=alert and data-slot", () => {
    render(<Alert>{ALERT_CONTENT}</Alert>);
    const alert = screen.getByRole("alert");
    expect(alert).toBeDefined();
    expect(alert.dataset.slot ?? null).toBe("alert");
  });

  it("renders destructive variant", () => {
    render(<Alert variant="destructive">{ERROR_TITLE}</Alert>);
    expect(screen.getByRole("alert").className).toContain("text-destructive");
  });

  it("renders title and description with data-slot", () => {
    render(
      <Alert>
        <AlertTitle>{ALERT_TITLE}</AlertTitle>
        <AlertDescription>{ALERT_DESCRIPTION}</AlertDescription>
      </Alert>,
    );
    const title = screen.getByText("Title");
    const desc = screen.getByText("Description");
    expect(title.dataset.slot ?? null).toBe("alert-title");
    expect(desc.dataset.slot ?? null).toBe("alert-description");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Alert>
        <AlertTitle>{FIXTURE_WARNING_TEXT}</AlertTitle>
        <AlertDescription>{ALERT_MESSAGE}</AlertDescription>
      </Alert>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders success variant with data-variant="success"', () => {
    render(<Alert variant="success">{FIXTURE_SUCCESS_TEXT}</Alert>);
    expect(screen.getByRole("alert").dataset.variant ?? null).toBe("success");
  });

  it('renders warning variant with data-variant="warning"', () => {
    render(<Alert variant="warning">{FIXTURE_WARNING_TEXT}</Alert>);
    expect(screen.getByRole("alert").dataset.variant ?? null).toBe("warning");
  });

  it('renders info variant with data-variant="info"', () => {
    render(<Alert variant="info">{FIXTURE_INFO_TEXT}</Alert>);
    expect(screen.getByRole("alert").dataset.variant ?? null).toBe("info");
  });

  it("has no accessibility violations for success variant", async () => {
    const { container } = render(
      <Alert variant="success">
        <AlertTitle>{FIXTURE_SUCCESS_TEXT}</AlertTitle>
        <AlertDescription>{SUCCESS_MESSAGE}</AlertDescription>
      </Alert>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("has no accessibility violations for warning variant", async () => {
    const { container } = render(
      <Alert variant="warning">
        <AlertTitle>{FIXTURE_WARNING_TEXT}</AlertTitle>
        <AlertDescription>{WARNING_MESSAGE}</AlertDescription>
      </Alert>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("has no accessibility violations for info variant", async () => {
    const { container } = render(
      <Alert variant="info">
        <AlertTitle>{FIXTURE_INFO_TEXT}</AlertTitle>
        <AlertDescription>{INFORMATION_MESSAGE}</AlertDescription>
      </Alert>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
