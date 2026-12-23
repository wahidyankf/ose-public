// Browse and tools index steps over HTTP for the HTTP boundary adapter. Expected sections are read from the real
// corpus on disk, so the page is checked against the content it serves, not against a copy of it.
import { inSequence } from "#support/sequence";
import { promises } from "node:fs";
import path from "node:path";
import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import { expectDefined } from "#support/assertions";
import { HTTP_STATUS_OK, bodyOf, fetchText, statusOf } from "#support/http";
import { corpusRoot } from "#support/tree";

const EXPECTED_ENGLISH_SECTION_COUNT = 2;
const EXPECTED_INDONESIAN_SECTION_COUNT = 3;

const { Given, When, Then } = createBdd();

interface RequestFixtures {
  readonly request: Parameters<typeof fetchText>[0];
}

// Behaviour corpus binding (contract C13). The HTTP home runs the whole entry-pages-http feature.
// @scenario specs/apps/ayokoding/web/behaviours/navigation/entry-pages-http.feature: *

interface Reply {
  status: number;
  body: string;
}

// The `replies` constant keeps the page each locale answered in the current scenario, keyed by the request context.
const replies = new WeakMap<object, Map<string, Reply>>();

const locales = ["en", "id"] as const;
type Locale = (typeof locales)[number];
const otherLocale: Record<Locale, Locale> = { en: "id", id: "en" };

// The `tools` constant is the tools index copy the previous site's translations define for each locale.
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

interface Section {
  readonly slug: string;
  readonly title: string;
  readonly weight: number;
}

// The `corpusSections` helper lists a locale's top-level sections from the corpus on disk, in tree order (weight, then title).
// A section is a directory whose _index.md is published; a draft section is left out.
async function readSection(localeRoot: string, name: string): Promise<Section | undefined> {
  const index = path.join(localeRoot, name, "_index.md");
  try {
    await promises.access(index);
  } catch {
    return undefined;
  }
  const text = await promises.readFile(index, "utf8");
  const front = text.split(/^---$/mu)[1] ?? "";
  if (/^draft:\s*true\s*$/mu.test(front)) {
    return undefined;
  }
  const title = /^title:\s*"?(?<title>[^"\n]+?)"?\s*$/mu.exec(front)?.[1] ?? name;
  const weight = Number(/^weight:\s*(?<weight>\d+)\s*$/mu.exec(front)?.[1] ?? 0);
  return { slug: name, title, weight };
}

async function corpusSections(locale: string): Promise<Section[]> {
  const localeRoot = path.join(corpusRoot, locale);
  const entries = await promises.readdir(localeRoot, { withFileTypes: true });
  const sections = await Promise.all(
    entries
      .filter((entry: Readonly<{ isDirectory: () => boolean }>) => entry.isDirectory())
      .map(async (entry: Readonly<{ name: string }>): Promise<Section | undefined> =>
        readSection(localeRoot, entry.name),
      ),
  );
  return sections
    .filter((section) => section !== undefined)
    .toSorted(
      (a: Readonly<Pick<Section, "title" | "weight">>, b: Readonly<Pick<Section, "title" | "weight">>) =>
        a.weight - b.weight || a.title.localeCompare(b.title),
    );
}

function pagesFor(request: object): Map<string, Reply> {
  const pages = replies.get(request);
  expectDefined(pages, "no index page was requested");
  return pages;
}

When("a reader requests the browse page of each locale", async ({ request }: RequestFixtures) => {
  const pages = new Map<string, Reply>();
  await inSequence(locales, async (locale) => {
    await fetchText(request, `/${locale}/browse`);
    pages.set(locale, { status: statusOf(request), body: bodyOf(request) });
  });
  replies.set(request, pages);
});

Then(
  "each page lists exactly its locale's sections with links in that locale",
  async ({ request }: RequestFixtures) => {
    const pages = pagesFor(request);
    await Promise.all(
      locales.map(async (locale): Promise<void> => {
        const page = pages.get(locale);
        expectDefined(page, `${locale} response was recorded`);
        expect(page.status, `${locale} browse status`).toBe(HTTP_STATUS_OK);
        const sections = await corpusSections(locale);
        const listed = [...page.body.matchAll(/data-browse-section="(?<section>[^"]*)"/gu)].map(
          (match: readonly string[]) => match[1],
        );
        expect(listed, `${locale} browse sections`).toEqual(
          sections.map((section: Readonly<Pick<Section, "slug">>) => section.slug),
        );
        for (const section of sections) {
          expect(page.body).toContain(`href="/${locale}/${section.slug}"`);
        }
        expect(page.body).not.toContain(`href="/${otherLocale[locale]}/`);
      }),
    );
  },
);

When("a reader requests the tools index in a locale", async ({ request }: RequestFixtures) => {
  const pages = new Map<string, Reply>();
  await inSequence(locales, async (locale) => {
    await fetchText(request, `/${locale}/tools`);
    pages.set(locale, { status: statusOf(request), body: bodyOf(request) });
  });
  replies.set(request, pages);
});

Then("both tools appear with that locale's link text and description", async ({ request }: RequestFixtures) => {
  const pages = pagesFor(request);
  for (const locale of locales) {
    const page = pages.get(locale);
    expectDefined(page, `${locale} response was recorded`);
    expect(page.status, `${locale} tools status`).toBe(HTTP_STATUS_OK);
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

Then("each link opens its tool page", async ({ request }: RequestFixtures) => {
  const pages = pagesFor(request);
  await inSequence(locales, async (locale) => {
    const page = pages.get(locale);
    expectDefined(page, `${locale} response was recorded`);
    const captured = [...page.body.matchAll(/href="(?<path>\/(?:en|id)\/tools\/[^"]+)"/gu)].map(
      (m: readonly string[]) => m[1],
    );
    const links = [...new Set(captured.filter((link): link is string => link !== undefined))];
    expect(links.length, `${locale} tool links`).toBe(tools[locale].length);
    await inSequence(links, async (link) => {
      await fetchText(request, link);
      expect(statusOf(request), link).toBe(HTTP_STATUS_OK);
    });
  });
});

// The Background step of the feature is the shared "the app is running" step in common.steps.ts.
Given("the English tree has two top-level sections and the Indonesian tree has three", async () => {
  const english = await corpusSections("en");
  expect(english.length).toBe(EXPECTED_ENGLISH_SECTION_COUNT);
  const indonesian = await corpusSections("id");
  expect(indonesian.length).toBe(EXPECTED_INDONESIAN_SECTION_COUNT);
});
