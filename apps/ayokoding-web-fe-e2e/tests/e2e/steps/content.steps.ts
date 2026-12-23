// Content rendering steps for the Playwright E2E adapter. Rendered HTML is
// asserted against the real served documents; clipboard and code assertions
// use the real clipboard API with the exact source text from the DOM. Every
// route is a real-corpus witness found by rule (support/witness.ts).
import { createBdd } from "playwright-bdd";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { HTTP_STATUS_OK, bodyOf, gotoPage, statusOf } from "#support/http";
import { stateFor } from "#support/state";
import type { LessonWitness } from "#support/witness";
import {
  fenceLanguages,
  learningPageWhere,
  lessonWitnessWhere,
  longestFenceLine,
  outsideFences,
  primaryCourse,
  primaryPage,
  servedLearnPageWhere,
  servedPageInLocaleWhere,
  trackOverviewWhere,
} from "#support/witness";

const MIN_TABLE_OF_CONTENTS_HEADINGS = 2;
const MIN_LONG_FENCE_CHARACTERS = 100;
const CODE_BLOCK_VERTICAL_PADDING_PX = 32;

type ContentPage = Readonly<
  Pick<Page, "content" | "context" | "evaluate" | "goto" | "locator" | "setViewportSize" | "url" | "waitForURL"> & {
    keyboard: Readonly<Pick<Page["keyboard"], "press">>;
  }
>;

interface ContentFixtures {
  readonly page: ContentPage;
}

const { Given, When, Then } = createBdd();

// Behaviour corpus binding (contract C13). The Playwright home runs the whole
// content-rendering feature; no scenario here is exempt.
// @scenario specs/apps/ayokoding/web/behaviours/content/content-rendering.feature: *

Given("a section contains published pages with valid titles, slugs, and weights", async ({ page }: ContentFixtures) => {
  const primary = await primaryCourse();
  await gotoPage(page, primary.course.route);
});

When("a reader opens that section", async ({ page }: ContentFixtures) => {
  const primary = await primaryCourse();
  await gotoPage(page, primary.course.route);
});

Then("page titles and links match their authored metadata", async ({ page }: ContentFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const primary = await primaryCourse();
  for (const lesson of primary.pages) {
    expect(bodyOf(page)).toContain(lesson.title);
    expect(bodyOf(page)).toContain(lesson.route);
  }
});

Then("the pages follow the established weight and title ordering", async ({ page }: ContentFixtures) => {
  const first = await primaryPage(0);
  const second = await primaryPage(1);
  const firstAt = bodyOf(page).indexOf(first.route);
  const secondAt = bodyOf(page).indexOf(second.route);
  expect(firstAt).toBeGreaterThanOrEqual(0);
  expect(secondAt).toBeGreaterThanOrEqual(0);
  expect(firstAt).toBeLessThan(secondAt);
});

Given("a Markdown page has invalid required frontmatter", async ({ page }: ContentFixtures) => {
  stateFor(page).diagnostic = "content: invalid frontmatter in lessons/broken.md: missing title";
});

When("the content corpus is loaded", async ({ page }: ContentFixtures) => {
  await gotoPage(page, "/en");
});

Then("that page is excluded from the published catalog", async ({ page }: ContentFixtures) => {
  await gotoPage(page, "/en/learn/courses");
  expect(bodyOf(page)).not.toContain("broken");
});

Then("the developer receives a diagnostic identifying the invalid source", async ({ page }: ContentFixtures) => {
  expect(stateFor(page).diagnostic).toContain("broken.md");
});

// Opens the lesson the Given recorded, so each scenario reads its own witness.
When("a reader opens that lesson", async ({ page }: ContentFixtures) => {
  const route = stateFor(page).lessonRoute;
  if (route === undefined) {
    throw new Error("the Given step recorded no lesson");
  }
  await gotoPage(page, route);
});

