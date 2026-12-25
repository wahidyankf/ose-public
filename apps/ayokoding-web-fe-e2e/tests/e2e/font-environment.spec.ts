// The measured text in this home wraps where the browser's resolved font sets it. The app ships no text font: its stack is
// ui-sans-serif, system-ui, sans-serif, so the font is whatever the host's fontconfig names for "sans". The scenarios that
// count the lines of a course title (AYB-114) or compare the tops of three fields (AYB-102) were calibrated on the font
// the browsers install with `pnpm exec playwright install-deps` (WenQuanYi Zen Hei, a Playwright dependency). A host that also
// carries DejaVu Sans, as the GitHub-hosted ubuntu runner does, resolves "sans" to the wider DejaVu Sans, and the
// title "Build Automation and Task Runners" then wraps to two lines at 1280 and 375 pixels where the scenario expects one.
//
// The Playwright configs hand every browser the fontconfig file in fonts/browser-fonts.conf, which pins the generic
// sans family to that Playwright font. This spec fails when the pin does not reach the browser, before a layout scenario
// reports the symptom as a wrong line count. It compares the page's own stack with the pinned family at the one text the
// scenarios measure, so it reads the font the page actually uses in each browser.
import { expect, test } from "@playwright/test";
import { readBrowserFontConfig } from "#support/witness";

type TestBody = Parameters<typeof test> extends [unknown, unknown, infer Body] ? Body : never;
type TestFixtures = Parameters<TestBody>[0];
type FontPage = Readonly<Pick<TestFixtures["page"], "evaluate" | "goto">>;
interface FontPageFixtures {
  readonly page: FontPage;
}

const PINNED_FAMILY = "WenQuanYi Zen Hei";
const MEASURED_TEXT = "Build Automation and Task Runners";

// Fontconfig reports a file that is not well-formed XML only on stderr, and the browser then starts without the pin.
// Two hyphens in a row inside a comment, as in a command-line flag, are enough. The pin test below shows that only on a
// host that carries another sans family, so this one parses the file itself on every host.
test("the pinned font configuration is well-formed XML", async ({ page }: FontPageFixtures) => {
  const source = await readBrowserFontConfig();
  const parseError = await page.evaluate(
    (xml: string): string | null =>
      new globalThis.DOMParser().parseFromString(xml, "application/xml").querySelector("parsererror")?.textContent ??
      null,
    source,
  );
  expect(parseError).toBeNull();
});

test("the page's sans stack resolves to the pinned test font in this browser", async ({ page }: FontPageFixtures) => {
  await page.goto("/en");
  await page.evaluate(async () => globalThis.document.fonts.ready);
  const widths = await page.evaluate(
    ({ family, text }: Readonly<{ family: string; text: string }>) => {
      const measure = (fontFamily: string | null): number => {
        const probe = globalThis.document.createElement("span");
        probe.textContent = text;
        probe.style.cssText =
          "position:absolute;visibility:hidden;white-space:nowrap;font-size:16px;font-weight:600;letter-spacing:-0.4px";
        if (fontFamily !== null) {
          probe.style.fontFamily = fontFamily;
        }
        globalThis.document.body.append(probe);
        const { width } = probe.getBoundingClientRect();
        probe.remove();
        return width;
      };
      return { stack: measure(null), pinned: measure(`"${family}"`) };
    },
    { family: PINNED_FAMILY, text: MEASURED_TEXT },
  );
  expect(widths.stack, `the page stack sets "${MEASURED_TEXT}" as wide as ${PINNED_FAMILY}`).toBe(widths.pinned);
});
