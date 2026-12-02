// Structure reader for the design-parity harness (P6-Fix-Shell). It reads the landmarks, headings, and focus order
// of one page or one component, and the differences between two readings. It has no path or environment logic, so
// the node test that proves its scoping can import it without the harness.
import type { Page } from "@playwright/test";

export type Structure = { landmarks: string[]; headings: string[]; focus: string[] };

// readStructure reads the landmarks, heading levels, and the first focusable elements in tab order. A state row passes
// its component's root as `scope` (D39): only the elements inside that root are read, on both sites, so the row compares
// the component and not the page under it. A root that the page does not render reads as an empty structure.
export async function readStructure(page: Page, scope?: string): Promise<Structure> {
  return page.evaluate((root: string | undefined): Structure => {
    const landmarkSelector =
      "header, nav, main, aside, footer, [role='banner'], [role='navigation'], [role='main'], " +
      "[role='complementary'], [role='contentinfo'], [role='search'], [role='region']";
    // Only exposed elements count (D39 rule): a closed sheet or any hidden subtree renders no box and is not exposed,
    // so its landmarks and headings are left out, as they are for a reader's assistive technology.
    const exposed = (el: Element): boolean =>
      el.getClientRects().length > 0 && el.closest('[aria-hidden="true"]') === null;
    const area: ParentNode | null = root === undefined ? document : document.querySelector(root);
    if (area === null) return { landmarks: [], headings: [], focus: [] };
    const landmarks = Array.from(area.querySelectorAll(landmarkSelector))
      .filter(exposed)
      .map((el) => el.getAttribute("role") ?? el.tagName.toLowerCase());
    const headings = Array.from(area.querySelectorAll("h1, h2, h3, h4, h5, h6"))
      .filter(exposed)
      .map((el) => el.tagName.toLowerCase());
    const focusable = Array.from(
      area.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])"),
    ).filter((el) => el.getClientRects().length > 0);
    const focus = focusable.slice(0, 80).map((el) => {
      const label = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ");
      return `${el.tagName.toLowerCase()}:${label.slice(0, 40)}`;
    });
    return { landmarks, headings, focus };
  }, scope);
}

// headingOrderProblems names the heading rules one site breaks: a first heading that is not h1, or a level that
// skips more than one step deeper than the one before it.
export function headingOrderProblems(headings: readonly string[]): string[] {
  const problems: string[] = [];
  if (headings.length > 0 && headings[0] !== "h1") problems.push(`first heading is ${headings[0]}, not h1`);
  for (let i = 1; i < headings.length; i++) {
    const before = Number(headings[i - 1]?.slice(1));
    const now = Number(headings[i]?.slice(1));
    if (now > before + 1) problems.push(`heading ${headings[i]} follows ${headings[i - 1]}`);
  }
  return problems;
}

// structureDifferences names each structural list that differs between the two sites.
export function structureDifferences(oldSite: Structure, newSite: Structure): string[] {
  const differences: string[] = [];
  for (const key of ["landmarks", "headings", "focus"] as const) {
    if (JSON.stringify(oldSite[key]) !== JSON.stringify(newSite[key])) {
      differences.push(`${key} differ (old ${oldSite[key].length} entries, new ${newSite[key].length})`);
    }
  }
  return differences;
}
