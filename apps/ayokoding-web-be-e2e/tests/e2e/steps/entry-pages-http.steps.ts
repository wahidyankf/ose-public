// Browse and tools index steps over HTTP for the HTTP boundary adapter. Expected sections are read from the real
// corpus on disk, so the page is checked against the content it serves, not against a copy of it.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createBdd } from "playwright-bdd";
import { expect, type APIRequestContext } from "@playwright/test";
import { bodyOf, fetchText, statusOf } from "../support/http";
import { corpusRoot } from "../support/tree";

const { Given, When, Then } = createBdd();

// Behaviour corpus binding (contract C13). The HTTP home runs the whole entry-pages-http feature.
// @scenario specs/apps/ayokoding/web/behaviours/navigation/entry-pages-http.feature: *

type Reply = { status: number; body: string };

// replies keeps the page each locale answered in the current scenario, keyed by the request context.
const replies = new WeakMap<APIRequestContext, Map<string, Reply>>();

const locales = ["en", "id"] as const;
type Locale = (typeof locales)[number];
const otherLocale: Record<Locale, Locale> = { en: "id", id: "en" };

// tools is the tools index copy the previous site's translations define for each locale.
const tools: Record<Locale, { slug: string; link: string; desc: string }[]> = {
  en: [
    {
      slug: "cost-of-living-calculator",
      link: "Cost of Living Calculator",
      desc: "Compare monthly living costs, savings, and the minimum role needed across cities.",
    },
    {
      slug: "ai-benchmark",
      link: "AI Model Benchmark",
      desc: "Compare coding models by independently measured capability tier and API price, and find substitutes in Command Code or OpenCode Go.",
    },
  ],
  id: [
    {
      slug: "cost-of-living-calculator",
      link: "Kalkulator Biaya Hidup",
      desc: "Bandingkan biaya hidup bulanan, tabungan, dan jabatan minimum yang dibutuhkan di berbagai kota.",
    },
    {
      slug: "ai-benchmark",
      link: "Tolok Ukur Model AI",
      desc: "Bandingkan model koding berdasarkan tingkat kemampuan yang diukur independen dan harga API, serta cari pengganti di Command Code atau OpenCode Go.",
    },
  ],
};

type Section = { slug: string; title: string; weight: number };

// corpusSections lists a locale's top-level sections from the corpus on disk, in tree order (weight, then title).
// A section is a directory whose _index.md is published; a draft section is left out.
function corpusSections(locale: string): Section[] {
  const localeRoot = path.join(corpusRoot, locale);
  const sections: Section[] = [];
  for (const entry of readdirSync(localeRoot, { withFileTypes: true })) {
    const index = path.join(localeRoot, entry.name, "_index.md");
    if (!entry.isDirectory() || !existsSync(index)) continue;
    const front = readFileSync(index, "utf8").split(/^---$/m)[1] ?? "";
    if (/^draft:\s*true\s*$/m.test(front)) continue;
    const title = /^title:\s*"?([^"\n]+?)"?\s*$/m.exec(front)?.[1] ?? entry.name;
    const weight = Number(/^weight:\s*(\d+)\s*$/m.exec(front)?.[1] ?? 0);
    sections.push({ slug: entry.name, title, weight });
  }
  return sections.sort((a, b) => a.weight - b.weight || a.title.localeCompare(b.title));
}

function pagesFor(request: APIRequestContext): Map<string, Reply> {
  const pages = replies.get(request);
  expect(pages, "no index page was requested").toBeDefined();
  return pages as Map<string, Reply>;
}

When("a reader requests the browse page of each locale", async ({ request }) => {
  const pages = new Map<string, Reply>();
  for (const locale of locales) {
    await fetchText(request, `/${locale}/browse`);
    pages.set(locale, { status: statusOf(request), body: bodyOf(request) });
  }
  replies.set(request, pages);
});

Then("each page lists exactly its locale's sections with links in that locale", async ({ request }) => {
  const pages = pagesFor(request);
  for (const locale of locales) {
    const page = pages.get(locale) as Reply;
    expect(page.status, `${locale} browse status`).toBe(200);
    const sections = corpusSections(locale);
    const listed = [...page.body.matchAll(/data-browse-section="([^"]*)"/g)].map((match) => match[1]);
    expect(listed, `${locale} browse sections`).toEqual(sections.map((section) => section.slug));
    for (const section of sections) {
      expect(page.body).toContain(`href="/${locale}/${section.slug}"`);
    }
    expect(page.body).not.toContain(`href="/${otherLocale[locale]}/`);
  }
});

When("a reader requests the tools index in a locale", async ({ request }) => {
  const pages = new Map<string, Reply>();
  for (const locale of locales) {
    await fetchText(request, `/${locale}/tools`);
    pages.set(locale, { status: statusOf(request), body: bodyOf(request) });
  }
  replies.set(request, pages);
});

Then("both tools appear with that locale's link text and description", async ({ request }) => {
  const pages = pagesFor(request);
  for (const locale of locales) {
    const page = pages.get(locale) as Reply;
    expect(page.status, `${locale} tools status`).toBe(200);
    for (const tool of tools[locale]) {
      expect(page.body).toContain(tool.link);
      expect(page.body).toContain(tool.desc);
      expect(page.body).toContain(`href="/${locale}/tools/${tool.slug}"`);
    }
    for (const tool of tools[otherLocale[locale]]) {
      expect(page.body).not.toContain(tool.link);
    }
  }
});

Then("each link opens its tool page", async ({ request }) => {
  const pages = pagesFor(request);
  for (const locale of locales) {
    const page = pages.get(locale) as Reply;
    const captured = [...page.body.matchAll(/href="(\/(?:en|id)\/tools\/[^"]+)"/g)].map((m) => m[1]);
    const links = [...new Set(captured.filter((link): link is string => link !== undefined))];
    expect(links.length, `${locale} tool links`).toBe(tools[locale].length);
    for (const link of links) {
      await fetchText(request, link);
      expect(statusOf(request), link).toBe(200);
    }
  }
});

// The Background step of the feature is the shared "the app is running" step in common.steps.ts.
Given("the English tree has two top-level sections and the Indonesian tree has three", async () => {
  expect(corpusSections("en").length).toBe(2);
  expect(corpusSections("id").length).toBe(3);
});
