// Computed-contrast audit for the browser boundary (WCAG 1.4.3 for text, 1.4.11 for non-text boundaries). The audit runs in
// the page. Each element's surface is its translucent background layers composited up the ancestor chain over the page
// background, so a text colour is measured on the colour a reader sees, not on the first ancestor that paints anything.
// Colours pass through a canvas, so the browser's computed value reads the same whether it is rgb, hex, or oklch.
//
// Limits, reported rather than hidden: an element under a background image (a gradient or a picture) has no single colour
// to measure, so it is skipped and counted in `skipped`. Opacity and pseudo-element overlays are not composited.
import type { Page } from "@playwright/test";

export interface ContrastFinding {
  readonly selector: string;
  readonly text: string;
  readonly kind: "text" | "boundary";
  readonly ratio: number;
}
export interface ContrastAudit {
  readonly findings: readonly ContrastFinding[];
  readonly skipped: number;
}

// The minimum ratios: text at WCAG 1.4.3 AA, and a control boundary at WCAG 1.4.11.
export const textMinimum = 4.5;
export const boundaryMinimum = 3;

// Form fields: inputs (other than hidden and button-type inputs), selects, and textareas. Checkbox and radio indicators are
// inputs too.
export const formFieldSelector =
  "input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]), select, textarea";

