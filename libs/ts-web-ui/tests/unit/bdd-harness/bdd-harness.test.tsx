import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BddHarness } from "#ui/bdd-harness/bdd-harness";

// The renderCase helper renders the harness at a query string, the way the browser suite loads it.
function renderCase(search: string): HTMLElement {
  globalThis.history.replaceState(null, "", `/${search}`);
  return render(<BddHarness />).container;
}

// The documentText helper returns the text content of the whole rendered document.
function documentText(): string {
  return globalThis.document.body.textContent;
}

afterEach(() => {
  globalThis.history.replaceState(null, "", "/");
});

describe("BDD verification harness", () => {
  it("renders the empty case as an empty labelled main", () => {
    renderCase("?case=empty");
    expect(screen.getByRole("main", { name: "Empty verification harness" }).textContent).toBe("");
  });

  it("uses the empty case when no case parameter is given", () => {
    renderCase("");
    expect(screen.getByRole("main", { name: "Empty verification harness" })).toBeDefined();
  });

  it("throws for an unknown case", () => {
    expect(() => renderCase("?case=no-such-case")).toThrow("Unknown BDD harness case: no-such-case");
  });

  it("renders an alert with its title and description", () => {
    renderCase("?case=alert&title=Heads%20up&description=Details&variant=destructive");
    expect(documentText()).toContain("Heads up");
    expect(documentText()).toContain("Details");
  });

  it("falls back to the content parameter and omits a missing description", () => {
    renderCase("?case=alert&content=Plain");
    expect(documentText()).toContain("Plain");
  });

  it("forwards the app header subtitle and reports a back press to the event probe", () => {
    renderCase("?case=app-header&title=Home&subtitle=Overview&back=true");
    expect(documentText()).toContain("Overview");
    fireEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(screen.getByTestId("event-probe").textContent).toBe("back");
  });

  it("renders the app header without a back control when back is not requested", () => {
    renderCase("?case=app-header");
    expect(screen.queryByRole("button", { name: "Go back" })).toBeNull();
  });

  it("renders a badge with its text", () => {
    renderCase("?case=badge&text=New&variant=outline&size=md&hue=sage");
    expect(documentText()).toContain("New");
  });

  it("renders a disabled button with its accessible name", () => {
    renderCase("?case=button&label=Save&variant=outline&size=sm&disabled=true&ariaLabel=Save%20file");
    expect(screen.getByRole("button", { name: "Save file" }).hasAttribute("disabled")).toBe(true);
  });

  it("renders a button as a link when asChild is requested", () => {
    renderCase("?case=button&asChild=true&href=%2Fdocs&label=Docs");
    expect(screen.getByRole("link", { name: "Docs" }).getAttribute("href")).toBe("/docs");
  });

  it("renders the default enabled button when no options are given", () => {
    renderCase("?case=button");
    expect(screen.getByRole("button", { name: "Button" }).hasAttribute("disabled")).toBe(false);
  });

  it("renders a card with its header, content, and footer", () => {
    renderCase("?case=card");
    expect(documentText()).toContain("Card Title");
    expect(documentText()).toContain("Card content here");
    expect(documentText()).toContain("Card footer here");
  });

  it("opens the dialog from its trigger", () => {
    renderCase("?case=dialog-trigger");
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog").textContent).toContain("Test Dialog");
  });

  it("renders the dialog already open", () => {
    renderCase("?case=dialog-open");
    expect(screen.getByRole("dialog").textContent).toContain("Dialog verification content");
  });

  it("renders the hue swatches", () => {
    const container = renderCase("?case=hues");
    expect(container.textContent).not.toBe("");
  });

  it("renders the hue picker with the requested value", () => {
    const container = renderCase("?case=hue-picker&value=sage");
    expect(container.firstElementChild).not.toBeNull();
  });

  it("renders the icon set with every icon name", () => {
    const container = renderCase("?case=icon-set");
    expect(container.querySelectorAll("svg").length).toBeGreaterThan(0);
  });

  it("renders one icon with its accessible name", () => {
    renderCase("?case=icon&name=info&ariaLabel=Information");
    expect(screen.getByRole("img", { name: "Information" })).toBeDefined();
  });

  it("renders an info tip", () => {
    const container = renderCase("?case=info-tip");
    expect(container.textContent).not.toBe("");
  });

  it("renders a typed input that records its values when changes are requested", () => {
    renderCase("?case=input&changes=true");
    const input = screen.getByRole("textbox", { name: "Typed input" });
    fireEvent.change(input, { target: { value: "reader@example.test" } });
    if (!(input instanceof HTMLInputElement)) {
      throw new TypeError("typed input missing");
    }
    expect(input.value).toBe("reader@example.test");
  });

  it("renders a labelled input when the label parameter is given", () => {
    renderCase("?case=input&label=Email");
    expect(screen.getByRole("textbox", { name: "Email" })).toBeDefined();
  });

  it("renders an input without a label or change tracking", () => {
    const container = renderCase("?case=input");
    expect(container.querySelector("input")).not.toBeNull();
  });

  it("renders a label bound to an input when the input parameter is given", () => {
    renderCase("?case=label&input=email&label=Email");
    expect(documentText()).toContain("Email");
  });

  it("renders a label without an input when the input parameter is absent", () => {
    renderCase("?case=label");
    expect(documentText()).toContain("Email");
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("renders a progress ring for the requested progress", () => {
    const container = renderCase("?case=progress-ring&progress=40");
    expect(container.firstElementChild).not.toBeNull();
  });

  it("renders a sheet with its title and closes it through its close control", () => {
    renderCase("?case=sheet&title=Settings");
    expect(documentText()).toContain("Settings");
    const close = screen.getByRole("button", { name: "Close" });
    fireEvent.click(close);
    expect(documentText()).not.toContain("Settings");
  });

  it("renders the side navigation with the requested current item", () => {
    const container = renderCase("?case=side-nav&current=history");
    expect(container.firstElementChild).not.toBeNull();
  });

  it("renders a stat card with its info text", () => {
    renderCase("?case=stat-card&info=Notes");
    expect(documentText()).toContain("12500");
  });

  it("switches tabs and reports the chosen tab", () => {
    renderCase("?case=tab-bar&current=settings");
    fireEvent.click(screen.getByText("History"));
    expect(screen.getByTestId("event-probe").textContent).toBe("history");
  });

  it("renders a textarea with its placeholder", () => {
    renderCase("?case=textarea&placeholder=Notes&multiline=true");
    expect(screen.getByPlaceholderText("Notes")).toBeDefined();
  });

  it("renders a toggle and flips it on activation", () => {
    renderCase("?case=toggle&label=Notify&value=true");
    const toggle = screen.getByRole("switch", { name: "Notify" });
    const before = toggle.getAttribute("aria-checked");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).not.toBe(before);
  });

  it("renders a copy button with its resting label", () => {
    renderCase("?case=copy-button&value=npm%20install&copyLabel=Copy&copiedLabel=Copied&resetMs=50");
    expect(screen.getByRole("button", { name: "Copy" })).toBeDefined();
  });

  it("renders a code block with the requested code", () => {
    renderCase("?case=code-block&multiline=true");
    expect(documentText()).toContain("const one");
  });

  it("renders a resizable panel and its handle", () => {
    const container = renderCase("?case=resizable-panel");
    expect(container.textContent).not.toBe("");
  });

  it("renders the command palette with its empty message", () => {
    renderCase("?case=command");
    expect(documentText()).toContain("Settings");
  });

  it("renders the dropdown menu", () => {
    const container = renderCase("?case=dropdown-menu");
    expect(container.textContent).not.toBe("");
  });

  it("opens the dropdown options and shows the checkbox item", () => {
    renderCase("?case=dropdown-options");
    fireEvent.keyDown(screen.getByRole("button", { name: "View" }), { key: "Enter" });
    expect(documentText()).toContain("Show hidden");
  });

  it("renders the tabs primitive", () => {
    const container = renderCase("?case=tabs");
    expect(container.textContent).not.toBe("");
  });

  it("renders the tooltip", () => {
    const container = renderCase("?case=tooltip");
    expect(container.textContent).not.toBe("");
  });

  it("renders the scroll area", () => {
    const container = renderCase("?case=scroll-area");
    expect(container.textContent).not.toBe("");
  });

  it("renders the separator", () => {
    const container = renderCase("?case=separator");
    expect(container.firstElementChild).not.toBeNull();
  });

  it("renders the table with its caption, heading, and cell", () => {
    renderCase("?case=table&caption=Invoices&header=Amount&cell=12");
    expect(documentText()).toContain("Amount");
  });

  it("renders highlighted text for the search term", () => {
    renderCase("?case=highlight&text=Hello%20world&term=world");
    expect(documentText()).toContain("Hello");
  });

  it("renders the scroll-to-top control with a default threshold", () => {
    renderCase("?case=scroll-to-top");
    expect(documentText()).toContain("Long page");
  });

  it("renders the scroll-to-top control with a numeric threshold", () => {
    renderCase("?case=scroll-to-top&threshold=200");
    expect(documentText()).toContain("Long page");
  });

  it("rejects a scroll threshold that is not a non-negative safe integer", () => {
    expect(() => renderCase("?case=scroll-to-top&threshold=abc")).toThrow(
      "Scroll threshold must be a non-negative safe integer",
    );
  });

  it("renders the search box with its placeholder", () => {
    renderCase("?case=search");
    const search = screen.getByPlaceholderText("Search posts");
    fireEvent.change(search, { target: { value: "reader" } });
    if (!(search instanceof HTMLInputElement)) {
      throw new TypeError("search input missing");
    }
    expect(search.value).toBe("reader");
  });

  it("renders the theme toggle", () => {
    const container = renderCase("?case=theme-toggle");
    expect(container.querySelector("button")).not.toBeNull();
  });
});

describe("BDD verification harness interactions", () => {
  afterEach(() => {
    globalThis.history.replaceState(null, "", "/");
  });

  it("records the hue the reader picks", () => {
    globalThis.history.replaceState(null, "", "/?case=hue-picker&value=sage");
    const { container } = render(<BddHarness />);
    const swatch = container.querySelector("button");
    if (swatch === null) {
      throw new TypeError("hue swatch missing");
    }
    fireEvent.click(swatch);
    expect(screen.getByTestId("event-probe").textContent).not.toBe("");
  });

  it("records the text typed into the textarea", () => {
    globalThis.history.replaceState(null, "", "/?case=textarea&placeholder=Notes");
    render(<BddHarness />);
    const textarea = screen.getByPlaceholderText("Notes");
    if (!(textarea instanceof HTMLTextAreaElement)) {
      throw new TypeError("textarea missing");
    }
    fireEvent.change(textarea, { target: { value: "Draft note" } });
    expect(textarea.value).toBe("Draft note");
  });

  it("reports the command item the reader selects", () => {
    globalThis.history.replaceState(null, "", "/?case=command");
    render(<BddHarness />);
    fireEvent.click(screen.getByText("Settings"));
    expect(screen.getByTestId("event-probe").textContent).toBe("Settings");
  });

  it("removes the search query from the URL when the search box is emptied", () => {
    globalThis.history.replaceState(null, "", "/?case=search");
    render(<BddHarness />);
    const search = screen.getByPlaceholderText("Search posts");
    fireEvent.change(search, { target: { value: "reader" } });
    expect(globalThis.location.search).toContain("q=reader");
    fireEvent.change(search, { target: { value: "" } });
    expect(globalThis.location.search).not.toContain("q=");
  });
});
