import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

// Runs one async step per item, strictly in order, so each step finishes before the next starts.
async function inSequence<T>(items: readonly T[], step: (item: T) => Promise<void>): Promise<void> {
  const pending = items[Symbol.iterator]();
  const advance = async (): Promise<void> => {
    const next = pending.next();
    if (next.done === true) {
      return;
    }
    await step(next.value);
    await advance();
  };
  await advance();
}

// Scenario binding: the base-state screenshots below use the same story IDs, viewports, and baseline
// names as components.visual.spec.ts, so this scenario compares against the committed baselines.
// @scenario specs/libs/ts-web-ui/behaviours/visual/components-visual.feature: Alert, Button, Card, Dialog, Input, and Label match their visual baselines

const { When, Then } = createBdd();

const STORYBOOK_ROOT = "#storybook-root";
const DESKTOP_VIEWPORT = { width: 1280, height: 720 } as const;
const CARD_VIEWPORT = { width: 1280, height: 800 } as const;

const BASE_STATES = [
  { storyId: "feedback-alert--variant-default", baseline: "alert-default.png", viewport: DESKTOP_VIEWPORT },
  { storyId: "feedback-button--default", baseline: "button-default.png", viewport: DESKTOP_VIEWPORT },
  { storyId: "layout-card--default", baseline: "card-default-desktop.png", viewport: CARD_VIEWPORT },
  { storyId: "overlay-dialog--default", baseline: "dialog-default.png", viewport: DESKTOP_VIEWPORT },
  { storyId: "forms-input--default", baseline: "input-default.png", viewport: DESKTOP_VIEWPORT },
  { storyId: "forms-label--default", baseline: "label-default.png", viewport: DESKTOP_VIEWPORT },
] as const;

let baseStateCaptures: Buffer[] = [];

When(
  "the Alert, Button, Card, Dialog, Input, and Label are each rendered in their base state",
  async ({ page }: { readonly page: Page }) => {
    baseStateCaptures = [];
    await inSequence(BASE_STATES, async (state: Readonly<(typeof BASE_STATES)[number]>) => {
      await page.setViewportSize(state.viewport);
      await page.goto(`/iframe.html?id=${state.storyId}&viewMode=story`);
      await page.locator(STORYBOOK_ROOT).waitFor({ state: "visible" });
      await page.evaluate(async () => globalThis.document.fonts.ready);
      baseStateCaptures.push(await page.screenshot({ animations: "disabled" }));
    });
  },
);

Then("the six base component screenshots match their committed visual baselines", async () => {
  expect(baseStateCaptures).toHaveLength(BASE_STATES.length);
  for (const [index, state] of BASE_STATES.entries()) {
    expect(baseStateCaptures[index]).toMatchSnapshot(state.baseline);
  }
});
