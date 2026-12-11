// Rule-found addresses for the content-tree scenarios. Every address comes from the real corpus by rule, never from a
// copied title, so the assertions follow the corpus as it changes. The rules mirror the Go unit and integration glue.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const contentRoot = path.resolve(__dirname, "../../../../ayokoding-web/content");

// TreeSource is one published Markdown source: its locale, its path below the locale with .md, and its frontmatter.
export type TreeSource = {
  locale: string;
  rel: string;
  title: string;
  weight: number;
};

// TreePage is one canonical address a scenario requests, with the locale its page is served in.
export type TreePage = {
  target: string;
  locale: string;
};

// byteOrder compares two strings by code unit, the order the Go glue sorts by.
function byteOrder(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// frontmatterOf returns the top-level frontmatter fields of one source as text values.
function frontmatterOf(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const lines = text.split("\n");
  if ((lines[0] ?? "").trim() !== "---") return fields;
  for (const line of lines.slice(1)) {
    if (line.trim() === "---") break;
    const match = /^([a-zA-Z_]+):\s*(.*?)\s*$/.exec(line);
    if (match) fields[match[1] as string] = (match[2] ?? "").replace(/^"(.*)"$/, "$1");
  }
  return fields;
}

// publishedSources lists every published Markdown source under the content root, sorted by locale and path. Drafts
// and sources without a title are left out, as the served tree leaves them out.
export function publishedSources(): TreeSource[] {
  const sources: TreeSource[] = [];
  for (const name of readdirSync(contentRoot, { recursive: true }) as string[]) {
    if (!name.endsWith(".md")) continue;
    const slash = name.indexOf("/");
    if (slash < 0) continue;
    const fields = frontmatterOf(readFileSync(path.join(contentRoot, name), "utf8"));
    if (fields.draft === "true" || !fields.title) continue;
    sources.push({
      locale: name.slice(0, slash),
      rel: name
        .slice(slash + 1)
        .split(path.sep)
        .join("/"),
      title: fields.title,
      weight: Number(fields.weight ?? 0) || 0,
    });
  }
  return sources.sort((a, b) => byteOrder(`${a.locale}/${a.rel}`, `${b.locale}/${b.rel}`));
}

// isIndex reports whether a source is a section's _index.md.
export function isIndex(source: TreeSource): boolean {
  return source.rel.endsWith("/_index.md") || source.rel === "_index.md";
}

// address is the canonical route of a source: its path below the locale, with _index naming its folder.
export function address(source: TreeSource): string {
  let route = source.rel.replace(/\.md$/, "");
  if (route.endsWith("/_index")) route = route.slice(0, -"/_index".length);
  if (route === "_index") route = "";
  return route === "" ? `/${source.locale}` : `/${source.locale}/${route}`;
}

// coursePart returns the segments below learn/courses/<course>/ of a source, or undefined.
function coursePart(source: TreeSource): string[] | undefined {
  const parts = source.rel.split("/");
  if (parts.length < 4 || parts[0] !== "learn" || parts[1] !== "courses") return undefined;
  return parts.slice(2);
}

// firstOf returns the first source, in path order, that matches a rule.
function firstOf(sources: TreeSource[], match: (source: TreeSource) => boolean): TreeSource {
  const found = sources.find(match);
  if (!found) throw new Error("the real corpus holds no source for one authored kind");
  return found;
}

// firstPageOfEachKind returns one canonical page per authored kind: a root page, a course overview, a section, a
// lesson, a nested lesson, a legacy page, a rants page, and an Indonesian page.
export function firstPageOfEachKind(): TreePage[] {
  const sources = publishedSources();
  const kinds: ((source: TreeSource) => boolean)[] = [
    (s) => s.locale === "en" && !s.rel.includes("/") && !isIndex(s),
    (s) => s.locale === "en" && coursePart(s)?.length === 2 && coursePart(s)?.[1] === "overview.md",
    (s) => s.locale === "en" && coursePart(s)?.length === 3 && coursePart(s)?.[1] === "learning" && isIndex(s),
    (s) => s.locale === "en" && coursePart(s)?.length === 3 && coursePart(s)?.[1] === "learning" && !isIndex(s),
    (s) => s.locale === "en" && coursePart(s)?.length === 4 && coursePart(s)?.[1] === "learning" && !isIndex(s),
    (s) => s.locale === "en" && s.rel.startsWith("learn/legacy/") && !isIndex(s),
    (s) => s.locale === "en" && s.rel.startsWith("rants/") && !isIndex(s),
    (s) => s.locale === "id" && !isIndex(s),
  ];
  return kinds.map((match) => {
    const source = firstOf(sources, match);
    return { target: address(source), locale: source.locale };
  });
}

// nestedLesson returns a nested lesson and its address with the folder left out, when that collapsed address is free.
export function nestedLesson(): { canonical: string; collapsed: string } {
  const sources = publishedSources();
  const known = new Set(sources.map((s) => `${s.locale}/${s.rel}`));
  for (const source of sources) {
    const parts = coursePart(source);
    if (source.locale !== "en" || parts?.length !== 4 || parts[1] !== "learning" || isIndex(source)) continue;
    const collapsed = `learn/courses/${parts[0]}/learning/${path.posix.basename(source.rel)}`;
    if (known.has(`en/${collapsed}.md`) || known.has(`en/${collapsed}/_index.md`)) continue;
    return { canonical: address(source), collapsed: `/en/${collapsed}` };
  }
  throw new Error("the real corpus holds no nested lesson whose collapsed address is free");
}

// directChildren lists the visible direct children of a section in its locale: its pages, and the section indexes one
// folder below it. The section's own index is left out. It mirrors the Go glue's directChildSources.
function directChildren(sources: TreeSource[], section: TreeSource): TreeSource[] {
  const dir = path.posix.dirname(section.rel);
  return sources.filter((candidate) => {
    if (candidate.locale !== section.locale || candidate.rel === section.rel) return false;
    if (path.posix.dirname(candidate.rel) === dir && !isIndex(candidate)) return true;
    return isIndex(candidate) && path.posix.dirname(path.posix.dirname(candidate.rel)) === dir;
  });
}

// sectionChildren returns a section with at least two direct children and its child addresses in expected order: by
// weight, then by title. The order comes from the frontmatter, not from the served page.
export function sectionChildren(): { section: string; children: string[] } {
  const sources = publishedSources();
  for (const section of sources) {
    const parts = coursePart(section);
    if (section.locale !== "en" || parts?.length !== 3 || parts[1] !== "learning" || !isIndex(section)) continue;
    const children = directChildren(sources, section);
    if (children.length < 2) continue;
    children.sort((a, b) => (a.weight !== b.weight ? a.weight - b.weight : byteOrder(a.title, b.title)));
    return { section: address(section), children: children.map(address) };
  }
  throw new Error("the real corpus holds no section with two direct children");
}

// linkedSections lists, in source order, every section in any locale whose authored body links each of its direct
// children, with the children's addresses. The authored body is read raw, as the Go glue reads it. A section is
// usable only once the section template serves it, which the step checks over HTTP.
export function linkedSections(): { section: string; children: string[] }[] {
  const sources = publishedSources();
  const found: { section: string; children: string[] }[] = [];
  for (const section of sources) {
    if (!isIndex(section)) continue;
    const children = directChildren(sources, section);
    if (children.length < 2) continue;
    const raw = readFileSync(path.join(contentRoot, section.locale, section.rel), "utf8");
    if (!children.every((child) => raw.includes(`(${address(child)})`))) continue;
    found.push({ section: address(section), children: children.map(address) });
  }
  return found;
}

// corpusRoot is the absolute content root, for the check that no response names it.
export const corpusRoot = contentRoot;