// The `auditContrast` helper returns one finding per visible element that has text, and a boundary finding for each visible bordered
// element that is unlabelled (no text) or a form field. The text of a button-type input is its value. Each element is
// audited once, even when several selectors match it.
export async function auditContrast(
  page: Readonly<Pick<Page, "evaluate">>,
  selectors: readonly string[],
): Promise<ContrastAudit> {
  return page.evaluate(
    ({ targets, formFields }: Readonly<{ targets: readonly string[]; formFields: string }>) => {
      const COLOR_CHANNEL_MAX = 255;
      const LINEAR_CHANNEL_THRESHOLD = 0.03928;
      const LINEAR_CHANNEL_DIVISOR = 12.92;
      const GAMMA_CHANNEL_OFFSET = 0.055;
      const GAMMA_CHANNEL_DIVISOR = 1.055;
      const GAMMA_EXPONENT = 2.4;
      const RED_LUMINANCE_WEIGHT = 0.2126;
      const GREEN_LUMINANCE_WEIGHT = 0.7152;
      const BLUE_LUMINANCE_WEIGHT = 0.0722;
      const CONTRAST_LUMINANCE_OFFSET = 0.05;
      const FINDING_TEXT_LIMIT = 40;

      interface Rgb {
        readonly r: number;
        readonly g: number;
        readonly b: number;
        readonly a: number;
      }
      const canvas = globalThis.document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (context === null) {
        throw new Error("no 2d canvas for colour conversion");
      }
      const rgbOf = (value: string): Rgb => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = "#000000";
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        const pixel = context.getImageData(0, 0, 1, 1).data;
        return { r: pixel[0] ?? 0, g: pixel[1] ?? 0, b: pixel[2] ?? 0, a: (pixel[3] ?? 0) / COLOR_CHANNEL_MAX };
      };
      const linear = (channel: number): number => {
        const value = channel / COLOR_CHANNEL_MAX;
        return value <= LINEAR_CHANNEL_THRESHOLD
          ? value / LINEAR_CHANNEL_DIVISOR
          : ((value + GAMMA_CHANNEL_OFFSET) / GAMMA_CHANNEL_DIVISOR) ** GAMMA_EXPONENT;
      };
      const luminance = ({ r, g, b }: Rgb): number =>
        RED_LUMINANCE_WEIGHT * linear(r) + GREEN_LUMINANCE_WEIGHT * linear(g) + BLUE_LUMINANCE_WEIGHT * linear(b);
      const ratio = (first: Rgb, second: Rgb): number => {
        const lighter = Math.max(luminance(first), luminance(second));
        const darker = Math.min(luminance(first), luminance(second));
        return (lighter + CONTRAST_LUMINANCE_OFFSET) / (darker + CONTRAST_LUMINANCE_OFFSET);
      };
      // The `over` constant composites a non-premultiplied colour `top` over `bottom` (standard source-over).
      const over = (top: Rgb, bottom: Rgb): Rgb => {
        const alpha = top.a + bottom.a * (1 - top.a);
        if (alpha === 0) {
          return { r: 0, g: 0, b: 0, a: 0 };
        }
        const mix = (t: number, b: number): number => (t * top.a + b * bottom.a * (1 - top.a)) / alpha;
        return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a: alpha };
      };
      // The `surfaceOf` constant composites the background layers from the page down to the element. It returns null when a layer is a
      // background image, because an image has no single colour to composite; the caller skips that element.
      const surfaceOf = (element: Element): Rgb | null => {
        const chain: Element[] = [];
        for (let node: Element | null = element; node; node = node.parentElement) {
          chain.unshift(node);
        }
        let surface: Rgb = { r: 255, g: 255, b: 255, a: 1 };
        for (const node of chain) {
          const style = globalThis.getComputedStyle(node);
          if (style.backgroundImage !== "none") {
            return null;
          }
          const colour = rgbOf(style.backgroundColor);
          if (colour.a > 0) {
            surface = over(colour, surface);
          }
        }
        return surface;
      };
      const findings: ContrastFinding[] = [];
      let skipped = 0;
      const seen = new Set<Element>();
      for (const selector of targets) {
        for (const element of globalThis.document.querySelectorAll(selector)) {
          if (seen.has(element)) {
            continue;
          }
          seen.add(element);
          if (element.getClientRects().length === 0 || globalThis.getComputedStyle(element).visibility === "hidden") {
            continue;
          }
          const surface = surfaceOf(element);
          if (surface === null) {
            skipped += 1;
            continue;
          }
          const style = globalThis.getComputedStyle(element);
          const label =
            element instanceof globalThis.HTMLInputElement && ["button", "submit", "reset"].includes(element.type)
              ? element.value.trim()
              : element.textContent.trim();
          if (label !== "") {
            const text = over(rgbOf(style.color), surface);
            findings.push({
              selector,
              text: label.slice(0, FINDING_TEXT_LIMIT),
              kind: "text",
              ratio: ratio(text, surface),
            });
          }
          // 1.4.11 applies to a control with no text label, which needs its boundary to be identified, and to a form field.
          const boundaryApplies = label === "" || element.matches(formFields);
          if (
            boundaryApplies &&
            Number(style.borderTopWidth.replace("px", "")) > 0 &&
            style.borderTopStyle !== "none"
          ) {
            const border = over(rgbOf(style.borderTopColor), surface);
            const outside = element.parentElement ? (surfaceOf(element.parentElement) ?? surface) : surface;
            findings.push({
              selector,
              text: label.slice(0, FINDING_TEXT_LIMIT),
              kind: "boundary",
              ratio: Math.min(ratio(border, surface), ratio(border, outside)),
            });
          }
        }
      }
      return { findings, skipped };
    },
    { targets: selectors, formFields: formFieldSelector },
  );
}

// The `settleStyles` helper waits until the page is at rest to be measured: the load event, by which every stylesheet has applied, and
// then every CSS transition still running. A stylesheet that arrives after the element's first style starts a transition
// from the colour the element had before it (the browser's default link blue), so a read taken earlier sees a colour
// mid-fade or the default, not the resting one. The wait is on the page's own completion events, not a fixed delay.
export async function settleStyles(page: Readonly<Pick<Page, "evaluate" | "waitForLoadState">>): Promise<void> {
  await page.waitForLoadState("load");
  await page.evaluate(async () =>
    Promise.allSettled(
      globalThis.document
        .getAnimations()
        .map((animation: Readonly<{ finished: Readonly<Pick<PromiseLike<unknown>, "then">> }>) => animation.finished),
    ),
  );
}

// The `contrastFailures` helper keeps the findings below their minimum: 4.5:1 for text, 3:1 for a control boundary.
export function contrastFailures(findings: readonly Readonly<ContrastFinding>[]): ContrastFinding[] {
  return findings.filter((finding) =>
    finding.kind === "text" ? finding.ratio < textMinimum : finding.ratio < boundaryMinimum,
  );
}
