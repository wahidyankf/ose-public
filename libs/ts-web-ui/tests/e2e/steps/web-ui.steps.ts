import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { requireFixtureChoice } from "#ui/utils/fixture-choice";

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

declare global {
  var bddClipboardText: string | undefined;
  var bddClipboardReject: boolean | undefined;
}

// Scenario bindings: every ts-web-ui scenario runs in this file (integration and e2e levels, repo-config.yml).
// @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: Renders default alert with title and description
// @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: A destructive alert shows its content in the destructive colour
// @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: Has no accessibility violations
// @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: Each alert variant is marked with its name
// @scenario specs/libs/ts-web-ui/behaviours/alert/alert.feature: AlertTitle and AlertDescription are announced with the alert
// @scenario specs/libs/ts-web-ui/behaviours/app-header/app-header.feature: Renders title
// @scenario specs/libs/ts-web-ui/behaviours/app-header/app-header.feature: The back button is shown only when onBack is provided
// @scenario specs/libs/ts-web-ui/behaviours/app-header/app-header.feature: Back button click triggers onBack
// @scenario specs/libs/ts-web-ui/behaviours/app-header/app-header.feature: Renders subtitle when provided
// @scenario specs/libs/ts-web-ui/behaviours/badge/badge.feature: A default badge shows its text on the solid hue colour
// @scenario specs/libs/ts-web-ui/behaviours/badge/badge.feature: An outline badge shows the honey wash and honey border
// @scenario specs/libs/ts-web-ui/behaviours/badge/badge.feature: A secondary badge uses the secondary colour
// @scenario specs/libs/ts-web-ui/behaviours/badge/badge.feature: A destructive badge uses the destructive colour
// @scenario specs/libs/ts-web-ui/behaviours/badge/badge.feature: An md badge has 13px text and wider padding than sm
// @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Renders with default variant and size
// @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Each button variant is marked with its name
// @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Each button size is marked with its name
// @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Supports disabled state
// @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Renders as child element when asChild is true
// @scenario specs/libs/ts-web-ui/behaviours/button/button.feature: Has no accessibility violations
// @scenario specs/libs/ts-web-ui/behaviours/card/card.feature: A card shows its title, description, content, and footer
// @scenario specs/libs/ts-web-ui/behaviours/card/card.feature: Has no accessibility violations
// @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: The code block renders its highlighted children and a copy button
// @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: Copying from the code block yields the verbatim multi-line source
// @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: The copy button sits at the block corner, outside the scrolling code
// @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: The copy button is discoverable at rest and reveals fully on hover or focus
// @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: Jumping to a code block leaves it clear of a sticky header
// @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: The code block renders correctly in light and dark themes
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: Clicking the copy button writes its value to the clipboard
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: A successful copy swaps to the success icon and announces via a live region
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: The success state reverts to the resting state after the timeout
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: A failed copy shows no success and an error cue that is announced
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: The copy button is operable by keyboard
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: The copy button has an accessible name that follows its label
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: The copy button has no accessibility violations
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: The copy button meets the minimum target size
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: Re-clicking during the success window resets the revert timer
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: A retry after a failed clipboard write succeeds normally
// @scenario specs/libs/ts-web-ui/behaviours/code-block/copy-button.feature: The copy button exposes a native tooltip title
// @scenario specs/libs/ts-web-ui/behaviours/dialog/dialog.feature: Activating the trigger opens a dialog showing its title
// @scenario specs/libs/ts-web-ui/behaviours/dialog/dialog.feature: Has no accessibility violations
// @scenario specs/libs/ts-web-ui/behaviours/dialog/dialog.feature: A dialog closes with its close button and with Escape
// @scenario specs/libs/ts-web-ui/behaviours/dialog/dialog.feature: DialogContent omits the close button when showCloseButton is false
// @scenario specs/libs/ts-web-ui/behaviours/hue-picker/hue-picker.feature: Renders 6 swatches
// @scenario specs/libs/ts-web-ui/behaviours/hue-picker/hue-picker.feature: Click calls onChange
// @scenario specs/libs/ts-web-ui/behaviours/hue-picker/hue-picker.feature: aria-pressed reflects selection
// @scenario specs/libs/ts-web-ui/behaviours/hue-picker/hue-picker.feature: HUES lists the six hues terracotta, honey, sage, teal, sky, plum in that order
// @scenario specs/libs/ts-web-ui/behaviours/icon/icon.feature: Known icon renders SVG
// @scenario specs/libs/ts-web-ui/behaviours/icon/icon.feature: Unknown name renders fallback circle
// @scenario specs/libs/ts-web-ui/behaviours/icon/icon.feature: Decorative icon has aria-hidden
// @scenario specs/libs/ts-web-ui/behaviours/icon/icon.feature: Icon with aria-label has accessible name
// @scenario specs/libs/ts-web-ui/behaviours/icon/icon.feature: Every name in IconName draws an icon, not the fallback circle
// @scenario specs/libs/ts-web-ui/behaviours/info-tip/info-tip.feature: Trigger button renders
// @scenario specs/libs/ts-web-ui/behaviours/info-tip/info-tip.feature: Click trigger opens Sheet
// @scenario specs/libs/ts-web-ui/behaviours/info-tip/info-tip.feature: Sheet close button closes Sheet
// @scenario specs/libs/ts-web-ui/behaviours/input/input.feature: An input is a focusable textbox
// @scenario specs/libs/ts-web-ui/behaviours/input/input.feature: Supports disabled state
// @scenario specs/libs/ts-web-ui/behaviours/input/input.feature: An input is at least 44 pixels tall (touch target)
// @scenario specs/libs/ts-web-ui/behaviours/input/input.feature: Has no accessibility violations
// @scenario specs/libs/ts-web-ui/behaviours/input/input.feature: An input with aria-invalid shows its invalid state
// @scenario specs/libs/ts-web-ui/behaviours/input/input.feature: Typing in an input reports each change to onChange
// @scenario specs/libs/ts-web-ui/behaviours/label/label.feature: A label shows its text
// @scenario specs/libs/ts-web-ui/behaviours/label/label.feature: A label names its form control and focuses it when clicked
// @scenario specs/libs/ts-web-ui/behaviours/progress-ring/progress-ring.feature: The progress ring reports its value as a percentage
// @scenario specs/libs/ts-web-ui/behaviours/progress-ring/progress-ring.feature: Has correct aria attributes
// @scenario specs/libs/ts-web-ui/behaviours/progress-ring/progress-ring.feature: Progress below 0 or above 1 is clamped to 0 or 100
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Widen the panel by dragging the handle right
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Dragging past the maximum stops at the maximum
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Dragging past the minimum stops at the minimum
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Dragging updates the width as the pointer moves
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Releasing the drag persists the final width to localStorage
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: ArrowRight widens the panel by the keyboard step
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: The handle reports the new width through aria-valuenow
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: ArrowLeft narrows the panel by the keyboard step
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: The handle is a vertical separator
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Dragging the handle does not select text
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: The handle's accessible label can be localized
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Reset the panel to its default width by double-clicking the handle
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Home and End jump the panel to the edges of the band
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: Re-clamp a persisted width that falls outside the band on load
// @scenario specs/libs/ts-web-ui/behaviours/resizable-panel/resizable-panel.feature: A saved width inside the band is restored on load
// @scenario specs/libs/ts-web-ui/behaviours/sheet/sheet.feature: Title renders
// @scenario specs/libs/ts-web-ui/behaviours/sheet/sheet.feature: Close button closes sheet
// @scenario specs/libs/ts-web-ui/behaviours/sheet/sheet.feature: Has accessible title
// @scenario specs/libs/ts-web-ui/behaviours/sheet/sheet.feature: Pressing Escape or clicking the overlay closes the sheet
// @scenario specs/libs/ts-web-ui/behaviours/side-nav/side-nav.feature: The side nav shows its brand and every tab
// @scenario specs/libs/ts-web-ui/behaviours/side-nav/side-nav.feature: Tab click triggers onChange with tab id
// @scenario specs/libs/ts-web-ui/behaviours/side-nav/side-nav.feature: The current tab is marked as current
// @scenario specs/libs/ts-web-ui/behaviours/side-nav/side-nav.feature: Brand row click always calls onChange with home
// @scenario specs/libs/ts-web-ui/behaviours/stat-card/stat-card.feature: Renders label and value
// @scenario specs/libs/ts-web-ui/behaviours/stat-card/stat-card.feature: A stat card shows an info tip only when it has info
// @scenario specs/libs/ts-web-ui/behaviours/tab-bar/tab-bar.feature: Renders tabs
// @scenario specs/libs/ts-web-ui/behaviours/tab-bar/tab-bar.feature: Click triggers onChange
// @scenario specs/libs/ts-web-ui/behaviours/tab-bar/tab-bar.feature: Each tab reports whether it is the selected tab
// @scenario specs/libs/ts-web-ui/behaviours/textarea/textarea.feature: Renders with placeholder
// @scenario specs/libs/ts-web-ui/behaviours/textarea/textarea.feature: Accepts input
// @scenario specs/libs/ts-web-ui/behaviours/textarea/textarea.feature: Disabled state
// @scenario specs/libs/ts-web-ui/behaviours/textarea/textarea.feature: Focus ring visible on keyboard focus
// @scenario specs/libs/ts-web-ui/behaviours/toggle/toggle.feature: A toggle reports its on or off state
// @scenario specs/libs/ts-web-ui/behaviours/toggle/toggle.feature: Click triggers onChange
// @scenario specs/libs/ts-web-ui/behaviours/toggle/toggle.feature: Disabled toggle does not trigger onChange
// @scenario specs/libs/ts-web-ui/behaviours/toggle/toggle.feature: Renders with label
// @scenario specs/libs/ts-web-ui/behaviours/toggle/toggle.feature: A toggle is operable with the Space key

