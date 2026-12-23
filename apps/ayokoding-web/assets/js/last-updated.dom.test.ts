// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { rewriteLastUpdated } from "./last-updated";

// The instant 2026-07-13T17:00:00Z is 00:00 on July 14 in Asia/Jakarta (UTC+7) and July 13 in UTC. The server writes
// the UTC date, July 13, as the text, and the script rewrites it to the reader's zone.
const instant = "2026-07-13T17:00:00Z";

function render(datetime: string, text: string): void {
  document.body.innerHTML = `<p class="last-updated">Last updated <time datetime="${datetime}" data-last-updated>${text}</time></p>`;
}

function visibleDate(): string {
  const time = document.querySelector<HTMLTimeElement>("time[data-last-updated]");
  if (!time) {
    throw new Error("last-updated element missing");
  }
  return time.textContent;
}

describe("last-updated date in the reader's time zone", () => {
  afterEach(() => {
    document.documentElement.lang = "";
    document.body.innerHTML = "";
  });

  it("shows the calendar date of the reader's zone in the English long format", () => {
    document.documentElement.lang = "en";
    render(instant, "July 13, 2026");
    rewriteLastUpdated(document, "Asia/Jakarta");
    expect(visibleDate()).toBe("July 14, 2026");
  });

  it("keeps the UTC calendar date for a reader in UTC", () => {
    document.documentElement.lang = "en";
    render(instant, "July 13, 2026");
    rewriteLastUpdated(document, "UTC");
    expect(visibleDate()).toBe("July 13, 2026");
  });

  it("uses the Indonesian long format for an id page", () => {
    document.documentElement.lang = "id";
    render(instant, "13 Juli 2026");
    rewriteLastUpdated(document, "Asia/Jakarta");
    expect(visibleDate()).toBe("14 Juli 2026");
  });

  it("formats in the browser's own zone when no zone is named", () => {
    document.documentElement.lang = "en";
    render(instant, "July 13, 2026");
    rewriteLastUpdated();
    const expected = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(
      new Date(instant),
    );
    expect(visibleDate()).toBe(expected);
  });

  it("leaves the server's UTC text when the instant is not a date", () => {
    document.documentElement.lang = "en";
    render("not-a-date", "July 13, 2026");
    rewriteLastUpdated(document, "Asia/Jakarta");
    expect(visibleDate()).toBe("July 13, 2026");
  });

  it("leaves an element with no datetime attribute as the server wrote it", () => {
    document.documentElement.lang = "en";
    document.body.innerHTML = "<time data-last-updated>July 13, 2026</time>";
    rewriteLastUpdated(document, "Asia/Jakarta");
    expect(visibleDate()).toBe("July 13, 2026");
  });

  it("does nothing on a page with no last-updated element", () => {
    document.body.innerHTML = "<p>No date here.</p>";
    expect(() => {
      rewriteLastUpdated(document, "Asia/Jakarta");
    }).not.toThrow();
    expect(document.body.textContent).toBe("No date here.");
  });
});
