// Real-corpus witnesses for the browser boundary. Each finder reads the content of apps/ayokoding-www by a rule, so
// no step copies a course, lesson, or path title from the fixture. The finders sort their candidates, so a Given and
// its When always resolve the same page.
import { promises } from "node:fs";
import path from "node:path";

import { browserFontConfigPath } from "#browser-fonts";

const DIRECT_COURSE_LESSON_SEGMENTS = 3;
const COURSE_ROUTE_FROM_LEARN_SEGMENTS = 4;
const MIN_LEARNING_PAGE_SEGMENTS = 2;
const MIN_PRIMARY_COURSE_PAGES = 2;
const MIN_PATH_PHASES = 2;
const SERVED_COURSE_LESSON_SEGMENTS = 5;

export const repoRoot = path.resolve(__dirname, "../../../../..");
const appRoot = path.join(repoRoot, "apps/ayokoding-www");
const contentRoot = path.join(appRoot, "content");
const coursesRoot = path.join(contentRoot, "en/learn/courses");
const manifestRoot = path.join(appRoot, "manifests");

// The font configuration the browsers launch with on Linux (browser-fonts.ts), read as the test input it is.
export async function readBrowserFontConfig(): Promise<string> {
  return promises.readFile(browserFontConfigPath(path.join(repoRoot, "apps/ayokoding-www-fe-e2e")), "utf8");
}

export interface CourseIndex {
  readonly slug: string;
  readonly route: string;
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly status: string;
  readonly prerequisites: readonly string[];
}

export interface LearningPage {
  readonly course: string;
  readonly slug: string;
  readonly kind: string;
  readonly route: string;
  readonly title: string;
  readonly weight: number;
  readonly text: string;
}

export interface PathWitness {
  readonly id: string;
  readonly route: string;
  readonly title: string;
  readonly phases: readonly (readonly string[])[];
  readonly courses: readonly string[];
  // The courses of the core phases, in manifest order: the courses a path's core is finished by.
  readonly core: readonly string[];
}

function frontmatterOf(text: string): string {
  const match = /^---\n(?<frontMatter>[\s\S]*?)\n---/u.exec(text);
  return match?.[1] ?? "";
}

function fieldOf(frontmatter: string, key: string): string {
  const value = new RegExp(`^${key}:[ \\t]*(.*)$`, "mu").exec(frontmatter)?.[1] ?? "";
  return value.trim().replace(/^"(?<value>.*)"$/u, "$1");
}

function isPublished(text: string): boolean {
  return /^draft:\s*false\s*$/mu.test(frontmatterOf(text));
}

interface FileEntry {
  readonly file: string;
  readonly isDirectory: boolean;
}

async function fileEntry(file: string): Promise<FileEntry> {
  const info = await promises.stat(file);
  return { file, isDirectory: info.isDirectory() };
}

// Produce file metadata in traversal order, without opening subsequent entries until requested.
async function* directoryEntries(dir: string, sorted: boolean): AsyncGenerator<FileEntry> {
  const names = await promises.readdir(dir);
  for (const name of sorted ? names.toSorted() : names) {
    yield fileEntry(path.join(dir, name));
  }
}

async function* filesUnder(dir: string, suffix: string, sorted: boolean): AsyncGenerator<string> {
  for await (const { file, isDirectory } of directoryEntries(dir, sorted)) {
    if (isDirectory) {
      yield* filesUnder(file, suffix, sorted);
    } else if (file.endsWith(suffix)) {
      yield file;
    }
  }
}

async function markdownFiles(dir: string): Promise<string[]> {
  const found: string[] = [];
  for await (const file of filesUnder(dir, ".md", false)) {
    found.push(file);
  }
  return found.toSorted();
}

interface SourceText {
  readonly file: string;
  readonly text: string;
}

async function readText(file: string): Promise<SourceText> {
  return { file, text: await promises.readFile(file, "utf8") };
}

// The consumer decides which file names qualify; reads stop as soon as its first match is found.
async function* sourceTexts(files: readonly string[]): AsyncGenerator<SourceText> {
  for (const file of files) {
    yield readText(file);
  }
}

interface CourseText {
  readonly entry: string;
  readonly text: string;
}

