// Rule-found addresses for the content-tree scenarios. Every address comes from the real corpus by rule, never from a
// copied title, so the assertions follow the corpus as it changes. The rules mirror the Go unit and integration glue.
import { promises } from "node:fs";
import path from "node:path";
import { expectDefined } from "#support/assertions";

const MIN_COURSE_SOURCE_SEGMENTS = 4;
const LEARN_COURSES_PREFIX_SEGMENTS = 2;
const COURSE_OVERVIEW_PARTS = 2;
const DIRECT_COURSE_LESSON_PARTS = 3;
const NESTED_COURSE_LESSON_PARTS = 4;
const MIN_SECTION_CHILDREN = 2;

const contentRoot = path.resolve(__dirname, "../../../../ayokoding-web/content");

// TreeSource is one published Markdown source: its locale, its path below the locale with .md, and its frontmatter.
export interface TreeSource {
  readonly locale: string;
  readonly rel: string;
  readonly title: string;
  readonly weight: number;
}

// TreePage is one canonical address a scenario requests, with the locale its page is served in.
export interface TreePage {
  target: string;
  locale: string;
}

// The `byteOrder` helper compares two strings by code unit, the order the Go glue sorts by.
function byteOrder(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

// The `frontmatterOf` helper returns the top-level frontmatter fields of one source as text values.
function frontmatterOf(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const lines = text.split("\n");
  if ((lines[0] ?? "").trim() !== "---") {
    return fields;
  }
  for (const line of lines.slice(1)) {
    if (line.trim() === "---") {
      break;
    }
    const match = /^(?<key>[a-zA-Z_]+):\s*(?<value>.*?)\s*$/u.exec(line);
    if (match) {
      const key = match.groups?.key;
      expectDefined(key, "frontmatter key capture exists");
      fields[key] = (match[2] ?? "").replace(/^"(?<value>.*)"$/u, "$1");
    }
  }
  return fields;
}

// The `publishedSources` helper lists every published Markdown source under the content root, sorted by locale and path. Drafts
// and sources without a title are left out, as the served tree leaves them out.
async function readPublishedSource(name: string): Promise<TreeSource | undefined> {
  const slash = name.indexOf("/");
  if (!name.endsWith(".md") || slash === -1) {
    return undefined;
  }
  const fields = frontmatterOf(await promises.readFile(path.join(contentRoot, name), "utf8"));
  if (fields.draft === "true" || fields.title === undefined || fields.title === "") {
    return undefined;
  }
  return {
    locale: name.slice(0, slash),
    rel: name
      .slice(slash + 1)
      .split(path.sep)
      .join("/"),
    title: fields.title,
    weight: Number(fields.weight ?? 0) || 0,
  };
}

async function* publishedSourceEntries(): AsyncGenerator<TreeSource | undefined> {
  for (const name of await promises.readdir(contentRoot, { recursive: true, encoding: "utf8" })) {
    yield readPublishedSource(name);
  }
}

export async function publishedSources(): Promise<TreeSource[]> {
  const sources: TreeSource[] = [];
  for await (const source of publishedSourceEntries()) {
    if (source !== undefined) {
      sources.push(source);
    }
  }
  return sources.toSorted((a, b) => byteOrder(`${a.locale}/${a.rel}`, `${b.locale}/${b.rel}`));
}

// The `isIndex` helper reports whether a source is a section's _index.md.
export function isIndex(source: TreeSource): boolean {
  return source.rel.endsWith("/_index.md") || source.rel === "_index.md";
}

// The `address` helper returns the canonical route of a source: its path below the locale, with _index naming its folder.
export function address(source: TreeSource): string {
  let route = source.rel.replace(/\.md$/u, "");
  if (route.endsWith("/_index")) {
    route = route.slice(0, -"/_index".length);
  }
  if (route === "_index") {
    route = "";
  }
  return route === "" ? `/${source.locale}` : `/${source.locale}/${route}`;
}

// The `coursePart` helper returns the segments below learn/courses/<course>/ of a source, or undefined.
function coursePart(source: TreeSource): string[] | undefined {
  const parts = source.rel.split("/");
  if (parts.length < MIN_COURSE_SOURCE_SEGMENTS || parts[0] !== "learn" || parts[1] !== "courses") {
    return undefined;
  }
  return parts.slice(LEARN_COURSES_PREFIX_SEGMENTS);
}

// The `firstOf` helper returns the first source, in path order, that matches a rule.
function firstOf(sources: readonly TreeSource[], match: (source: TreeSource) => boolean): TreeSource {
  const found = sources.find((source) => match(source));
  if (!found) {
    throw new Error("the real corpus holds no source for one authored kind");
  }
  return found;
}

// The `firstPageOfEachKind` helper returns one canonical page per authored kind: a root page, a course overview, a section, a
// lesson, a nested lesson, a legacy page, a rants page, and an Indonesian page.
export async function firstPageOfEachKind(): Promise<TreePage[]> {
  const sources = await publishedSources();
  const kinds: ((source: TreeSource) => boolean)[] = [
    (s) => s.locale === "en" && !s.rel.includes("/") && !isIndex(s),
    (s) => s.locale === "en" && coursePart(s)?.length === COURSE_OVERVIEW_PARTS && coursePart(s)?.[1] === "overview.md",
    (s) =>
      s.locale === "en" &&
      coursePart(s)?.length === DIRECT_COURSE_LESSON_PARTS &&
      coursePart(s)?.[1] === "learning" &&
      isIndex(s),
    (s) =>
      s.locale === "en" &&
      coursePart(s)?.length === DIRECT_COURSE_LESSON_PARTS &&
      coursePart(s)?.[1] === "learning" &&
      !isIndex(s),
    (s) =>
      s.locale === "en" &&
      coursePart(s)?.length === NESTED_COURSE_LESSON_PARTS &&
      coursePart(s)?.[1] === "learning" &&
      !isIndex(s),
    (s) => s.locale === "en" && s.rel.startsWith("learn/legacy/") && !isIndex(s),
    (s) => s.locale === "en" && s.rel.startsWith("rants/") && !isIndex(s),
    (s) => s.locale === "id" && !isIndex(s),
  ];
  return kinds.map((match) => {
    const source = firstOf(sources, match);
    return { target: address(source), locale: source.locale };
  });
}

// The `nestedLesson` helper returns a nested lesson and its address with the folder left out, when that collapsed address is free.
export async function nestedLesson(): Promise<{ canonical: string; collapsed: string }> {
  const sources = await publishedSources();
  const known = new Set(sources.map((s) => `${s.locale}/${s.rel}`));
  for (const source of sources) {
    const parts = coursePart(source);
    if (
      source.locale !== "en" ||
      parts?.length !== NESTED_COURSE_LESSON_PARTS ||
      parts[1] !== "learning" ||
      isIndex(source)
    ) {
      continue;
    }
    const collapsed = `learn/courses/${parts[0]}/learning/${path.posix.basename(source.rel)}`;
    if (known.has(`en/${collapsed}.md`) || known.has(`en/${collapsed}/_index.md`)) {
      continue;
    }
    return { canonical: address(source), collapsed: `/en/${collapsed}` };
  }
  throw new Error("the real corpus holds no nested lesson whose collapsed address is free");
}

// The `directChildren` helper lists the visible direct children of a section in its locale: its pages, and the section indexes one
// folder below it. The section's own index is left out. It mirrors the Go glue's directChildSources.
function directChildren(sources: readonly TreeSource[], section: TreeSource): TreeSource[] {
  const dir = path.posix.dirname(section.rel);
  return sources.filter((candidate) => {
    if (candidate.locale !== section.locale || candidate.rel === section.rel) {
      return false;
    }
    if (path.posix.dirname(candidate.rel) === dir && !isIndex(candidate)) {
      return true;
    }
    return isIndex(candidate) && path.posix.dirname(path.posix.dirname(candidate.rel)) === dir;
  });
}

// The `sectionChildren` helper returns a section with at least two direct children and its child addresses in expected order: by
// weight, then by title. The order comes from the frontmatter, not from the served page.
export async function sectionChildren(): Promise<{ section: string; children: string[] }> {
  const sources = await publishedSources();
  for (const section of sources) {
    const parts = coursePart(section);
    if (
      section.locale !== "en" ||
      parts?.length !== DIRECT_COURSE_LESSON_PARTS ||
      parts[1] !== "learning" ||
      !isIndex(section)
    ) {
      continue;
    }
    const children = directChildren(sources, section);
    if (children.length < MIN_SECTION_CHILDREN) {
      continue;
    }
    children.sort((a, b) => (a.weight === b.weight ? byteOrder(a.title, b.title) : a.weight - b.weight));
    return { section: address(section), children: children.map((source) => address(source)) };
  }
  throw new Error("the real corpus holds no section with two direct children");
}

// The `linkedSections` helper lists, in source order, every section in any locale whose authored body links each of its direct
// children, with the children's addresses. The authored body is read raw, as the Go glue reads it. A section is
// usable only once the section template serves it, which the step checks over HTTP.
interface LinkedSection {
  readonly section: string;
  readonly children: string[];
}

async function linkedSection(section: TreeSource, sources: readonly TreeSource[]): Promise<LinkedSection | undefined> {
  if (!isIndex(section)) {
    return undefined;
  }
  const children = directChildren(sources, section);
  if (children.length < MIN_SECTION_CHILDREN) {
    return undefined;
  }
  const raw = await promises.readFile(path.join(contentRoot, section.locale, section.rel), "utf8");
  if (!children.every((child) => raw.includes(`(${address(child)})`))) {
    return undefined;
  }
  return { section: address(section), children: children.map((source) => address(source)) };
}

async function* linkedSectionEntries(sources: readonly TreeSource[]): AsyncGenerator<LinkedSection | undefined> {
  for (const section of sources) {
    yield linkedSection(section, sources);
  }
}

export async function linkedSections(): Promise<{ section: string; children: string[] }[]> {
  const sources = await publishedSources();
  const found: { section: string; children: string[] }[] = [];
  for await (const item of linkedSectionEntries(sources)) {
    if (item !== undefined) {
      found.push(item);
    }
  }
  return found;
}

// The `corpusRoot` constant is the absolute content root, for the check that no response names it.
export const corpusRoot = contentRoot;