type StepPage = Readonly<
  Pick<
    Page,
    | "addInitScript"
    | "context"
    | "evaluate"
    | "getByRole"
    | "getByTestId"
    | "getByText"
    | "goto"
    | "locator"
    | "waitForFunction"
    | "waitForTimeout"
  > & {
    keyboard: Readonly<Pick<Page["keyboard"], "press" | "type">>;
    mouse: Readonly<Pick<Page["mouse"], "down" | "move" | "up">>;
  }
>;

interface StepFixtures {
  readonly page: StepPage;
}

type DatasetTarget = Readonly<{ dataset: DOMStringMap }>;
type BoxSize = Readonly<{ width: number; height: number }>;

const { Given, When, Then } = createBdd();
const STORYBOOK_ROOT = "#storybook-root";
const HARNESS_ID = "verification-bddharness--default";
const COPY_BUTTON = '[data-slot="code-block-copy"]';
const PANEL = '[data-slot="resizable-panel"]';
const PANEL_HANDLE = '[data-slot="resizable-panel-handle"]';
const SNIPPET = "const one = 1; // first\nconst two = 2; // second\none + two; // total";
const CENTER_DIVISOR = 2;
const HUE_SWATCH_COUNT = 6;
const TAB_COUNT = 3;
const COPY_RECLICK_PAUSE_MS = 250;
const COPY_TARGET_MIN_PX = 24;
const VISUAL_CAPTURE_COUNT = 4;
const PANEL_TEST_DRAG_PX = 60;
const INPUT_TOUCH_TARGET_MIN_PX = 44;

async function loadHarness(
  page: StepPage,
  caseName: string,
  options: Readonly<Record<string, string>> = {},
): Promise<void> {
  const parameters = new globalThis.URLSearchParams({ id: HARNESS_ID, viewMode: "story", case: caseName, ...options });
  await page.goto(`/iframe.html?${parameters.toString()}`);
  await expect(page.locator(STORYBOOK_ROOT)).toBeAttached();
  await page.waitForFunction(
    () =>
      (globalThis.document.querySelector("#storybook-root")?.childNodes.length ?? 0) > 0 ||
      globalThis.document.querySelector('[role="dialog"]'),
  );
}