async function optionalCourseText(entry: string, relative: string): Promise<CourseText | undefined> {
  try {
    return { entry, text: await promises.readFile(path.join(coursesRoot, entry, relative), "utf8") };
  } catch {
    return undefined;
  }
}

async function* optionalCourseTexts(relative: string): AsyncGenerator<CourseText | undefined> {
  const entries = await promises.readdir(coursesRoot);
  for (const entry of entries.toSorted()) {
    yield optionalCourseText(entry, relative);
  }
}

// The `draftPathIndexRoutes` helper finds the English path index pages whose source is marked draft, in route order. A draft is not
// served, so the rule reads the source files rather than the served routes.
export async function draftPathIndexRoutes(): Promise<string[]> {
  const pathsRoot = path.join(contentRoot, "en/learn/paths");
  const files = await markdownFiles(pathsRoot);
  const routes: string[] = [];
  for await (const { file, text } of sourceTexts(
    files.filter((candidate) => path.basename(candidate) === "_index.md"),
  )) {
    if (/^draft:\s*true\s*$/mu.test(text)) {
      routes.push(`/en/${path.relative(path.join(contentRoot, "en"), path.dirname(file)).split(path.sep).join("/")}`);
    }
  }
  if (routes.length === 0) {
    throw new Error("no draft path index page in the real corpus");
  }
  return routes;
}

function slugList(value: string): string[] {
  return value
    .replaceAll(/^\[|\]$/gu, "")
    .split(",")
    .map((item) => item.trim().replace(/^"(?<value>.*)"$/u, "$1"))
    .filter((item) => item.length > 0);
}

let courseIndexesCache: Promise<CourseIndex[]> | undefined;
let learningCache: Promise<LearningPage[]> | undefined;
let coursePagesCache: Promise<LearningPage[]> | undefined;

// The `courseIndexes` helper lists the published course index pages in slug order.
async function loadCourseIndexes(): Promise<CourseIndex[]> {
  const indexes: CourseIndex[] = [];
  for await (const item of optionalCourseTexts("_index.md")) {
    if (item === undefined || !isPublished(item.text)) {
      continue;
    }
    const { entry, text } = item;
    const fm = frontmatterOf(text);
    indexes.push({
      slug: entry,
      route: `/en/learn/courses/${entry}`,
      title: fieldOf(fm, "title"),
      description: fieldOf(fm, "description"),
      category: fieldOf(fm, "category"),
      status: fieldOf(fm, "status"),
      prerequisites: slugList(fieldOf(fm, "prerequisites")),
    });
  }
  return indexes;
}

export async function courseIndexes(): Promise<CourseIndex[]> {
  courseIndexesCache ??= loadCourseIndexes();
  const pending = courseIndexesCache;
  try {
    return await pending;
  } catch (error) {
    if (courseIndexesCache === pending) {
      courseIndexesCache = undefined;
    }
    throw error;
  }
}

// The `coursePages` helper lists every published top-level course page (learning, drilling, and the rest), in course and slug order.
async function loadCoursePages(): Promise<LearningPage[]> {
  const pages: LearningPage[] = [];
  const files = await markdownFiles(coursesRoot);
  // The overview files are not stable named-lesson witnesses.
  const candidates = files.filter((file) => {
    const parts = path.relative(coursesRoot, file).split(path.sep);
    const leaf = parts[2] ?? "";
    return parts.length === DIRECT_COURSE_LESSON_SEGMENTS && leaf !== "_index.md" && leaf !== "overview.md";
  });
  for await (const { file, text } of sourceTexts(candidates)) {
    const [course = "", kind = "", leaf = ""] = path.relative(coursesRoot, file).split(path.sep);
    if (!isPublished(text)) {
      continue;
    }
    const fm = frontmatterOf(text);
    const slug = leaf.replace(/\.md$/u, "");
    pages.push({
      course,
      slug,
      kind,
      route: `/en/learn/courses/${course}/${kind}/${slug}`,
      title: fieldOf(fm, "title"),
      weight: Number(fieldOf(fm, "weight") || 0),
      text,
    });
  }
  return pages;
}

export async function coursePages(): Promise<LearningPage[]> {
  coursePagesCache ??= loadCoursePages();
  const pending = coursePagesCache;
  try {
    return await pending;
  } catch (error) {
    if (coursePagesCache === pending) {
      coursePagesCache = undefined;
    }
    throw error;
  }
}