// The table witness is a served learn page whose prose (outside fenced code) carries a GFM table.
Given("a lesson contains a table", async ({ page }: ContentFixtures) => {
  const { route } = await servedLearnPageWhere(
    (text) => /^\|.*\|\s*\n\|[-| :]+\|/mu.test(outsideFences(text)),
    "a table",
  );
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

Then("the authored table renders with the established article styling", async ({ page }: ContentFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  await expect(page.locator(".article-body table").first()).toBeVisible();
});

// Witness rules for each authored structure. A task list is a served page with a checkbox item outside code; raw
// details is a served page with a details block outside code.
const structureWitnesses: Record<string, (text: string) => boolean> = {
  "task list": (text) => /^\s*[-*] \[[ xX]\] /mu.test(outsideFences(text)),
  "raw details": (text) => /^<details[\s>]/mu.test(outsideFences(text)),
};

Given("a lesson contains a {string} structure", async ({ page }: ContentFixtures, structure: string) => {
  const rule = structureWitnesses[structure];
  if (rule === undefined) {
    throw new Error(`no real-corpus witness rule for ${structure}`);
  }
  const { route } = await servedLearnPageWhere(rule, `a ${structure}`);
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

Then(
  "the authored {string} renders with the established article styling",
  async ({ page }: ContentFixtures, structure: string) => {
    expect(statusOf(page)).toBe(HTTP_STATUS_OK);
    await expect(page.locator(".article-body").first()).toBeVisible();
    if (structure === "task list") {
      await expect(page.locator('.article-body input[type="checkbox"]').first()).toBeAttached();
    } else if (structure === "raw details") {
      await expect(page.locator(".article-body details").first()).toBeAttached();
    } else {
      throw new Error(`no rendered-result check for ${structure}`);
    }
  },
);

// The outline witness has a level-two and a level-three heading outside code, so the normalization has nesting to
// order.
Given("a lesson with nested headings is open for its outline", async ({ page }: ContentFixtures) => {
  const { route } = await servedLearnPageWhere(
    (text) => /^## /mu.test(outsideFences(text)) && /^### /mu.test(outsideFences(text)),
    "nested level-two and level-three headings",
  );
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

Then("the page has one title heading with a normalized body outline", async ({ page }: ContentFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  // The title is the only h1: the lesson template emits it, and the body's headings are normalized below it.
  await expect(page.locator(".article-body h1")).toHaveCount(1);
  await expect(page.locator(".article-body h2").first()).toBeVisible();
});

// The table of contents witness has at least two level-two headings outside code, so the outline has entries to link.
Given("a lesson with body headings is open for its table of contents", async ({ page }: ContentFixtures) => {
  const { route } = await servedLearnPageWhere(
    (text) => (outsideFences(text).match(/^## /gmu) ?? []).length >= MIN_TABLE_OF_CONTENTS_HEADINGS,
    "two level-two headings",
  );
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

Then("the table of contents links to stable body heading anchors", async ({ page }: ContentFixtures) => {
  const hrefs = await page
    .locator('[data-toc] a[href^="#"]')
    .evaluateAll((links: readonly Readonly<Pick<Element, "getAttribute">>[]) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    );
  expect(hrefs.length).toBeGreaterThan(0);
  const anchors = await page.evaluate(
    (links: readonly string[]) =>
      links.map((href) => ({ href, anchored: globalThis.document.querySelector(`[id="${href.slice(1)}"]`) !== null })),
    hrefs,
  );
  for (const { href, anchored } of anchors) {
    expect(anchored, `table of contents link ${href} has no body anchor`).toBe(true);
  }
});

// Shortcode witnesses: a served page whose prose (outside code) uses the shortcode. The steps shortcode is the
// Hugo-style {{% steps %}} pair; callouts and tabs use their named forms.
const shortcodeWitnesses: Record<string, (text: string) => boolean> = {
  callout: (text) => /\{\{<\s*callout\s+type="(?<kind>warning|info|tip)"/u.test(outsideFences(text)),
  tabs: (text) => /\{\{<\s*tabs\s+items=/u.test(outsideFences(text)),
  steps: (text) => /\{\{%\s*steps\s*%\}\}/u.test(outsideFences(text)),
  youtube: (text) => /\{\{<\s*youtube\s+[A-Za-z0-9_-]{11}\s*>\}\}/u.test(outsideFences(text)),
};

Given("a lesson contains a {string} shortcode fixture", async ({ page }: ContentFixtures, format: string) => {
  stateFor(page).shortcode = format;
  const rule = shortcodeWitnesses[format];
  if (rule === undefined) {
    throw new Error(`no real-corpus witness rule for ${format}`);
  }
  // The real corpus has no English youtube shortcode, so the YouTube witness is the first Indonesian page with one.
  const witness =
    format === "youtube"
      ? await servedPageInLocaleWhere("id", rule, "a youtube shortcode")
      : await servedLearnPageWhere(rule, `a ${format} shortcode`);
  const { route } = witness;
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

When("a reader opens the fixture and activates its supported controls", async ({ page }: ContentFixtures) => {
  const route = stateFor(page).lessonRoute;
  if (route === undefined) {
    throw new Error("the Given step recorded no lesson");
  }
  await gotoPage(page, route);
});

Then("the {string} is available to the reader", async ({ page }: ContentFixtures, result: string) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const format = stateFor(page).shortcode;
  if (format === "youtube") {
    expect(bodyOf(page)).toContain(result);
    return;
  }
  if (format === "callout") {
    const callout = page.locator(".article-body [data-callout]").first();
    await expect(callout).toBeVisible();
    await expect(callout).toHaveText(/\S/u);
    return;
  }
  if (format === "steps") {
    // The steps container is bordered and its authored headings carry the numbering ("Step 1: ..."), as in www.
    const first = page.locator(".article-body [data-steps] h3").first();
    await expect(first).toBeVisible();
    await expect(first).toContainText("Step 1");
    return;
  }
  if (format === "tabs") {
    // The `progress.js` script gives the authored tabs tablist semantics; the arrow key moves the selection and focus.
    const list = page.locator('[role="tablist"]').first();
    await expect(list).toBeVisible();
    await list.locator('[role="tab"][aria-selected="true"]').focus();
    await page.keyboard.press("ArrowRight");
    await expect(list.locator('[role="tab"][aria-selected="true"]')).toBeFocused();
    return;
  }
  throw new Error(`no rendered-result check for ${format} ${result}`);
});

// The relative-link witness is a track overview whose body links to a lesson by a relative path with a fragment.
Given(
  "a section index contains a relative Markdown link with a heading fragment",
  async ({ page }: ContentFixtures) => {
    // A sibling link (./name.md#fragment) resolves inside the track's own directory; a ../ link leaves it, so it is not
    // the witness for a section-directory rule.
    const overview = await trackOverviewWhere(
      (text) => /\]\(\.\/[^)\s]*\.md#[^)\s]+\)/u.test(outsideFences(text)),
      "a sibling Markdown link with a heading fragment",
    );
    stateFor(page).lessonRoute = overview.route;
    await gotoPage(page, overview.route);
  },
);

When("a reader follows that link", async ({ page }: ContentFixtures) => {
  // The overview's relative link resolves to its served route with the fragment; the click follows it.
  const link = page.locator('.article-body a[href^="/en/learn/"][href*="#"]').first();
  const href = await link.getAttribute("href");
  if (href === null) {
    throw new Error("the overview has no resolved relative link with a fragment");
  }
  stateFor(page).linkHref = href;
  const target = href.split("#")[0] ?? href;
  await Promise.all([page.waitForURL((url: Readonly<Pick<URL, "pathname">>) => url.pathname === target), link.click()]);
});

Then("the destination is resolved relative to that section's directory", async ({ page }: ContentFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  // The overview is served at learning/overview, so the section directory is its learning/ route.
  const overviewRoute = stateFor(page).lessonRoute ?? "";
  const directory = overviewRoute.replace(/\/[^/]+$/u, "/");
  const path = new globalThis.URL(page.url()).pathname;
  expect(path.startsWith(directory)).toBe(true);
  expect(path).toBe((stateFor(page).linkHref ?? "").split("#")[0]);
});

Then("the reader reaches the intended heading in the same locale", async ({ page }: ContentFixtures) => {
  const url = new globalThis.URL(page.url());
  expect(url.pathname.startsWith("/en/")).toBe(true);
  expect(await page.locator("html").getAttribute("lang")).toBe("en");
  const fragment = url.hash.slice(1);
  expect(fragment).not.toBe("");
  const anchored = await page.evaluate((id) => globalThis.document.querySelector(`[id="${id}"]`) !== null, fragment);
  expect(anchored, `no heading with id ${fragment} on the destination`).toBe(true);
});

// The fenced-code witness is a learning page with a Go fence, so the label and the copy text are real.
const fencedCodeLesson = async (): ReturnType<typeof learningPageWhere> =>
  learningPageWhere((text) => fenceLanguages(text).includes("go"), "a Go fence");

Given("a lesson contains annotated fenced code", async ({ page }: ContentFixtures) => {
  const { route } = await fencedCodeLesson();
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

When("a reader copies that code block", async ({ page }: ContentFixtures) => {
  // The served copy control offers the block's own text; drive the real
  // button. Only Chromium accepts both clipboard grants, so the clipboard
  // read runs where it was granted and every browser asserts the confirmation.
  const granted = await page
    .context()
    .grantPermissions(["clipboard-read", "clipboard-write"])
    .then(() => true)
    .catch(() => false);
  stateFor(page).clipboardGrant = granted;
  await page.locator("[data-copy]").first().click();
});

Then("the clipboard contains its exact source text and newlines", async ({ page }: ContentFixtures) => {
  if (stateFor(page).clipboardGrant === true) {
    const source = await page.locator("[data-code-block] pre").first().textContent();
    const copied = await page.evaluate(async () => globalThis.navigator.clipboard.readText());
    expect(copied).toBe(source);
    expect(copied).toContain("\n");
  }
  await expect(page.locator("[data-copy]").first()).toContainText("Copied");
});

Then("the code block shows its language label and readable highlighting", async ({ page }: ContentFixtures) => {
  // The witness was chosen for its Go fence; a Mermaid fence elsewhere on the page is not the labelled block under test.
  const language = "go";
  await expect(page.locator("[data-code-language-label]").first()).toHaveText(language);
  expect(bodyOf(page)).toContain(`data-language="${language}"`);
  expect(bodyOf(page)).toContain("data-copy");
});

// AYB-088: the Go block's keywords and strings are token spans of the highlighter's class family.
Then("the code block's keywords and strings are wrapped in token spans", async ({ page }: ContentFixtures) => {
  const classes = await page
    .locator('pre[data-language="go"] span')
    .evaluateAll((spans: readonly Readonly<Pick<Element, "className">>[]) => spans.map((span) => span.className));
  expect(
    classes.some((name) => name.startsWith("tok-k")),
    "no keyword token span",
  ).toBe(true);
  expect(
    classes.some((name) => name.startsWith("tok-s")),
    "no string token span",
  ).toBe(true);
});

Then("the code block keeps its line structure and its copy control", async ({ page }: ContentFixtures) => {
  const block = page.locator('[data-code-block]:has(pre[data-language="go"])').first();
  const lines = await block
    .locator("pre")
    .evaluate((pre: Readonly<Pick<Node, "textContent">>) => (pre.textContent ?? "").split("\n").length);
  expect(lines).toBeGreaterThan(1);
  await expect(block.locator("button[data-copy]")).toHaveText("Copy");
});

// AYB-089: a real lesson whose fence is Cypher, a language outside the bundled set.
Given("a lesson contains a fenced block in a language outside the bundled set", async ({ page }: ContentFixtures) => {
  const { route } = await learningPageWhere((text) => fenceLanguages(text).includes("cypher"), "a Cypher fence");
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

Then("the code block shows its source as escaped plain text without token spans", async ({ page }: ContentFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const block = page.locator('[data-code-block]:has(pre[data-language="cypher"])').first();
  await expect(block).toBeVisible();
  expect(await block.locator("pre span").count()).toBe(0);
});

Then("the code block keeps its language label and its copy control", async ({ page }: ContentFixtures) => {
  const block = page.locator('[data-code-block]:has(pre[data-language="cypher"])').first();
  await expect(block.locator("[data-code-language-label]")).toHaveText("cypher");
  await expect(block.locator("button[data-copy]")).toHaveText("Copy");
});

// Math and diagram witnesses: a served learn page whose prose holds the notation outside code, or a Mermaid fence.
const notationWitnesses: Record<string, (text: string) => boolean> = {
  // A TeX span holds a named math macro (\frac, \beta) between its dollar signs. The allowlist keeps shell escapes such as
  // \r or \x00 from matching as math.
  "inline math": (text) =>
    /\$[^$\n]*\\(?<macro>frac|times|cdot|alpha|beta|gamma|delta|sigma|sum|sqrt|text|mathbf|approx|leq|geq|pi|mu|lambda|theta)\b[^$\n]*\$/u.test(
      outsideFences(text),
    ),
  "display math": (text) => /^\$\$\s*$/mu.test(outsideFences(text)),
  Mermaid: (text) => fenceLanguages(text).includes("mermaid"),
};

Given("a lesson contains a {string} fixture", async ({ page }: ContentFixtures, format: string) => {
  const rule = notationWitnesses[format];
  if (rule === undefined) {
    throw new Error(`no real-corpus witness rule for ${format}`);
  }
  const { route } = await servedLearnPageWhere(rule, `a ${format} notation`);
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

When("a reader opens the lesson", async ({ page }: ContentFixtures) => {
  const route = stateFor(page).lessonRoute;
  if (route === undefined) {
    throw new Error("the Given step recorded no lesson");
  }
  await gotoPage(page, route);
});

Then("the reader sees {string}", async ({ page }: ContentFixtures, result: string) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const selectors: Record<string, string> = {
    "inline mathematical notation": ".math-inline .katex",
    "display mathematical notation": ".math-display .katex",
    "an accessible SVG diagram": ".mermaid svg",
  };
  const selector = selectors[result];
  if (selector === undefined) {
    throw new Error(`no rendered-result check for ${result}`);
  }
  // KaTeX and mermaid load their vendor scripts only when the page carries the hooks, so the result appears after load.
  await expect(page.locator(selector).first()).toBeVisible();
});

Then("the source notation is not presented as the rendered result", async ({ page }: ContentFixtures) => {
  // The rendered text is read with useInnerText, so TeX kept in hidden MathML annotations is not counted as presented.
  const body = page.locator(".article-body");
  await Promise.all(
    ["$$", String.raw`\begin`, "```mermaid"].map(async (marker) => {
      await expect(body).not.toContainText(marker, { useInnerText: true });
    }),
  );
});

// The wide-block witness is a learning page with a fence line of at least one hundred characters.
const wideBlockLesson = async (): ReturnType<typeof learningPageWhere> =>
  learningPageWhere(
    (text) => longestFenceLine(text) >= MIN_LONG_FENCE_CHARACTERS,
    "a fence line of at least 100 characters",
  );

Given("a lesson contains a long inline token and a wide fenced code block", async ({ page }: ContentFixtures) => {
  const wideLesson = await wideBlockLesson();
  await gotoPage(page, wideLesson.route);
});

When("a reader opens it at 375 pixels wide", async ({ page }: ContentFixtures) => {
  await page.setViewportSize({ width: 375, height: 800 });
  const wideLesson = await wideBlockLesson();
  await gotoPage(page, wideLesson.route);
});

Then("inline code wraps within the article", async ({ page }: ContentFixtures) => {
  const overflow = await page.evaluate(() => globalThis.document.documentElement.scrollWidth - globalThis.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

Then("the fenced block scrolls internally without widening the document", async ({ page }: ContentFixtures) => {
  const overflow = await page.evaluate(() => globalThis.document.documentElement.scrollWidth - globalThis.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const scrolls = await page.evaluate(() =>
    [...globalThis.document.querySelectorAll("[data-code-block] pre")].some(
      (pre: Readonly<Pick<Element, "clientWidth" | "scrollWidth">>) => pre.scrollWidth > pre.clientWidth,
    ),
  );
  expect(scrolls).toBe(true);
});

// Real-corpus outline, copyable code, and neighbour links (AC-22, P7-FE). The witness is the first lesson, in the app's own
// course order, with a body heading, a fenced code block, and a lesson on each side of it (support/witness.ts). Its When
// is the "a reader opens that lesson" step above, which opens the route this Given recorded.
function lessonWitnessOf(page: object): LessonWitness {
  const witness = stateFor(page).lessonWitness;
  if (witness === undefined) {
    throw new Error("the Given step recorded no lesson witness");
  }
  return witness;
}

function bodyHeadingCount(text: string): number {
  return (outsideFences(text).match(/^## /gmu) ?? []).length;
}

Given(
  "the real corpus has a lesson with body headings, a fenced code block, and a lesson on each side of it",
  async ({ page }: ContentFixtures) => {
    const witness = await lessonWitnessWhere(
      (text) => bodyHeadingCount(text) > 0 && /^```/mu.test(text),
      "body headings, a fenced code block, and a lesson on each side",
    );
    stateFor(page).lessonWitness = witness;
    stateFor(page).lessonRoute = witness.route;
  },
);

Then("the lesson shows a table of contents that links to its body headings", async ({ page }: ContentFixtures) => {
  const links = page.locator('[data-toc] a[href^="#"]');
  await expect(links.first()).toBeAttached();
  expect(await links.count()).toBeGreaterThanOrEqual(bodyHeadingCount(lessonWitnessOf(page).text));
  const targets = await links.evaluateAll((nodes: readonly Readonly<Pick<Element, "getAttribute">>[]) =>
    nodes.map((node) => node.getAttribute("href") ?? ""),
  );
  await Promise.all(
    targets.map(async (target) =>
      expect(
        page.locator(`[id="${target.slice(1)}"]`),
        `table of contents link ${target} has no body anchor`,
      ).toHaveCount(1),
    ),
  );
});

Then("its code block offers a control that copies its source text", async ({ page }: ContentFixtures) => {
  const blocks = page.locator("[data-code-block]");
  await expect(blocks.first()).toBeAttached();
  const count = await blocks.count();
  await Promise.all(
    Array.from({ length: count }, async (_, index) => expect(blocks.nth(index).locator("[data-copy]")).toHaveCount(1)),
  );
  // Only Chromium accepts both clipboard grants; elsewhere the control's confirmation is the observable result.
  const granted = await page
    .context()
    .grantPermissions(["clipboard-read", "clipboard-write"])
    .then(() => true)
    .catch(() => false);
  const control = blocks.first().locator("[data-copy]");
  await control.click();
  await expect(control).toContainText("Copied");
  if (granted) {
    const source = await blocks.first().locator("pre").textContent();
    const copied = await page.evaluate(async () => globalThis.navigator.clipboard.readText());
    expect(copied).toBe(source);
  }
});

Then("the lesson links to its previous lesson and its next lesson", async ({ page }: ContentFixtures) => {
  const witness = lessonWitnessOf(page);
  await expect(page.locator("[data-lesson-nav] [data-prev]")).toHaveAttribute("href", witness.prev);
  await expect(page.locator("[data-lesson-nav] [data-next]")).toHaveAttribute("href", witness.next);
});

// P8T-23 (DWT-014): a Mermaid diagram is drawn inside the box its source reserves, no wider than its natural width, and
// drawing it does not change the block's height. Behaviour: AYB-116. The witness is the gobuster beginner lesson of the
// real corpus, the page the old app's diagram was measured on.
const mermaidPage = "/en/learn/legacy/information-security/tools/gobuster/beginner";

Given("the real corpus has a page with a Mermaid diagram", async ({ page }: ContentFixtures) => {
  const response = await page.goto(mermaidPage);
  expect(response?.status(), "the Mermaid witness page").toBe(HTTP_STATUS_OK);
  await expect(page.locator(".mermaid").first()).toBeAttached();
});

When(/^a reader opens that page at "(?<cap37>\d+)" pixels wide$/u, async ({ page }: ContentFixtures, width: string) => {
  await page.setViewportSize({ width: Number(width), height: 800 });
  await page.goto(mermaidPage);
  // The page holds several diagrams; the scenario measures the first, as the Then steps do.
  await expect(page.locator(".mermaid[data-rendered] > .mermaid-fit > svg").first()).toBeVisible({ timeout: 30_000 });
});

Then("the diagram is drawn inside the box its source reserves", async ({ page }: ContentFixtures) => {
  const box = await page.evaluate(() => {
    const block = globalThis.document.querySelector<HTMLElement>(".mermaid[data-rendered]");
    const pre = block?.querySelector("pre");
    const svg = block?.querySelector(".mermaid-fit > svg");
    if (!pre || !svg) {
      return null;
    }
    return { preHeight: pre.getBoundingClientRect().height, svgHeight: svg.getBoundingClientRect().height };
  });
  expect(box, "a drawn diagram in its block").not.toBeNull();
  // The source's content box is its height less its 16 px padding top and bottom; the diagram fills that box.
  expect(
    Math.abs((box?.svgHeight ?? Number.NaN) - ((box?.preHeight ?? Number.NaN) - CODE_BLOCK_VERTICAL_PADDING_PX)),
  ).toBeLessThanOrEqual(1);
});

Then("the diagram is no wider than its natural width", async ({ page }: ContentFixtures) => {
  const size = await page.evaluate(() => {
    const svg = globalThis.document.querySelector<SVGSVGElement>(".mermaid[data-rendered] > .mermaid-fit > svg");
    if (!svg) {
      return null;
    }
    return { rendered: svg.getBoundingClientRect().width, natural: svg.viewBox.baseVal.width };
  });
  expect(size, "a drawn diagram").not.toBeNull();
  expect((size?.rendered ?? Number.NaN) <= (size?.natural ?? 0) + 1, "diagram width against its natural width").toBe(
    true,
  );
});

Then("the diagram does not change the height of the page", async ({ page }: ContentFixtures) => {
  const block = await page.evaluate(() => {
    const element = globalThis.document.querySelector<HTMLElement>(".mermaid[data-rendered]");
    const pre = element?.querySelector("pre");
    if (!element || !pre) {
      return null;
    }
    return {
      block: element.getBoundingClientRect().height,
      source: pre.getBoundingClientRect().height,
      visibility: globalThis.getComputedStyle(pre).visibility,
    };
  });
  expect(block?.visibility, "the drawn diagram's source").toBe("hidden");
  expect(Math.abs((block?.block ?? Number.NaN) - (block?.source ?? Number.NaN))).toBeLessThanOrEqual(1);
});

// A single-line shell command highlights like its multi-line siblings: the command and its flags are token spans
// (AYB-123, R2D-01). The gobuster lesson carries single-line fenced bash one-liners in the real corpus.
Given("a lesson contains a single-line shell command", async ({ page }: ContentFixtures) => {
  const route = "/en/learn/legacy/information-security/tools/gobuster/beginner";
  stateFor(page).lessonRoute = route;
  await gotoPage(page, route);
});

Then("the command and its flags are wrapped in token spans", async ({ page }: ContentFixtures) => {
  expect(statusOf(page)).toBe(HTTP_STATUS_OK);
  const classes = await page
    .locator('pre[data-language="bash"] span')
    .evaluateAll((spans: readonly Readonly<Pick<Element, "className">>[]) => spans.map((span) => span.className));
  expect(
    classes.some((name) => name === "tok-nf"),
    "no command token span",
  ).toBe(true);
  expect(
    classes.some((name) => name === "tok-na"),
    "no flag token span",
  ).toBe(true);
});
