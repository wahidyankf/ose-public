// Content-tree steps over HTTP for the HTTP boundary adapter. Every step is a GET through the request context; the
// addresses come from the real corpus by rule (support/tree.ts). No step drives a browser.
import { firstInSequence, inSequence } from "#support/sequence";
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import {
  HTTP_STATUS_OK,
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_NOT_FOUND,
  bodyOf,
  fetchText,
  statusOf,
} from "#support/http";
import type { TreePage } from "#support/tree";
import { corpusRoot, firstPageOfEachKind, linkedSections, nestedLesson, sectionChildren } from "#support/tree";

const { Given, When, Then } = createBdd();

type LinkedSection = Readonly<{ section: string; children: readonly string[] }>;

interface RequestFixtures {
  readonly request: Parameters<typeof fetchText>[0];
}

// Behaviour corpus binding (contract C13). The HTTP home runs the whole content-tree-routes feature on the real corpus.
// @scenario specs/apps/ayokoding/web/behaviours/content/content-tree-routes.feature: *

// treeScenario is the state one scenario carries from its Given steps through its Then steps.
interface TreeScenario {
  pages: TreePage[];
  replies: { status: number; body: string }[];
  collapsed: string;
  canonical: string;
  section: string;
  children: string[];
  specific: string;
  marker: string;
}

const scenarios = new WeakMap<object, TreeScenario>();

// The `scenarioOf` helper returns the content-tree state of the scenario, creating it on first use.
function scenarioOf(request: object): TreeScenario {
  const existing = scenarios.get(request);
  if (existing !== undefined) {
    return existing;
  }
  const created: TreeScenario = {
    pages: [],
    replies: [],
    collapsed: "",
    canonical: "",
    section: "",
    children: [],
    specific: "",
    marker: "",
  };
  scenarios.set(request, created);
  return created;
}

Given("the corpus holds the first page of each kind of authored page", async ({ request }: RequestFixtures) => {
  scenarioOf(request).pages = await firstPageOfEachKind();
});

When("a reader requests the canonical path of each of those pages", async ({ request }: RequestFixtures) => {
  const scenario = scenarioOf(request);
  scenario.replies = [];
  await inSequence(scenario.pages, async (page: Readonly<TreePage>) => {
    await fetchText(request, page.target);
    scenario.replies.push({ status: statusOf(request), body: bodyOf(request) });
  });
});

Then("every request answers 200", async ({ request }: RequestFixtures) => {
  const scenario = scenarioOf(request);
  expect(scenario.replies.length).toBeGreaterThan(0);
  for (const reply of scenario.replies) {
    expect(reply.status).toBe(HTTP_STATUS_OK);
  }
});

Then("each page is served in its own locale", async ({ request }: RequestFixtures) => {
  const scenario = scenarioOf(request);
  for (const [index, page] of scenario.pages.entries()) {
    expect(scenario.replies[index]?.body).toContain(`<html lang="${page.locale}"`);
  }
});

Given("a nested lesson sits in a folder under its learning track", async ({ request }: RequestFixtures) => {
  const nested = await nestedLesson();
  const scenario = scenarioOf(request);
  scenario.canonical = nested.canonical;
  scenario.collapsed = nested.collapsed;
});

When("a reader requests the lesson with that folder left out", async ({ request }: RequestFixtures) => {
  await fetchText(request, scenarioOf(request).collapsed);
});

Then("the lesson's full path answers 200", async ({ request }: RequestFixtures) => {
  await fetchText(request, scenarioOf(request).canonical);
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
});

Given("a section holds child pages with authored weights and titles", async ({ request }: RequestFixtures) => {
  const section = await sectionChildren();
  const scenario = scenarioOf(request);
  scenario.section = section.section;
  scenario.children = section.children;
});

When("a reader requests the section's path", async ({ request }: RequestFixtures) => {
  await fetchText(request, scenarioOf(request).section);
});

Then("the section lists each child in weight order, then by title", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  let last = -1;
  for (const child of scenarioOf(request).children) {
    const position = bodyOf(request).indexOf(`href="${child}"`);
    expect(position, `section misses the child link ${child}`).toBeGreaterThanOrEqual(0);
    expect(position, `child ${child} is out of order`).toBeGreaterThan(last);
    last = position;
  }
});

// The first linked section the section template serves: its body links every direct child, and its article renders.
Given("a section links each of its child pages in its authored body", async ({ request }: RequestFixtures) => {
  const candidate = await firstInSequence(await linkedSections(), async (section: Readonly<LinkedSection>) => {
    await fetchText(request, section.section);
    return statusOf(request) === HTTP_STATUS_OK && bodyOf(request).includes("<article");
  });
  if (candidate === undefined) {
    throw new Error("the real corpus holds no section whose body links every direct child");
  }
  const scenario = scenarioOf(request);
  scenario.section = candidate.section;
  scenario.children = candidate.children;
});

// The article must link each child exactly once, so no generated list repeats the authored body's list. The sidebar
// sits outside the article and is not counted.
Then("each child of the section is linked once in the page content", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  const body = bodyOf(request);
  const start = body.indexOf("<article");
  const end = body.indexOf("</article>");
  expect(start, "the section page has no article").toBeGreaterThanOrEqual(0);
  expect(end, "the section page has no article end").toBeGreaterThanOrEqual(start);
  const article = body.slice(start, end);
  for (const child of scenarioOf(request).children) {
    const count = article.split(`href="${child}"`).length - 1;
    expect(count, `section content links ${child} ${count} times, want once`).toBe(1);
  }
});

When("a reader requests the path {string}", async ({ request }: RequestFixtures, target: string) => {
  await fetchText(request, target);
});

Then("no response body names the corpus root", async ({ request }: RequestFixtures) => {
  for (const root of ["apps/ayokoding", "unit-repo", corpusRoot]) {
    expect(bodyOf(request), `response names ${root}`).not.toContain(root);
  }
});

// The edge in front of the app may refuse an encoded NUL byte with 400 before the request reaches the app. The app
// answers the localized 404 for the same path, so either refusal passes; the corpus-root step applies to both.
Then("the response status is 404 or 400", async ({ request }: RequestFixtures) => {
  expect([HTTP_STATUS_BAD_REQUEST, HTTP_STATUS_NOT_FOUND]).toContain(statusOf(request));
});

Given("a content page sits at the address of a specific route", async ({ request }: RequestFixtures) => {
  const scenario = scenarioOf(request);
  scenario.specific = "/en/learn/courses";
  scenario.marker = "<h1>Courses</h1>";
});

When("a reader requests that address", async ({ request }: RequestFixtures) => {
  await fetchText(request, scenarioOf(request).specific);
});

Then("the specific route's page answers", async ({ request }: RequestFixtures) => {
  expect(statusOf(request)).toBe(HTTP_STATUS_OK);
  expect(bodyOf(request)).toContain(scenarioOf(request).marker);
});

Then("the content page does not answer", async ({ request }: RequestFixtures) => {
  expect(bodyOf(request)).not.toContain("data-content-tree");
});