// The `learningPages` helper lists the published learning pages, in course, weight, and slug order.
// servedLearnPages lists every published page under the English learn tree
// (courses and legacy), so a search result can be compared with its own title.
let servedLearnCache: Promise<LearningPage[]> | undefined;
async function loadServedLearnPages(): Promise<LearningPage[]> {
  const pages: LearningPage[] = [];
  const learnRoot = path.join(contentRoot, "en/learn");
  const files = await markdownFiles(learnRoot);
  const candidates = files.filter((file) => {
    const relative = path.relative(learnRoot, file).split(path.sep);
    const leaf = relative.at(-1);
    if (leaf === "_index.md" || leaf === "overview.md") {
      return false;
    }
    // The server answers deeper course paths with 404.
    return relative[0] !== "courses" || relative.length === COURSE_ROUTE_FROM_LEARN_SEGMENTS;
  });
  for await (const { file, text } of sourceTexts(candidates)) {
    const relative = path.relative(learnRoot, file).split(path.sep);
    if (!isPublished(text)) {
      continue;
    }
    const fm = frontmatterOf(text);
    const trail = relative.map((segment) => segment.replace(/\.md$/u, ""));
    const [top = ""] = relative;
    pages.push({
      course: top === "courses" ? (trail[1] ?? "") : "",
      slug: trail.at(-1) ?? "",
      kind: top === "courses" ? (trail[2] ?? "") : top,
      route: `/en/learn/${trail.join("/")}`,
      title: fieldOf(fm, "title"),
      weight: Number(fieldOf(fm, "weight") || 0),
      text,
    });
  }
  return pages;
}

export async function servedLearnPages(): Promise<LearningPage[]> {
  servedLearnCache ??= loadServedLearnPages();
  const pending = servedLearnCache;
  try {
    return await pending;
  } catch (error) {
    if (servedLearnCache === pending) {
      servedLearnCache = undefined;
    }
    throw error;
  }
}

// The `servedLearnPageWhere` helper returns the first published page under the English learn
// tree, courses or legacy, whose source satisfies the rule.
export async function servedLearnPageWhere(rule: (text: string) => boolean, reason: string): Promise<LearningPage> {
  const pages = await servedLearnPages();
  const found = pages.find((page) => rule(page.text));
  if (!found) {
    throw new Error(`no published learn page in the real corpus has ${reason}`);
  }
  return found;
}

// The `servedPageInLocaleWhere` helper returns the first published page under one locale's content tree, in relative-path order,
// whose source satisfies the rule. It reaches pages outside en/learn, such as the Indonesian konten-video tree.
// A section's _index.md is served at the section route, never at its own file name (/id/_index answers 404), so it is
// not a page here.
export async function servedPageInLocaleWhere(
  locale: string,
  rule: (text: string) => boolean,
  reason: string,
): Promise<{ route: string; text: string }> {
  const root = path.join(contentRoot, locale);
  const files = await markdownFiles(root);
  for await (const { file, text } of sourceTexts(
    files.filter((candidate) => path.basename(candidate) !== "_index.md"),
  )) {
    if (!isPublished(text) || !rule(text)) {
      continue;
    }
    const trail = path
      .relative(root, file)
      .split(path.sep)
      .map((segment) => segment.replace(/\.md$/u, ""));
    return { route: `/${locale}/${trail.join("/")}`, text };
  }
  throw new Error(`no published ${locale} page in the real corpus has ${reason}`);
}

async function loadLearningPages(): Promise<LearningPage[]> {
  const pages = await coursePages();
  return pages.filter((page) => page.kind === "learning");
}

export async function learningPages(): Promise<LearningPage[]> {
  learningCache ??= loadLearningPages();
  const pending = learningCache;
  try {
    return await pending;
  } catch (error) {
    if (learningCache === pending) {
      learningCache = undefined;
    }
    throw error;
  }
}

// The `nth` helper returns the item at an index, failing loudly when the real corpus has too few items for the witness.
export function nth<T>(items: readonly T[], index: number, reason: string): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error(`the real corpus has no item ${index} for ${reason}`);
  }
  return item;
}