async function loadStory(page: StepPage, storyId: string, theme?: "light" | "dark"): Promise<void> {
  const themeParam = theme ? `&globals=theme:${theme}` : "";
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story${themeParam}`);
  await expect(page.locator(STORYBOOK_ROOT)).toBeVisible();
  if (theme === "dark") {
    await expect(page.locator("html.dark")).toBeAttached();
  }
  await page.evaluate(async () => globalThis.document.fonts.ready);
}

async function installClipboard(page: StepPage, rejectWrites = false): Promise<void> {
  await page.addInitScript(
    ({ reject }: Readonly<{ reject: boolean }>) => {
      const state = globalThis;
      state.bddClipboardReject = reject;
      Object.defineProperty(globalThis.navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            if (state.bddClipboardReject === true) {
              throw new Error("BDD clipboard rejection");
            }
            state.bddClipboardText = text;
          },
        },
      });
    },
    { reject: rejectWrites },
  );
}

async function clipboardText(page: StepPage): Promise<string | undefined> {
  return page.evaluate(() => globalThis.bddClipboardText);
}

async function runAxe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).include(STORYBOOK_ROOT).analyze();
  await page.locator("body").evaluate((body: DatasetTarget, count) => {
    body.dataset.axeViolations = String(count);
  }, results.violations.length);
}

async function dragHandle(page: StepPage, delta: number, release = true): Promise<void> {
  const bounds = await page.locator(PANEL_HANDLE).boundingBox();
  expect(bounds).not.toBeNull();
  if (bounds === null) {
    return;
  }
  const startX = bounds.x + bounds.width / CENTER_DIVISOR;
  const y = bounds.y + bounds.height / CENTER_DIVISOR;
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(startX + delta, y);
  if (release) {
    await page.mouse.up();
  }
}

let typedText = "";

// Reads the colour a token class resolves to, so computed colours are compared with the design token itself.
async function computedColourOfClass(page: StepPage, className: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = globalThis.document.createElement("span");
    probe.className = name;
    globalThis.document.body.append(probe);
    const colour = globalThis.getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, className);
}

async function badgePaddingLeft(page: StepPage): Promise<number> {
  return page
    .locator('[data-slot="badge"]')
    .evaluate((element: Element) => Number(globalThis.getComputedStyle(element).paddingLeft.replace("px", "")));
}

When(
  "the Alert is rendered with title {string} and description {string}",
  async ({ page }: StepFixtures, title: string, description: string) => {
    await loadHarness(page, "alert", { variant: "default", title, description });
  },
);

When(
  "the Alert is rendered with variant {string} and content {string}",
  async ({ page }: StepFixtures, variant: string, content: string) => {
    await loadHarness(page, "alert", { variant, content });
  },
);

When("I render an Alert with variant {string}", async ({ page }: StepFixtures, variant: string) => {
  await loadHarness(page, "alert", { variant });
});

Then("an element with role {string} should be present", async ({ page }: StepFixtures, role: string) => {
  await expect(page.locator(`[role="${role}"]`)).toBeVisible();
});

Then(
  /^the alert (?:title|description) "(?<text>[^"]+)" should be present$/u,
  async ({ page }: StepFixtures, text: string) => {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  },
);

Then("the alert element should contain the class {string}", async ({ page }: StepFixtures, className: string) => {
  await expect(page.getByRole("alert")).toHaveClass(new RegExp(className, "u"));
});

Then("the alert should have data-variant {string}", async ({ page }: StepFixtures, variant: string) => {
  await expect(page.getByRole("alert")).toHaveAttribute("data-variant", variant);
});

Then("the alert should have no accessibility violations", async ({ page }: { readonly page: Page }) => {
  await runAxe(page);
  await expect(page.locator("body")).toHaveAttribute("data-axe-violations", "0");
});

When(/^I render an AppHeader with title "(?<title>[^"]+)"$/u, async ({ page }: StepFixtures, title: string) => {
  await loadHarness(page, "app-header", { title });
});

Given(
  "I render an AppHeader with title {string} and an onBack handler",
  async ({ page }: StepFixtures, title: string) => {
    await loadHarness(page, "app-header", { title, back: "true" });
  },
);

When("I render an AppHeader with title {string} without onBack", async ({ page }: StepFixtures, title: string) => {
  await loadHarness(page, "app-header", { title });
});

When(
  "I render an AppHeader with title {string} and subtitle {string}",
  async ({ page }: StepFixtures, title: string, subtitle: string) => {
    await loadHarness(page, "app-header", { title, subtitle });
  },
);

When("the user clicks the back button", async ({ page }: StepFixtures) => {
  await page.getByRole("button", { name: "Go back" }).click();
});

Then(
  /^the (?:heading|text|label) "(?<text>[^"]+)" should be visible$/u,
  async ({ page }: StepFixtures, text: string) => {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  },
);

Then("a button with aria-label {string} should be visible", async ({ page }: StepFixtures, label: string) => {
  await expect(page.getByRole("button", { name: label })).toBeVisible();
});

Then("no button with aria-label {string} should be present", async ({ page }: StepFixtures, label: string) => {
  await expect(page.getByRole("button", { name: label })).toHaveCount(0);
});

Then("onBack should be called", async ({ page }: StepFixtures) => {
  await expect(page.getByTestId("event-probe")).toHaveText("back");
});

When("I render a Badge with text {string}", async ({ page }: StepFixtures, text: string) => {
  await loadHarness(page, "badge", { text });
});

When("I render a Badge variant {string} hue {string}", async ({ page }: StepFixtures, variant: string, hue: string) => {
  await loadHarness(page, "badge", { variant, hue });
});

When("I render a Badge variant {string}", async ({ page }: StepFixtures, variant: string) => {
  await loadHarness(page, "badge", { variant });
});

When("I render a Badge with size {string}", async ({ page }: StepFixtures, size: string) => {
  await loadHarness(page, "badge", { size });
});

Then("I see text {string}", async ({ page }: StepFixtures, text: string) => {
  await expect(page.getByText(text, { exact: true })).toBeVisible();
});

Then("the badge has solid background", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="badge"]')).toHaveClass(/bg-\[var\(--hue-color\)\]/u);
});

Then("the badge has honey wash background", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="badge"]')).toHaveAttribute("style", /--hue-wash: var\(--hue-honey-wash\)/u);
});

Then("the badge has honey border", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="badge"]')).toHaveAttribute("style", /--hue-border: var\(--hue-honey\)/u);
});

Then("the badge has background color from --color-secondary", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="badge"]')).toHaveClass(/bg-secondary/u);
});

Then("the badge uses destructive colors", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="badge"]')).toHaveClass(/bg-destructive/u);
});

Then("the badge has class containing {string}", async ({ page }: StepFixtures, className: string) => {
  await expect(page.locator('[data-slot="badge"]')).toHaveClass(
    new RegExp(className.replaceAll("[", String.raw`\[`).replaceAll("]", String.raw`\]`), "u"),
  );
});

When("the Button is rendered with label {string}", async ({ page }: StepFixtures, label: string) => {
  await loadHarness(page, "button", { label });
});

When(
  "the Button is rendered with variant {string} and label {string}",
  async ({ page }: StepFixtures, variant: string, label: string) => {
    await loadHarness(page, "button", { variant, label });
  },
);

When(
  "the Button is rendered with size {string} and aria-label {string}",
  async ({ page }: StepFixtures, size: string, ariaLabel: string) => {
    await loadHarness(page, "button", { size, ariaLabel });
  },
);

When("the Button is rendered as disabled with label {string}", async ({ page }: StepFixtures, label: string) => {
  await loadHarness(page, "button", { label, disabled: "true" });
});

When(
  "the Button is rendered with asChild wrapping an anchor to {string} with label {string}",
  async ({ page }: StepFixtures, href: string, label: string) => {
    await loadHarness(page, "button", { asChild: "true", href, label });
  },
);

When("I render a Button with variant {string}", async ({ page }: StepFixtures, variant: string) => {
  await loadHarness(page, "button", { variant });
});

When("I render a Button with size {string}", async ({ page }: StepFixtures, size: string) => {
  await loadHarness(page, "button", { size });
});

Then("the button element should be present in the document", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="button"]')).toBeVisible();
});

Then("the button should have data-variant {string}", async ({ page }: StepFixtures, variant: string) => {
  await expect(page.locator('[data-slot="button"]')).toHaveAttribute("data-variant", variant);
});

Then("the button should have data-size {string}", async ({ page }: StepFixtures, size: string) => {
  await expect(page.locator('[data-slot="button"]')).toHaveAttribute("data-size", size);
});

Then("the button element with label {string} should be present", async ({ page }: StepFixtures, label: string) => {
  await expect(page.getByRole("button", { name: label })).toBeVisible();
});

Then("the button element with aria-label {string} should be present", async ({ page }: StepFixtures, label: string) => {
  await expect(page.getByRole("button", { name: label })).toBeVisible();
});

Then("the button element should have the disabled attribute", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("button")).toBeDisabled();
});

Then("a link element with label {string} should be present", async ({ page }: StepFixtures, label: string) => {
  await expect(page.getByRole("link", { name: label })).toBeVisible();
});

Then("the link should have href {string}", async ({ page }: StepFixtures, href: string) => {
  await expect(page.getByRole("link")).toHaveAttribute("href", href);
});

Then("the button should have no accessibility violations", async ({ page }: { readonly page: Page }) => {
  await runAxe(page);
  await expect(page.locator("body")).toHaveAttribute("data-axe-violations", "0");
});

When(
  /^the Card is rendered with title "Card Title", description "Card description text", content "Card content here", and footer "Card footer here"$/u,
  async ({ page }: StepFixtures) => {
    await loadHarness(page, "card");
  },
);

Then(
  /^the card (?<_part>title|description|content|footer) "(?<text>[^"]+)" should have data-slot "(?<slot>[^"]+)"$/u,
  async ({ page }: StepFixtures, _part: string, text: string, slot: string) => {
    await expect(page.getByText(text, { exact: true })).toHaveAttribute("data-slot", slot);
  },
);

Then("the card should have no accessibility violations", async ({ page }: { readonly page: Page }) => {
  await runAxe(page);
  await expect(page.locator("body")).toHaveAttribute("data-axe-violations", "0");
});

When("the Dialog is rendered with a trigger labeled {string}", async ({ page }: StepFixtures, label: string) => {
  expect(label).toBe("Open");
  await loadHarness(page, "dialog-trigger");
});

When("the Dialog is rendered open with title {string}", async ({ page }: StepFixtures, title: string) => {
  expect(title).toBe("Test Dialog");
  await loadHarness(page, "dialog-open");
});

Then(
  "the dialog trigger element with label {string} should be present",
  async ({ page }: StepFixtures, label: string) => {
    await expect(page.getByRole("button", { name: label })).toBeVisible();
  },
);

Then("the trigger should have data-slot {string}", async ({ page }: StepFixtures, slot: string) => {
  await expect(page.getByRole("button", { name: "Open" })).toHaveAttribute("data-slot", slot);
});

Then("the dialog should have no accessibility violations", async ({ page }: { readonly page: Page }) => {
  await runAxe(page);
  await expect(page.locator("body")).toHaveAttribute("data-axe-violations", "0");
});

Given("I render a HuePicker with value {string}", async ({ page }: StepFixtures, value: string) => {
  await loadHarness(page, "hue-picker", { value });
});

When("the user clicks the {string} swatch", async ({ page }: StepFixtures, swatch: string) => {
  await page.getByRole("button", { name: swatch }).click();
});

When("I read the HUES list", async ({ page }: StepFixtures) => {
  await loadHarness(page, "hues");
});

Then("the list should be {string}", async ({ page }: StepFixtures, list: string) => {
  await expect(page.getByTestId("hues")).toHaveText(list);
});

Then("the component should have 6 swatch buttons", async ({ page }: StepFixtures) => {
  await expect(page.locator(`${STORYBOOK_ROOT} button`)).toHaveCount(HUE_SWATCH_COUNT);
});

Then(
  /^the "(?<swatch>[^"]+)" swatch should have aria-pressed "(?<value>[^"]+)"$/u,
  async ({ page }: StepFixtures, swatch: string, value: string) => {
    await expect(page.getByRole("button", { name: swatch })).toHaveAttribute("aria-pressed", value);
  },
);

Then("onChange should be called with {string}", async ({ page }: StepFixtures, value: string) => {
  await expect(page.getByTestId("event-probe")).toHaveText(value);
});

When("I render an Icon with name {string}", async ({ page }: StepFixtures, name: string) => {
  await loadHarness(page, "icon", { name });
});

When("I render an Icon with name {string} without aria-label", async ({ page }: StepFixtures, name: string) => {
  await loadHarness(page, "icon", { name });
});

When(
  "I render an Icon with name {string} and aria-label {string}",
  async ({ page }: StepFixtures, name: string, ariaLabel: string) => {
    await loadHarness(page, "icon", { name, ariaLabel });
  },
);

Then("the SVG element should be present", async ({ page }: StepFixtures) => {
  await expect(page.locator(`${STORYBOOK_ROOT} svg`)).toBeVisible();
});

Then("the SVG should contain a fallback circle", async ({ page }: StepFixtures) => {
  await expect(page.locator(`${STORYBOOK_ROOT} svg circle`)).toBeVisible();
});

Then("the icon should have aria-hidden set to true", async ({ page }: StepFixtures) => {
  await expect(page.locator(`${STORYBOOK_ROOT} svg`)).toHaveAttribute("aria-hidden", "true");
});

Then(
  "the icon should have role {string} and aria-label {string}",
  async ({ page }: StepFixtures, role: string, label: string) => {
    await expect(page.locator(`${STORYBOOK_ROOT} svg`)).toHaveAttribute("role", role);
    await expect(page.locator(`${STORYBOOK_ROOT} svg`)).toHaveAttribute("aria-label", label);
  },
);

Given(
  "I render an InfoTip with title {string} and text {string}",
  async ({ page }: StepFixtures, title: string, text: string) => {
    expect(title).toBe("Volume");
    expect(text).toBe("Adjust the volume");
    await loadHarness(page, "info-tip");
  },
);

When("the user clicks the trigger button", async ({ page }: StepFixtures) => {
  await page.getByRole("button", { name: "Volume" }).click();
});

When("the user clicks the close button", async ({ page }: StepFixtures) => {
  await page.getByRole("button", { name: "Close" }).click();
});

Then("the trigger button with aria-label {string} should be visible", async ({ page }: StepFixtures, label: string) => {
  await expect(page.getByRole("button", { name: label })).toBeVisible();
});

Then("the Sheet with title {string} should be visible", async ({ page }: StepFixtures, title: string) => {
  await expect(page.getByRole("dialog", { name: title })).toBeVisible();
});

Then("the Sheet should not be visible", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

When("the Input is rendered with aria-label {string}", async ({ page }: StepFixtures, ariaLabel: string) => {
  await loadHarness(page, "input", { ariaLabel });
});

When(
  "the Input is rendered as disabled with aria-label {string}",
  async ({ page }: StepFixtures, ariaLabel: string) => {
    await loadHarness(page, "input", { ariaLabel, disabled: "true" });
  },
);

When("I render an Input", async ({ page }: StepFixtures) => {
  await loadHarness(page, "input", { ariaLabel: "Input" });
});

When(
  "the Input is rendered with a label {string} associated via htmlFor",
  async ({ page }: StepFixtures, label: string) => {
    expect(label).toBe("Email");
    await loadHarness(page, "input", { label: "Email" });
  },
);

Then("a textbox element should be present", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("textbox")).toBeVisible();
});

Then("the input should have data-slot {string}", async ({ page }: StepFixtures, slot: string) => {
  await expect(page.getByRole("textbox")).toHaveAttribute("data-slot", slot);
});

Then("the textbox element should have the disabled attribute", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("textbox")).toBeDisabled();
});

Then("the input should have class {string}", async ({ page }: StepFixtures, className: string) => {
  await expect(page.getByRole("textbox")).toHaveClass(new RegExp(className, "u"));
});

Then("the input should have no accessibility violations", async ({ page }: { readonly page: Page }) => {
  await runAxe(page);
  await expect(page.locator("body")).toHaveAttribute("data-axe-violations", "0");
});

When("the Label is rendered with text {string}", async ({ page }: StepFixtures, text: string) => {
  expect(text).toBe("Email");
  await loadHarness(page, "label");
});

When(
  "the Label is rendered with text {string} associated to input {string}",
  async ({ page }: StepFixtures, text: string, input: string) => {
    expect(text).toBe("Email");
    expect(input).toBe("email-input");
    await loadHarness(page, "label", { input: "email-input" });
  },
);

Then("the label element with text {string} should be present", async ({ page }: StepFixtures, text: string) => {
  await expect(page.getByText(text, { exact: true })).toBeVisible();
});

Then("the label should have data-slot {string}", async ({ page }: StepFixtures, slot: string) => {
  await expect(page.locator("label")).toHaveAttribute("data-slot", slot);
});

Then(
  "the label and input association should have no accessibility violations",
  async ({ page }: { readonly page: Page }) => {
    await runAxe(page);
    await expect(page.locator("body")).toHaveAttribute("data-axe-violations", "0");
  },
);

When("I render a ProgressRing with progress {float}", async ({ page }: StepFixtures, progress: number) => {
  await loadHarness(page, "progress-ring", { progress: String(progress) });
});

Then(
  /^the progressbar should have (?<attribute>aria-valuenow|aria-valuemin|aria-valuemax) "(?<value>[^"]+)"$/u,
  async ({ page }: StepFixtures, attribute: string, value: string) => {
    await expect(page.getByRole("progressbar")).toHaveAttribute(attribute, value);
  },
);

When("I render a Sheet with title {string}", async ({ page }: StepFixtures, title: string) => {
  await loadHarness(page, "sheet", { title });
});

Given("I render a Sheet with title {string} and an onClose handler", async ({ page }: StepFixtures, title: string) => {
  await loadHarness(page, "sheet", { title });
});

Then("onClose should be called", async ({ page }: StepFixtures) => {
  await expect(page.getByTestId("event-probe")).toHaveText("close");
});

Then("the dialog should have accessible label {string}", async ({ page }: StepFixtures, label: string) => {
  await expect(page.getByRole("dialog", { name: label })).toBeVisible();
});

Given(
  /^I render a SideNav with brand "OrganicLever"(?: current "(?<current>[^"]+)")? and tabs$/u,
  async ({ page }: StepFixtures, current?: string) => {
    await loadHarness(page, "side-nav", { current: current ?? "home" });
  },
);

When("the user clicks the {string} tab", async ({ page }: StepFixtures, tab: string) => {
  await page
    .getByRole("button", { name: tab })
    .or(page.getByRole("tab", { name: tab }))
    .click();
});

When("the user clicks the brand row", async ({ page }: StepFixtures) => {
  await page.getByRole("button", { name: /OrganicLever/u }).click();
});

Then("the tab {string} should be visible", async ({ page }: StepFixtures, tab: string) => {
  await expect(page.getByRole("button", { name: tab })).toBeVisible();
});

Then("the {string} button should have the active class", async ({ page }: StepFixtures, name: string) => {
  await expect(page.getByRole("button", { name })).toHaveClass(/bg-\[var\(--hue-teal-wash\)\]/u);
});

When(
  /^I render a StatCard with label "Steps" value "12500" unit "steps" hue "teal" icon "trend"$/u,
  async ({ page }: StepFixtures) => {
    await loadHarness(page, "stat-card");
  },
);

When(
  /^I render a StatCard with label "Steps" value "12500" unit "steps" hue "teal" icon "trend" and info "Daily step count"$/u,
  async ({ page }: StepFixtures) => {
    await loadHarness(page, "stat-card", { info: "Daily step count" });
  },
);

When(
  /^I render a StatCard with label "Steps" value "12500" unit "steps" hue "teal" icon "trend" without info$/u,
  async ({ page }: StepFixtures) => {
    await loadHarness(page, "stat-card");
  },
);

Then("an InfoTip trigger should be visible", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("button", { name: "Steps" })).toBeVisible();
});

Then("no InfoTip trigger should be present", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("button", { name: "Steps" })).toHaveCount(0);
});

Given(
  /^I render a TabBar with tabs "Home,History,Settings" and current "(?<current>[^"]+)"$/u,
  async ({ page }: StepFixtures, current: string) => {
    await loadHarness(page, "tab-bar", { current });
  },
);

Then("the tab bar should show 3 tabs", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("tab")).toHaveCount(TAB_COUNT);
});

Then(
  /^the "(?<tab>[^"]+)" tab should have aria-selected "(?<selected>[^"]+)"$/u,
  async ({ page }: StepFixtures, tab: string, selected: string) => {
    await expect(page.getByRole("tab", { name: tab })).toHaveAttribute("aria-selected", selected);
  },
);

Given("I render a controlled Textarea", async ({ page }: StepFixtures) => {
  await loadHarness(page, "textarea");
});

When("I render a Textarea with placeholder {string}", async ({ page }: StepFixtures, placeholder: string) => {
  await loadHarness(page, "textarea", { placeholder });
});

When("I render a Textarea with disabled prop", async ({ page }: StepFixtures) => {
  await loadHarness(page, "textarea", { disabled: "true" });
});

Given("I render a Textarea", async ({ page }: StepFixtures) => {
  await loadHarness(page, "textarea");
});

When("I type {string}", async ({ page }: StepFixtures, text: string) => {
  await page.getByRole("textbox").fill(text);
});

When("I focus the textarea via keyboard", async ({ page }: StepFixtures) => {
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox")).toBeFocused();
});

Then("I see the textarea element", async ({ page }: StepFixtures) => {
  await expect(page.locator("textarea")).toBeVisible();
});

Then("the placeholder text is {string}", async ({ page }: StepFixtures, placeholder: string) => {
  await expect(page.locator("textarea")).toHaveAttribute("placeholder", placeholder);
});

Then("the textarea value is {string}", async ({ page }: StepFixtures, value: string) => {
  await expect(page.locator("textarea")).toHaveValue(value);
});

Then("the textarea is not interactive", async ({ page }: StepFixtures) => {
  await expect(page.locator("textarea")).toBeDisabled();
});

Then("a focus ring is visible", async ({ page }: StepFixtures) => {
  const boxShadow = await page
    .locator("textarea")
    .evaluate((element: Element) => globalThis.getComputedStyle(element).boxShadow);
  expect(boxShadow).not.toBe("none");
});

Given(
  /^I render a Toggle with value (?<value>true|false)(?<disabled> and disabled)?$/u,
  async ({ page }: StepFixtures, value: string, disabled?: string | null) => {
    await loadHarness(page, "toggle", {
      value,
      disabled: disabled === " and disabled" ? "true" : "false",
    });
  },
);

When("I render a Toggle with value false and label {string}", async ({ page }: StepFixtures, label: string) => {
  await loadHarness(page, "toggle", { value: "false", label });
});

When("the user clicks the toggle", async ({ page }: StepFixtures) => {
  const toggle = page.getByRole("switch");
  await ((await toggle.isDisabled())
    ? toggle.evaluate((element: unknown) => {
        if (!(element instanceof globalThis.HTMLButtonElement)) {
          throw new TypeError("toggle fixture is not a button");
        }
        element.click();
      })
    : toggle.click());
});

Then("the toggle switch should have aria-checked {string}", async ({ page }: StepFixtures, value: string) => {
  await expect(page.getByRole("switch")).toHaveAttribute("aria-checked", value);
});

Then("onChange should be called with true", async ({ page }: StepFixtures) => {
  await expect(page.getByTestId("event-probe")).toHaveText("true");
});

Then("onChange should not be called", async ({ page }: StepFixtures) => {
  await expect(page.getByTestId("event-probe")).toHaveText("");
});

Given("a CopyButton rendered with the value {string}", async ({ page }: StepFixtures, value: string) => {
  await installClipboard(page);
  await loadHarness(page, "copy-button", { value });
});

Given("a CopyButton rendered with a value and a stubbed clipboard that resolves", async ({ page }: StepFixtures) => {
  await installClipboard(page);
  await loadHarness(page, "copy-button");
});

Given("a CopyButton that has just shown its success state", async ({ page }: StepFixtures) => {
  await installClipboard(page);
  await loadHarness(page, "copy-button", { resetMs: "300" });
  await page.locator(COPY_BUTTON).click();
  await expect(page.locator(`${COPY_BUTTON} .lucide-check`)).toBeVisible();
});

Given("a CopyButton rendered with a stubbed clipboard that rejects", async ({ page }: StepFixtures) => {
  await installClipboard(page, true);
  await loadHarness(page, "copy-button");
});

Given("a CopyButton is focused", async ({ page }: StepFixtures) => {
  await installClipboard(page);
  await loadHarness(page, "copy-button");
  await page.locator(COPY_BUTTON).focus();
});

Given("a CopyButton rendered with the default labels", async ({ page }: StepFixtures) => {
  await loadHarness(page, "copy-button");
});

Given("a CopyButton rendered with copyLabel {string}", async ({ page }: StepFixtures, copyLabel: string) => {
  await loadHarness(page, "copy-button", { copyLabel });
});

Given("a CopyButton is rendered in its resting state", async ({ page }: StepFixtures) => {
  await loadHarness(page, "copy-button");
});

Given("a CopyButton rendered at its default size", async ({ page }: StepFixtures) => {
  await loadHarness(page, "copy-button");
});

Given("a CopyButton has just shown its success state from a first click", async ({ page }: StepFixtures) => {
  await installClipboard(page);
  await loadHarness(page, "copy-button", { resetMs: "400" });
  await page.locator(COPY_BUTTON).click();
  await expect(page.locator(`${COPY_BUTTON} .lucide-check`)).toBeVisible();
});

Given("a CopyButton whose previous click failed to write to the clipboard", async ({ page }: StepFixtures) => {
  await installClipboard(page, true);
  await loadHarness(page, "copy-button");
  await page.locator(COPY_BUTTON).click();
  await expect(page.locator(`${COPY_BUTTON} .lucide-x`)).toBeVisible();
});

When("the user clicks the button", async ({ page }: StepFixtures) => {
  await page.locator(COPY_BUTTON).click();
});

When("the revert timeout elapses", async ({ page }: StepFixtures) => {
  await expect(page.locator(`${COPY_BUTTON} .lucide-copy`)).toBeVisible({ timeout: 1000 });
});

When("the user presses Enter", async ({ page }: StepFixtures) => {
  await page.keyboard.press("Enter");
});

When("the user presses Space", async ({ page }: StepFixtures) => {
  await page.keyboard.press("Space");
});

When("the accessibility tree is inspected", async ({ page }: StepFixtures) => {
  const count = await page.locator('[role], [aria-label], [aria-hidden="true"]').count();
  await page.locator("body").evaluate((body: DatasetTarget, nodes) => {
    body.dataset.a11yNodes = String(nodes);
  }, count);
  await expect(page.locator("body")).not.toHaveAttribute("data-a11y-nodes", "0");
});

When("an automated accessibility scan runs", async ({ page }: { readonly page: Page }) => {
  await runAxe(page);
});

When("its rendered box is measured", async ({ page }: StepFixtures) => {
  const bounds = await page.locator(COPY_BUTTON).boundingBox();
  expect(bounds).not.toBeNull();
  if (bounds !== null) {
    await page.locator(COPY_BUTTON).evaluate((button: DatasetTarget, box: BoxSize) => {
      button.dataset.measuredWidth = String(box.width);
      button.dataset.measuredHeight = String(box.height);
    }, bounds);
  }
});

When("the user clicks the button again before the revert timeout elapses", async ({ page }: StepFixtures) => {
  await page.waitForTimeout(COPY_RECLICK_PAUSE_MS);
  await page.locator(COPY_BUTTON).click();
  await page.waitForTimeout(COPY_RECLICK_PAUSE_MS);
});

When("the user clicks the button again and the clipboard write resolves", async ({ page }: StepFixtures) => {
  await page.evaluate(() => {
    globalThis.bddClipboardReject = false;
  });
  await page.locator(COPY_BUTTON).click();
});

When("the button's attributes are inspected", async ({ page }: StepFixtures) => {
  await expect(page.locator(COPY_BUTTON)).toHaveAttribute("aria-label");
  await expect(page.locator(COPY_BUTTON)).toHaveAttribute("title");
});

Then("the clipboard receives the exact text {string}", async ({ page }: StepFixtures, text: string) => {
  await expect.poll(async () => clipboardText(page)).toBe(text);
});

Then("the clipboard receives the button's value", async ({ page }: StepFixtures) => {
  await expect.poll(async () => clipboardText(page)).toBe("copy value");
});

Then(
  /^the button shows the (?<state>success \(Check\)|error \(X\)|resting \(Copy\)) icon(?: again)?$/u,
  async ({ page }: StepFixtures, state: string) => {
    let icon = "copy";
    if (state.startsWith("success")) {
      icon = "check";
    } else if (state.startsWith("error")) {
      icon = "x";
    }
    await expect(page.locator(`${COPY_BUTTON} .lucide-${icon}`)).toBeVisible();
  },
);

Then("a polite live region announces the copied label", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("status")).toHaveText("Copied");
});

Then("the live region no longer announces the copied label", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("status")).toHaveText("");
});

Then(String.raw`the button does not show the success \(Check\) icon`, async ({ page }: StepFixtures) => {
  await expect(page.locator(`${COPY_BUTTON} .lucide-check`)).toHaveCount(0);
});

Then("no copied confirmation is announced", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("status")).not.toHaveText("Copied");
});

Then("the button has an accessible name of {string}", async ({ page }: StepFixtures, name: string) => {
  await expect(page.getByRole("button", { name })).toBeVisible();
});

Then(/^the button has an accessible name of (?<name>[A-Za-z]+)$/u, async ({ page }: StepFixtures, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
});

Then("no accessibility violations are reported", async ({ page }: StepFixtures) => {
  await expect(page.locator("body")).toHaveAttribute("data-axe-violations", "0");
});

Then("both dimensions are at least 24 CSS pixels", async ({ page }: StepFixtures) => {
  const width = Number(await page.locator(COPY_BUTTON).getAttribute("data-measured-width"));
  const height = Number(await page.locator(COPY_BUTTON).getAttribute("data-measured-height"));
  expect(width).toBeGreaterThanOrEqual(COPY_TARGET_MIN_PX);
  expect(height).toBeGreaterThanOrEqual(COPY_TARGET_MIN_PX);
});

Then(String.raw`the button remains in the success \(Check\) state`, async ({ page }: StepFixtures) => {
  await expect(page.locator(`${COPY_BUTTON} .lucide-check`)).toBeVisible();
});

Then("the revert timeout is measured from the second click, not the first", async ({ page }: StepFixtures) => {
  await expect(page.locator(`${COPY_BUTTON} .lucide-copy`)).toBeVisible({ timeout: 600 });
});

Then("a polite live region announces the error label", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("status")).toHaveText("Copy failed");
});

Then("the button carries a title matching its accessible name", async ({ page }: StepFixtures) => {
  const button = page.locator(COPY_BUTTON);
  expect(await button.getAttribute("title")).toBe(await button.getAttribute("aria-label"));
});

Given("a CodeBlock rendered with code text and a highlighted <pre> child", async ({ page }: StepFixtures) => {
  await loadHarness(page, "code-block");
});

Given(
  "a CodeBlock whose code prop is a three-line annotated snippet with trailing comments",
  async ({ page }: StepFixtures) => {
    await installClipboard(page);
    await loadHarness(page, "code-block", { multiline: "true" });
  },
);

Given("a CodeBlock is rendered", async ({ page }: StepFixtures) => {
  await loadHarness(page, "code-block");
});

Given("a CodeBlock rendered with a highlighted <pre> child", async ({ page }: StepFixtures) => {
  await loadHarness(page, "code-block");
});

When("the component mounts", async ({ page }: StepFixtures) => {
  await expect(page.getByTestId("highlighted-code")).toBeVisible();
});

When("the user clicks the code block's copy button", async ({ page }: StepFixtures) => {
  await page.locator(COPY_BUTTON).click();
});

When("its wrapper is inspected", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="code-block"]')).toBeVisible();
});

When("the copy button's position in the DOM is inspected", async ({ page }: StepFixtures) => {
  await expect(page.locator(`[data-slot="code-block"] > ${COPY_BUTTON}`)).toHaveCount(1);
});

When("the copy button's resting presentation is inspected", async ({ page }: StepFixtures) => {
  await expect(page.locator(COPY_BUTTON)).toBeVisible();
});

When("the wrapper is inspected", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="code-block"]')).toBeVisible();
});

Then("the highlighted child is present", async ({ page }: StepFixtures) => {
  await expect(page.getByTestId("highlighted-code")).toBeVisible();
});

Then("a copy button is present within the code-block wrapper", async ({ page }: StepFixtures) => {
  await expect(page.locator(`[data-slot="code-block"] ${COPY_BUTTON}`)).toBeVisible();
});

Then(
  "the clipboard receives the snippet byte-for-byte including every annotation and newline",
  async ({ page }: StepFixtures) => {
    await expect.poll(async () => clipboardText(page)).toBe(SNIPPET);
  },
);

Then(
  "the wrapper is a relatively-positioned element carrying data-slot {string}",
  async ({ page }: StepFixtures, slot: string) => {
    const wrapper = page.locator(`[data-slot="${slot}"]`);
    await expect(wrapper).toHaveCSS("position", "relative");
  },
);

Then(
  "the copy button is a child of the wrapper, not a descendant of the scrolling <pre>",
  async ({ page }: StepFixtures) => {
    await expect(page.locator(`[data-slot="code-block"] > ${COPY_BUTTON}`)).toHaveCount(1);
    await expect(page.locator(`pre ${COPY_BUTTON}`)).toHaveCount(0);
  },
);

Then("the copy button is partially visible at rest rather than fully hidden", async ({ page }: StepFixtures) => {
  await expect(page.locator(COPY_BUTTON)).toHaveCSS("opacity", "0.6");
});

Then("it becomes fully visible on hover, focus, and touch", async ({ page }: StepFixtures) => {
  const button = page.locator(COPY_BUTTON);
  await button.hover();
  await expect(button).toHaveCSS("opacity", "1");
  await button.focus();
  await expect(button).toHaveCSS("opacity", "1");
  await expect(button).toHaveClass(/\[@media\(hover:none\)\]:opacity-100/u);
});

Then("the wrapper reserves top scroll-margin", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="code-block"]')).toHaveCSS("scroll-margin-top", "64px");
});

let visualCaptures: { image: Buffer; name: string }[] = [];
Given("the CodeBlock stories are loaded in Storybook", async ({ page }: StepFixtures) => {
  await loadStory(page, "primitives-codeblock--default", "light");
  visualCaptures = [];
});

When("the resting and copied stories are captured in light and dark themes", async ({ page }: StepFixtures) => {
  const captures: [string, "light" | "dark", string][] = [
    ["primitives-codeblock--default", "light", "code-block-resting-light.png"],
    ["primitives-codeblock--default", "dark", "code-block-resting-dark.png"],
    ["primitives-codeblock--copied", "light", "code-block-copied-light.png"],
    ["primitives-codeblock--copied", "dark", "code-block-copied-dark.png"],
  ];
  await inSequence(captures, async ([story, theme, name]: Readonly<[string, "light" | "dark", string]>) => {
    await loadStory(page, story, theme);
    if (story.endsWith("--copied")) {
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.locator(`${STORYBOOK_ROOT} button`).click();
      await expect(page.locator(`${STORYBOOK_ROOT} .lucide-check`)).toBeVisible();
    }
    visualCaptures.push({
      image: await page.locator(STORYBOOK_ROOT).screenshot({ animations: "disabled" }),
      name,
    });
  });
});

Then("each screenshot matches its committed visual baseline", async () => {
  expect(visualCaptures).toHaveLength(VISUAL_CAPTURE_COUNT);
  for (const capture of visualCaptures) {
    expect(capture.image).toMatchSnapshot(capture.name);
  }
});

Given(
  /^a resizable panel rendered at (?<width>160|250|340) pixels with a 150 to 350 pixel band$/u,
  async ({ page }: StepFixtures, width: string) => {
    await loadHarness(page, "resizable-panel", { width });
  },
);

Given("the separator handle is focused on a panel at 250 pixels", async ({ page }: StepFixtures) => {
  await loadHarness(page, "resizable-panel", { width: "250" });
  await page.locator(PANEL_HANDLE).focus();
});

Given("a resizable panel is rendered", async ({ page }: StepFixtures) => {
  await loadHarness(page, "resizable-panel");
});

Given(
  "a resizable panel is rendered with a custom handle label {string}",
  async ({ page }: StepFixtures, handleLabel: string) => {
    await loadHarness(page, "resizable-panel", { handleLabel });
  },
);

Given("a resizable panel rendered at 250 pixels has been dragged to 310 pixels", async ({ page }: StepFixtures) => {
  await loadHarness(page, "resizable-panel", { width: "250" });
  await dragHandle(page, PANEL_TEST_DRAG_PX);
  await expect(page.locator(PANEL)).toHaveCSS("width", "310px");
});

Given(
  "the separator handle is focused on a panel at 250 pixels with a 150 to 350 pixel band",
  async ({ page }: StepFixtures) => {
    await loadHarness(page, "resizable-panel", { width: "250" });
    await page.locator(PANEL_HANDLE).focus();
  },
);

Given("a corrupted localStorage value of 999999 pixels for the panel width", async ({ page }: StepFixtures) => {
  await loadHarness(page, "empty");
  await page.evaluate(() => {
    globalThis.localStorage.setItem("bdd-resizable-panel", "999999");
  });
});

Given(
  "the separator handle is focused on a panel at 250 pixels with a keyboard step of 20 pixels",
  async ({ page }: StepFixtures) => {
    await loadHarness(page, "resizable-panel", { width: "250", keyboardStep: "20" });
    await page.locator(PANEL_HANDLE).focus();
  },
);

Given("a saved localStorage value of 300 pixels for the panel width", async ({ page }: StepFixtures) => {
  await loadHarness(page, "empty");
  await page.evaluate(() => {
    globalThis.localStorage.setItem("bdd-resizable-panel", "300");
  });
});

When(
  /^the user drags the separator handle (?<cap41>\d+) pixels to the (?<direction>right|left)$/u,
  async ({ page }: StepFixtures, delta: string, direction: string) => {
    await dragHandle(page, direction === "left" ? -Number(delta) : Number(delta));
  },
);

When("the user drags the separator handle 60 pixels to the right without releasing", async ({ page }: StepFixtures) => {
  await dragHandle(page, PANEL_TEST_DRAG_PX, false);
});

When(/^the user presses (?<key>ArrowLeft|ArrowRight|Home|End)$/u, async ({ page }: StepFixtures, key: string) => {
  await page.keyboard.press(key);
});

When("the user double-clicks the separator handle", async ({ page }: StepFixtures) => {
  await page.locator(PANEL_HANDLE).dblclick();
});

When("a resizable panel with a 150 to 350 pixel band is rendered", async ({ page }: StepFixtures) => {
  await loadHarness(page, "resizable-panel", { width: "250" });
});

Then(
  /^the panel width (?:becomes|stops at|returns to) (?<cap53>\d+) pixels$/u,
  async ({ page }: StepFixtures, width: string) => {
    await expect(page.locator(PANEL)).toHaveCSS("width", `${width}px`);
  },
);

Then("the width 310 pixels is persisted to localStorage", async ({ page }: StepFixtures) => {
  await expect
    .poll(async () => page.evaluate(() => globalThis.localStorage.getItem("bdd-resizable-panel")))
    .toBe("310");
});

Then("the handle reports 260 as its aria-valuenow", async ({ page }: StepFixtures) => {
  await expect(page.locator(PANEL_HANDLE)).toHaveAttribute("aria-valuenow", "260");
});

Then("no page text is selected", async ({ page }: StepFixtures) => {
  const selected = await page.evaluate(() => globalThis.getSelection()?.toString() ?? "");
  expect(selected).toBe("");
});

Then("the handle has role {string}", async ({ page }: StepFixtures, role: string) => {
  await expect(page.getByRole(requireFixtureChoice(["separator"], role, "panel handle role"))).toBeVisible();
});

Then("the handle has aria-orientation {string}", async ({ page }: StepFixtures, orientation: string) => {
  await expect(page.locator(PANEL_HANDLE)).toHaveAttribute("aria-orientation", orientation);
});

Then("the handle has aria-label {string}", async ({ page }: StepFixtures, label: string) => {
  await expect(page.locator(PANEL_HANDLE)).toHaveAttribute("aria-label", label);
});

Then("the panel width renders at the maximum band width, not the corrupted value", async ({ page }: StepFixtures) => {
  await expect(page.locator(PANEL)).toHaveCSS("width", "350px");
});

Then("clicking the label focuses its input and names it", async ({ page }: StepFixtures) => {
  await page.locator("label").click();
  await expect(page.getByRole("textbox", { name: "Email" })).toBeFocused();
});

When("the user presses Escape", async ({ page }: StepFixtures) => {
  await page.keyboard.press("Escape");
});

When("the user clicks the overlay", async ({ page }: StepFixtures) => {
  await page.locator('div.fixed.inset-0[data-state="open"]').click({ position: { x: 4, y: 4 } });
});

Then(
  /^the InfoTip trigger should be (?<presence>visible|absent)$/u,
  async ({ page }: StepFixtures, presence: string) => {
    const trigger = page.getByRole("button", { name: "Steps" });
    await (presence === "visible" ? expect(trigger).toBeVisible() : expect(trigger).toHaveCount(0));
  },
);

Then("the card shows its title, description, content, and footer in that order", async ({ page }: StepFixtures) => {
  const text = (await page.locator(STORYBOOK_ROOT).textContent()) ?? "";
  const positions = ["Card Title", "Card description text", "Card content here", "Card footer here"].map((part) =>
    text.indexOf(part),
  );
  expect(positions.every((position) => position >= 0)).toBe(true);
  expect(
    positions.every((position, index) => {
      const previous = positions.at(index - 1);
      return index === 0 || (previous !== undefined && previous <= position);
    }),
  ).toBe(true);
});

When("the user presses Space on the toggle", async ({ page }: StepFixtures) => {
  await page.getByRole("switch").focus();
  await page.keyboard.press("Space");
});

Then("a focusable textbox element should be present", async ({ page }: StepFixtures) => {
  const textbox = page.getByRole("textbox");
  await expect(textbox).toBeVisible();
  await textbox.focus();
  await expect(textbox).toBeFocused();
});

Then("the input should be at least 44 pixels tall", async ({ page }: StepFixtures) => {
  const bounds = await page.getByRole("textbox").boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds?.height ?? 0).toBeGreaterThanOrEqual(INPUT_TOUCH_TARGET_MIN_PX);
});

When("I render an Input with aria-invalid set", async ({ page }: StepFixtures) => {
  await loadHarness(page, "input", { ariaLabel: "Input", invalid: "true" });
});

Then("the input should be marked invalid", async ({ page }: StepFixtures) => {
  const textbox = page.getByRole("textbox");
  await expect(textbox).toHaveAttribute("aria-invalid", "true");
  const destructive = await computedColourOfClass(page, "text-destructive");
  await expect
    .poll(async () => textbox.evaluate((element: Element) => globalThis.getComputedStyle(element).borderTopColor))
    .toBe(destructive);
});

When("I render an Input with an onChange handler", async ({ page }: StepFixtures) => {
  await loadHarness(page, "input", { changes: "true" });
});

When("the user types {string}", async ({ page }: StepFixtures, text: string) => {
  typedText = text;
  await page.getByRole("textbox").click();
  await page.keyboard.type(text);
});

Then("onChange should be called once per keystroke with the value so far", async ({ page }: StepFixtures) => {
  const expected = Array.from(typedText, (_, index) => typedText.slice(0, index + 1)).join(",");
  await expect(page.getByTestId("event-probe")).toHaveText(expected);
});

Then(/^the back button should be (?<presence>shown|absent)$/u, async ({ page }: StepFixtures, presence: string) => {
  const backButton = page.getByRole("button", { name: "Go back" });
  await (presence === "shown" ? expect(backButton).toBeVisible() : expect(backButton).toHaveCount(0));
});

When("I render an Icon for every name in the IconName set", async ({ page }: StepFixtures) => {
  await loadHarness(page, "icon-set");
});

Then("each name draws its own icon instead of the fallback circle", async ({ page }: StepFixtures) => {
  const count = Number(await page.locator(`${STORYBOOK_ROOT} [data-icon-count]`).getAttribute("data-icon-count"));
  const drawings = await page
    .locator(`${STORYBOOK_ROOT} svg`)
    .evaluateAll((svgs: readonly Readonly<Pick<SVGElement, "innerHTML">>[]) => svgs.map((svg) => svg.innerHTML));
  expect(drawings).toHaveLength(count);
  expect(drawings.filter((markup) => markup === '<circle cx="12" cy="12" r="8"></circle>')).toHaveLength(0);
});

Then(/^the "(?<tab>[^"]+)" tab should be marked as current$/u, async ({ page }: StepFixtures, tab: string) => {
  await expect(page.getByRole("button", { name: tab })).toHaveAttribute("aria-current", "page");
});

Then(/^the "(?<tab>[^"]+)" tab should not be marked as current$/u, async ({ page }: StepFixtures, tab: string) => {
  await expect(page.getByRole("button", { name: tab })).not.toHaveAttribute("aria-current", "page");
});

Then("the alert text should be drawn in the destructive colour", async ({ page }: StepFixtures) => {
  const actual = await page
    .getByRole("alert")
    .evaluate((element: Element) => globalThis.getComputedStyle(element).color);
  expect(actual).toBe(await computedColourOfClass(page, "text-destructive"));
});

Then("the alert should announce its title and description", async ({ page }: StepFixtures) => {
  const alert = page.getByRole("alert");
  await expect(alert).toHaveAttribute("role", "alert");
  await expect(alert.locator('[data-slot="alert-title"]')).not.toBeEmpty();
  await expect(alert.locator('[data-slot="alert-description"]')).not.toBeEmpty();
});

Then("the badge has wider padding than an sm badge", async ({ page }: StepFixtures) => {
  const medium = await badgePaddingLeft(page);
  await loadHarness(page, "badge", { size: "sm" });
  const small = await badgePaddingLeft(page);
  expect(medium).toBeGreaterThan(small);
});

When(
  "the Dialog is rendered with a trigger labeled {string} and a title {string}",
  async ({ page }: StepFixtures, label: string, title: string) => {
    expect(label).toBe("Open");
    expect(title).toBe("Test Dialog");
    await loadHarness(page, "dialog-trigger");
  },
);

When("the user activates the trigger labeled {string}", async ({ page }: StepFixtures, label: string) => {
  await page.getByRole("button", { name: label }).click();
});

Then("the dialog titled {string} should be visible", async ({ page }: StepFixtures, title: string) => {
  await expect(page.getByRole("dialog", { name: title })).toBeVisible();
});

When("the Dialog is open with title {string}", async ({ page }: StepFixtures, title: string) => {
  expect(title).toBe("Test Dialog");
  await loadHarness(page, "dialog-open");
});

Then("the dialog should be closed", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

When("the Dialog content is rendered with showCloseButton false", async ({ page }: StepFixtures) => {
  await loadHarness(page, "dialog-open", { showCloseButton: "false" });
});

Then("the dialog should have no close button", async ({ page }: StepFixtures) => {
  await expect(page.getByRole("dialog").getByRole("button", { name: "Close" })).toHaveCount(0);
});

Then("the block lands clear of a sticky header when it is jumped to", async ({ page }: StepFixtures) => {
  await expect(page.locator('[data-slot="code-block"]')).toHaveCSS("scroll-margin-top", "64px");
});
