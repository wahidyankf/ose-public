// Last-updated date in the reader's time zone. The server writes the UTC instant in <time datetime> and the UTC
// calendar date as its text, so a reader without JavaScript sees the UTC date. This script rewrites that text to the
// calendar date in the reader's browser time zone, in the earlier TypeScript site's long-date format for the page's language. The
// date format is Intl's long date, the same as the earlier TypeScript site's toLocaleDateString. A zone is passed only by tests; the
// browser uses its own zone when none is named.

const longDate: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric" };

export function rewriteLastUpdated(
  root: Readonly<Pick<ParentNode, "querySelectorAll">> = document,
  timeZone?: string,
): void {
  const locale = document.documentElement.lang === "id" ? "id-ID" : "en-US";
  for (const time of root.querySelectorAll<HTMLTimeElement>("time[data-last-updated]")) {
    const instant = new Date(time.getAttribute("datetime") ?? "");
    if (Number.isNaN(instant.getTime())) {
      continue;
    }
    time.textContent = new Intl.DateTimeFormat(locale, { ...longDate, timeZone }).format(instant);
  }
}

rewriteLastUpdated();