// The `learningPageWhere` helper returns the first published learning page whose source satisfies the rule.
export async function learningPageWhere(rule: (text: string) => boolean, reason: string): Promise<LearningPage> {
  const pages = await learningPages();
  const found = pages.find((page) => rule(page.text));
  if (!found) {
    throw new Error(`no published learning page in the real corpus has ${reason}`);
  }
  return found;
}

// The `coursePageWhere` helper returns the first published course page, of any kind, whose source satisfies the rule.
export async function coursePageWhere(rule: (text: string) => boolean, reason: string): Promise<LearningPage> {
  const pages = await coursePages();
  const found = pages.find((page) => rule(page.text));
  if (!found) {
    throw new Error(`no published course page in the real corpus has ${reason}`);
  }
  return found;
}

// The `trackOverviewWhere` helper returns the first published track overview (the learning overview of a course) whose source
// satisfies the rule. The overview is served at its track route, learning/overview, as the router maps it.
export async function trackOverviewWhere(rule: (text: string) => boolean, reason: string): Promise<LearningPage> {
  for await (const item of optionalCourseTexts("learning/overview.md")) {
    if (item === undefined) {
      continue;
    }
    const { entry, text } = item;
    if (!isPublished(text) || !rule(text)) {
      continue;
    }
    return {
      course: entry,
      slug: "overview",
      kind: "learning",
      route: `/en/learn/courses/${entry}/learning/overview`,
      title: fieldOf(frontmatterOf(text), "title"),
      weight: 0,
      text,
    };
  }
  throw new Error(`no published track overview in the real corpus has ${reason}`);
}

// The `learningSectionWhere` helper returns the first course's published learning section index whose source satisfies the rule.
export async function learningSectionWhere(rule: (text: string) => boolean, reason: string): Promise<LearningPage> {
  for await (const item of optionalCourseTexts("learning/_index.md")) {
    if (item === undefined) {
      continue;
    }
    const { entry, text } = item;
    if (!isPublished(text) || !rule(text)) {
      continue;
    }
    return {
      course: entry,
      slug: "_index",
      kind: "learning",
      route: `/en/learn/courses/${entry}/learning`,
      title: fieldOf(frontmatterOf(text), "title"),
      weight: 0,
      text,
    };
  }
  throw new Error(`no published learning section in the real corpus has ${reason}`);
}

// The `subfolderLessonWhere` helper returns the first published learning lesson kept in a sub-folder of its track (learning/<folder>/<leaf>,
// such as learning/capstone/overview). Its completion key has three segments, which the browser must still store.
interface SubfolderText extends SourceText {
  readonly entry: string;
  readonly learningRoot: string;
}

async function* subfolderEntryTexts(entry: string): AsyncGenerator<SubfolderText> {
  const learningRoot = path.join(coursesRoot, entry, "learning");
  let files: string[];
  try {
    files = await markdownFiles(learningRoot);
  } catch {
    return;
  }
  const candidates = files.filter(
    (file) =>
      path.relative(learningRoot, file).split(path.sep).length >= MIN_LEARNING_PAGE_SEGMENTS &&
      path.basename(file) !== "_index.md",
  );
  for await (const { file, text } of sourceTexts(candidates)) {
    yield { entry, learningRoot, file, text };
  }
}

async function* subfolderTexts(): AsyncGenerator<SubfolderText> {
  const entries = await promises.readdir(coursesRoot);
  for (const entry of entries.toSorted()) {
    yield* subfolderEntryTexts(entry);
  }
}

export async function subfolderLessonWhere(rule: (text: string) => boolean, reason: string): Promise<LearningPage> {
  for await (const { entry, learningRoot, file, text } of subfolderTexts()) {
    const parts = path.relative(learningRoot, file).split(path.sep);
    if (!isPublished(text) || !rule(text)) {
      continue;
    }
    const slug = parts.map((segment) => segment.replace(/\.md$/u, "")).join("/");
    return {
      course: entry,
      slug,
      kind: "learning",
      route: `/en/learn/courses/${entry}/learning/${slug}`,
      title: fieldOf(frontmatterOf(text), "title"),
      weight: 0,
      text,
    };
  }
  throw new Error(`no published sub-folder lesson of a learning track in the real corpus has ${reason}`);
}

// The `primaryCourse` helper returns the first course with at least two published learning pages, with those pages in weight order.
export async function primaryCourse(): Promise<{ course: CourseIndex; pages: LearningPage[] }> {
  const indexes = await courseIndexes();
  const learning = indexes.length === 0 ? [] : await learningPages();
  for (const course of indexes) {
    const pages = learning
      .filter((page) => page.course === course.slug)
      .toSorted((a, b) => a.weight - b.weight || a.slug.localeCompare(b.slug));
    if (pages.length >= MIN_PRIMARY_COURSE_PAGES) {
      return { course, pages };
    }
  }
  throw new Error("no course in the real corpus has two published learning pages");
}

// The `courseWhere` helper returns the first published course index whose frontmatter satisfies the rule.
export async function courseWhere(rule: (course: CourseIndex) => boolean, reason: string): Promise<CourseIndex> {
  const indexes = await courseIndexes();
  const found = indexes.find((course) => rule(course));
  if (!found) {
    throw new Error(`no published course in the real corpus has ${reason}`);
  }
  return found;
}

// The `primaryPage` helper returns the learning page at an index of the primary course; the primary course has at least two.
export async function primaryPage(index: number): Promise<LearningPage> {
  const primary = await primaryCourse();
  return nth(primary.pages, index, "two learning pages of the primary course");
}

async function markdownFilesOrJson(dir: string): Promise<string[]> {
  const found: string[] = [];
  for await (const file of filesUnder(dir, ".json", true)) {
    found.push(file);
  }
  return found;
}

interface PhaseWitness {
  readonly kind: string | undefined;
  readonly courses: readonly string[];
}

interface ManifestWitness {
  readonly pathId: string;
  readonly title: string;
  readonly phases: readonly PhaseWitness[];
}

// The `phaseWitness` helper reads one phase's kind and its course slugs, keeping only the string slugs.
function phaseWitness(value: unknown): PhaseWitness {
  const fields = typeof value === "object" && value !== null ? value : {};
  const kind = "kind" in fields && typeof fields.kind === "string" ? fields.kind : undefined;
  const courses = "courses" in fields && Array.isArray(fields.courses) ? fields.courses : [];
  return { kind, courses: courses.filter((course: unknown): course is string => typeof course === "string") };
}

// The `manifestWitness` helper reads the fields the witness needs from one parsed manifest, and fails on a shape it does not know.
function manifestWitness(value: unknown): ManifestWitness {
  if (typeof value !== "object" || value === null || !("pathId" in value) || !("title" in value)) {
    throw new TypeError("path manifest lacks pathId or title");
  }
  if (typeof value.pathId !== "string" || typeof value.title !== "string") {
    throw new TypeError("path manifest pathId and title must be strings");
  }
  const phases: unknown = "phases" in value ? value.phases : [];
  if (!Array.isArray(phases)) {
    throw new TypeError("path manifest phases must be a list");
  }
  return { pathId: value.pathId, title: value.title, phases: phases.map((phase: unknown) => phaseWitness(phase)) };
}

// The `pathWitnesses` helper lists the path manifests with their phases' course slugs, in path-id order.
export async function pathWitnesses(): Promise<PathWitness[]> {
  const paths: PathWitness[] = [];
  const files = await markdownFilesOrJson(manifestRoot);
  for await (const { text } of sourceTexts(files)) {
    const parsed: unknown = JSON.parse(text);
    const manifest = manifestWitness(parsed);
    const phases = manifest.phases.map((phase) => phase.courses);
    const core = manifest.phases.filter((phase) => phase.kind === "core").flatMap((phase) => phase.courses);
    paths.push({
      id: manifest.pathId,
      route: `/en/learn/paths/${manifest.pathId}`,
      title: manifest.title,
      phases,
      courses: phases.flat(),
      core,
    });
  }
  return paths.toSorted((a, b) => a.id.localeCompare(b.id));
}

// The `pathWhere` helper returns the first path manifest with at least two phases, each holding a course.
export async function pathWhere(): Promise<PathWitness> {
  const paths = await pathWitnesses();
  const found = paths.find(
    (candidate) => candidate.phases.length >= MIN_PATH_PHASES && candidate.phases.every((phase) => phase.length > 0),
  );
  if (!found) {
    throw new Error("no path manifest in the real corpus has two non-empty phases");
  }
  return found;
}

// The `pathContaining` helper returns the first path whose phases hold the course, so a lesson opened through it is in that path.
export async function pathContaining(course: string): Promise<PathWitness> {
  const paths = await pathWitnesses();
  const found = paths.find((candidate) => candidate.courses.includes(course));
  if (!found) {
    throw new Error(`no path in the real corpus contains ${course}`);
  }
  return found;
}

// The `fenceLanguages` helper lists the language tags of the fenced blocks in a source.
export function fenceLanguages(text: string): string[] {
  return [...text.matchAll(/^```(?<language>[A-Za-z0-9_+.#-]*)/gmu)]
    .map((match: readonly string[]) => match[1] ?? "")
    .filter((tag) => tag.length > 0);
}

// The `longestFenceLine` helper returns the length of the longest line inside any fenced block of a source.
export function longestFenceLine(text: string): number {
  let longest = 0;
  for (const block of text.matchAll(/^```[^\n]*\n(?<body>[\s\S]*?)^```/gmu)) {
    for (const line of (block[1] ?? "").split("\n")) {
      longest = Math.max(longest, line.length);
    }
  }
  return longest;
}

// The `outsideFences` helper returns a source with its fenced code blocks removed, so structure rules never match code text.
export function outsideFences(text: string): string {
  return text.replaceAll(/^```[\s\S]*?^```/gmu, "");
}

// The `headingsOf` helper lists the second-level headings of a source, in order.
export function headingsOf(text: string): string[] {
  return [...text.matchAll(/^## (?<heading>.+)$/gmu)].map((match: readonly string[]) => (match[1] ?? "").trim());
}

// The `relativeFragmentLink` helper returns the first Markdown link in a source that is relative (not root-absolute, not external) and carries a fragment.
export function relativeFragmentLink(text: string): string | undefined {
  const match = /\]\((?![/#]|https?:|mailto:)(?<target>[^)\s]*#[^)\s]+)\)/u.exec(text);
  return match ? match[1] : undefined;
}

// Course order for the lesson pager witness (AC-22, P7-FE). The mirror follows the content loader
// (apps/ayokoding-www/internal/adapters/out/corpus/load.go) and the app's lesson sequence (internal/adapters/in/web/server.go): a section takes
// its route path as its slug, a learning or drilling page takes its kind-relative slug, and drafts and titleless sources
// are left out. The Go integration witness applies the same rule to the app's own loader.
interface OrderNode {
  readonly path: string;
  readonly slug: string;
  readonly weight: number;
  readonly title: string;
  readonly course: string;
  readonly kind: string;
  readonly draft: boolean;
  readonly isSection: boolean;
  readonly text: string;
}

export interface LessonWitness {
  route: string;
  prev: string;
  next: string;
  text: string;
}

const courseNodeCache = new Map<string, Promise<OrderNode[]>>();

// The `courseNodes` helper lists every loadable source of one course as a node of the app's content tree.
async function loadCourseNodes(course: string): Promise<OrderNode[]> {
  const courseDir = path.join(coursesRoot, course);
  const root = `learn/courses/${course}`;
  const nodes: OrderNode[] = [];
  const files = await markdownFiles(courseDir);
  for await (const { file, text } of sourceTexts(files)) {
    const rel = path.relative(courseDir, file).split(path.sep).join("/");
    const fm = frontmatterOf(text);
    const title = fieldOf(fm, "title");
    if (title === "") {
      continue;
    }
    const weight = Number(fieldOf(fm, "weight") || 0);
    const draft = /^draft:\s*true\s*$/mu.test(fm);
    const bare = rel.replace(/\.md$/u, "");
    if (path.posix.basename(rel) === "_index.md") {
      const dir = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
      const sectionPath = dir === "" ? root : `${root}/${dir}`;
      nodes.push({
        path: sectionPath,
        slug: sectionPath,
        weight,
        title,
        course,
        kind: "",
        draft,
        isSection: true,
        text,
      });
      continue;
    }
    const segments = bare.split("/");
    const [head = ""] = segments;
    // Root-level sources are course pages; learning and drilling sources are kind pages; any other source is generic.
    const sectionKind = head === "learning" || head === "drilling" ? head : "";
    const kind = segments.length === 1 ? "course" : sectionKind;
    let slug = `${root}/${bare}`;
    if (kind === "course") {
      slug = bare;
    }
    if (kind === "learning" || kind === "drilling") {
      const rest = bare.slice(kind.length + 1);
      slug = rest === "overview" ? kind : rest;
    }
    nodes.push({
      path: `${root}/${bare}`,
      slug,
      weight,
      title,
      course: kind === "" ? "" : course,
      kind,
      draft,
      isSection: false,
      text,
    });
  }
  return nodes;
}

async function courseNodes(course: string): Promise<OrderNode[]> {
  const cached = courseNodeCache.get(course);
  if (cached !== undefined) {
    return cached;
  }
  const pending = loadCourseNodes(course);
  courseNodeCache.set(course, pending);
  try {
    return await pending;
  } catch (error) {
    if (courseNodeCache.get(course) === pending) {
      courseNodeCache.delete(course);
    }
    throw error;
  }
}

// The `siblingOrder` helper applies the app's order between siblings: weight, then slug, then title (the loader's tie order).
function siblingOrder(a: OrderNode, b: OrderNode): number {
  if (a.weight !== b.weight) {
    return a.weight - b.weight;
  }
  if (a.slug !== b.slug) {
    return a.slug < b.slug ? -1 : 1;
  }
  if (a.title === b.title) {
    return 0;
  }
  return a.title < b.title ? -1 : 1;
}

function parentPathOf(route: string): string {
  return route.includes("/") ? route.slice(0, route.lastIndexOf("/")) : "";
}

// The `lessonOrderOf` helper follows the order the app's lesson pager walks a course, starting at its learning overview, else its first
// learning page, else its overview.
async function lessonOrderOf(course: string): Promise<OrderNode[]> {
  const nodes = await courseNodes(course);
  const root = `learn/courses/${course}`;
  const walk: OrderNode[] = [];
  const visit = (parent: string): void => {
    const children = nodes
      .filter((node) => node.path !== parent && !node.draft && parentPathOf(node.path) === parent)
      .toSorted(siblingOrder);
    for (const child of children) {
      if (child.isSection) {
        visit(child.path);
      } else {
        walk.push(child);
      }
    }
  };
  visit(root);
  let start = walk.findIndex((node) => node.path === `${root}/learning/overview`);
  if (start === -1) {
    start = walk.findIndex((node) => node.path.startsWith(`${root}/learning/`));
  }
  if (start === -1) {
    start = walk.findIndex((node) => node.path === `${root}/overview`);
  }
  return start === -1 ? [] : walk.slice(start);
}

// The `lessonWitnessWhere` helper returns the first lesson, in course and course order, whose source satisfies the rule and that has a
// lesson before and after it in the app's own course order. The lesson is served at course/kind/slug.
interface CourseOrder {
  readonly course: string;
  readonly order: readonly OrderNode[];
}

async function readCourseOrder(course: string): Promise<CourseOrder | undefined> {
  const info = await promises.stat(path.join(coursesRoot, course));
  if (!info.isDirectory()) {
    return undefined;
  }
  return { course, order: await lessonOrderOf(course) };
}

async function* courseOrders(): AsyncGenerator<CourseOrder | undefined> {
  const courses = await promises.readdir(coursesRoot);
  for (const course of courses.toSorted()) {
    yield readCourseOrder(course);
  }
}

export async function lessonWitnessWhere(rule: (text: string) => boolean, reason: string): Promise<LessonWitness> {
  for await (const item of courseOrders()) {
    if (item === undefined) {
      continue;
    }
    const { course, order } = item;
    for (let index = 1; index + 1 < order.length; index += 1) {
      const before = order[index - 1];
      const node = order[index];
      const after = order[index + 1];
      if (before === undefined || node === undefined || after === undefined) {
        continue;
      }
      const lessonKind = node.kind === "learning" || node.kind === "drilling";
      const servedAsLesson =
        node.path.split("/").length === SERVED_COURSE_LESSON_SEGMENTS && path.posix.basename(node.path) !== "overview";
      if (node.course !== course || !lessonKind || !servedAsLesson || !rule(node.text)) {
        continue;
      }
      return {
        route: `/en/${node.path}`,
        prev: `/en/${before.path}`,
        next: `/en/${after.path}`,
        text: node.text,
      };
    }
  }
  throw new Error(`no lesson in the real corpus has ${reason}`);
}
