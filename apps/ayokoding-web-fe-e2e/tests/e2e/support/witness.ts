// Real-corpus witnesses for the browser boundary. Each finder reads the content of apps/ayokoding-www by a rule, so
// no step copies a course, lesson, or path title from the fixture. The finders sort their candidates, so a Given and
// its When always resolve the same page.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const wwwRoot = path.resolve(__dirname, "../../../../ayokoding-www");
const contentRoot = path.join(wwwRoot, "content");
const coursesRoot = path.join(contentRoot, "en/learn/courses");
const manifestRoot = path.join(wwwRoot, "src/features/course-paths/manifests");

export type CourseIndex = {
  slug: string;
  route: string;
  title: string;
  description: string;
  category: string;
  status: string;
  prerequisites: string[];
};

export type LearningPage = {
  course: string;
  slug: string;
  kind: string;
  route: string;
  title: string;
  weight: number;
  text: string;
};

export type PathWitness = {
  id: string;
  route: string;
  title: string;
  phases: string[][];
  courses: string[];
  // The courses of the core phases, in manifest order: the courses a path's core is finished by.
  core: string[];
};

function frontmatterOf(text: string): string {
  const match = /^---\n([\s\S]*?)\n---/.exec(text);
  return match?.[1] ?? "";
}

function fieldOf(frontmatter: string, key: string): string {
  const value = new RegExp(`^${key}:[ \\t]*(.*)$`, "m").exec(frontmatter)?.[1] ?? "";
  return value.trim().replace(/^"(.*)"$/, "$1");
}

function isPublished(text: string): boolean {
  return /^draft:\s*false\s*$/m.test(frontmatterOf(text));
}

function markdownFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      found.push(...markdownFiles(full));
    } else if (entry.endsWith(".md")) {
      found.push(full);
    }
  }
  return found.sort();
}

// draftPathIndexRoutes finds the English path index pages whose source is marked draft, in route order. A draft is not
// served, so the rule reads the source files rather than the served routes.
export function draftPathIndexRoutes(): string[] {
  const pathsRoot = path.join(contentRoot, "en/learn/paths");
  const routes = markdownFiles(pathsRoot)
    .filter((file) => path.basename(file) === "_index.md" && /^draft:\s*true\s*$/m.test(readFileSync(file, "utf8")))
    .map((file) => `/en/${path.relative(path.join(contentRoot, "en"), path.dirname(file)).split(path.sep).join("/")}`);
  if (routes.length === 0) throw new Error("no draft path index page in the real corpus");
  return routes;
}

function slugList(value: string): string[] {
  return value
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((item) => item.trim().replace(/^"(.*)"$/, "$1"))
    .filter((item) => item.length > 0);
}

let courseIndexesCache: CourseIndex[] | undefined;
let learningCache: LearningPage[] | undefined;
let coursePagesCache: LearningPage[] | undefined;

// courseIndexes lists the published course index pages in slug order.
export function courseIndexes(): CourseIndex[] {
  if (courseIndexesCache === undefined) {
    courseIndexesCache = [];
    for (const entry of readdirSync(coursesRoot).sort()) {
      const file = path.join(coursesRoot, entry, "_index.md");
      let text: string;
      try {
        text = readFileSync(file, "utf8");
      } catch {
        continue;
      }
      if (!isPublished(text)) continue;
      const fm = frontmatterOf(text);
      courseIndexesCache.push({
        slug: entry,
        route: `/en/learn/courses/${entry}`,
        title: fieldOf(fm, "title"),
        description: fieldOf(fm, "description"),
        category: fieldOf(fm, "category"),
        status: fieldOf(fm, "status"),
        prerequisites: slugList(fieldOf(fm, "prerequisites")),
      });
    }
  }
  return courseIndexesCache;
}

// coursePages lists every published top-level course page (learning, drilling, and the rest), in course and slug order.
export function coursePages(): LearningPage[] {
  if (coursePagesCache === undefined) {
    coursePagesCache = [];
    for (const file of markdownFiles(coursesRoot)) {
      const parts = path.relative(coursesRoot, file).split(path.sep);
      const [course = "", kind = "", leaf = ""] = parts;
      // Overview files map to track routes that do not serve every course, so
      // they are not stable witnesses; only named lessons are candidates.
      if (parts.length !== 3 || leaf === "_index.md" || leaf === "overview.md") continue;
      const text = readFileSync(file, "utf8");
      if (!isPublished(text)) continue;
      const fm = frontmatterOf(text);
      const slug = leaf.replace(/\.md$/, "");
      coursePagesCache.push({
        course,
        slug,
        kind,
        route: `/en/learn/courses/${course}/${kind}/${slug}`,
        title: fieldOf(fm, "title"),
        weight: Number(fieldOf(fm, "weight") || 0),
        text,
      });
    }
  }
  return coursePagesCache;
}

// learningPages lists the published learning pages, in course, weight, and slug order.
// servedLearnPages lists every published page under the English learn tree
// (courses and legacy), so a search result can be compared with its own title.
let servedLearnCache: LearningPage[] | undefined;
export function servedLearnPages(): LearningPage[] {
  if (servedLearnCache === undefined) {
    servedLearnCache = [];
    const learnRoot = path.join(contentRoot, "en/learn");
    for (const file of markdownFiles(learnRoot)) {
      const relative = path.relative(learnRoot, file).split(path.sep);
      if (relative[relative.length - 1] === "_index.md" || relative[relative.length - 1] === "overview.md") continue;
      // Course lessons are served at course/kind/slug only; deeper course paths answer 404.
      if (relative[0] === "courses" && relative.length !== 4) continue;
      const text = readFileSync(file, "utf8");
      if (!isPublished(text)) continue;
      const fm = frontmatterOf(text);
      const trail = relative.map((segment) => segment.replace(/\.md$/, ""));
      const [top = ""] = relative;
      servedLearnCache.push({
        course: top === "courses" ? (trail[1] ?? "") : "",
        slug: trail[trail.length - 1] ?? "",
        kind: top === "courses" ? (trail[2] ?? "") : top,
        route: `/en/learn/${trail.join("/")}`,
        title: fieldOf(fm, "title"),
        weight: Number(fieldOf(fm, "weight") || 0),
        text,
      });
    }
  }
  return servedLearnCache;
}

// servedLearnPageWhere returns the first published page under the English learn
// tree, courses or legacy, whose source satisfies the rule.
export function servedLearnPageWhere(rule: (text: string) => boolean, reason: string): LearningPage {
  const found = servedLearnPages().find((page) => rule(page.text));
  if (!found) throw new Error(`no published learn page in the real corpus has ${reason}`);
  return found;
}

// servedPageInLocaleWhere returns the first published page under one locale's content tree, in relative-path order,
// whose source satisfies the rule. It reaches pages outside en/learn, such as the Indonesian konten-video tree.
// A section's _index.md is served at the section route, never at its own file name (/id/_index answers 404), so it is
// not a page here.
export function servedPageInLocaleWhere(
  locale: string,
  rule: (text: string) => boolean,
  reason: string,
): { route: string; text: string } {
  const root = path.join(contentRoot, locale);
  for (const file of markdownFiles(root).sort()) {
    if (path.basename(file) === "_index.md") continue;
    const text = readFileSync(file, "utf8");
    if (!isPublished(text) || !rule(text)) continue;
    const trail = path
      .relative(root, file)
      .split(path.sep)
      .map((segment) => segment.replace(/\.md$/, ""));
    return { route: `/${locale}/${trail.join("/")}`, text };
  }
  throw new Error(`no published ${locale} page in the real corpus has ${reason}`);
}

export function learningPages(): LearningPage[] {
  if (learningCache === undefined) {
    learningCache = coursePages().filter((page) => page.kind === "learning");
  }
  return learningCache;
}

// nth returns the item at an index, failing loudly when the real corpus has too few items for the witness.
export function nth<T>(items: readonly T[], index: number, reason: string): T {
  const item = items[index];
  if (item === undefined) throw new Error(`the real corpus has no item ${index} for ${reason}`);
  return item;
}

// learningPageWhere returns the first published learning page whose source satisfies the rule.
export function learningPageWhere(rule: (text: string) => boolean, reason: string): LearningPage {
  const found = learningPages().find((page) => rule(page.text));
  if (!found) throw new Error(`no published learning page in the real corpus has ${reason}`);
  return found;
}

// coursePageWhere returns the first published course page, of any kind, whose source satisfies the rule.
export function coursePageWhere(rule: (text: string) => boolean, reason: string): LearningPage {
  const found = coursePages().find((page) => rule(page.text));
  if (!found) throw new Error(`no published course page in the real corpus has ${reason}`);
  return found;
}

// trackOverviewWhere returns the first published track overview (the learning overview of a course) whose source
// satisfies the rule. The overview is served at its track route, learning/overview, as the router maps it.
export function trackOverviewWhere(rule: (text: string) => boolean, reason: string): LearningPage {
  for (const entry of readdirSync(coursesRoot).sort()) {
    const file = path.join(coursesRoot, entry, "learning", "overview.md");
    let text: string;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    if (!isPublished(text) || !rule(text)) continue;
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

// learningSectionWhere returns the first course's published learning section index whose source satisfies the rule.
export function learningSectionWhere(rule: (text: string) => boolean, reason: string): LearningPage {
  for (const entry of readdirSync(coursesRoot).sort()) {
    const file = path.join(coursesRoot, entry, "learning", "_index.md");
    let text: string;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    if (!isPublished(text) || !rule(text)) continue;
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

// subfolderLessonWhere returns the first published learning lesson kept in a sub-folder of its track (learning/<folder>/<leaf>,
// such as learning/capstone/overview). Its completion key has three segments, which the browser must still store.
export function subfolderLessonWhere(rule: (text: string) => boolean, reason: string): LearningPage {
  for (const entry of readdirSync(coursesRoot).sort()) {
    const learningRoot = path.join(coursesRoot, entry, "learning");
    let files: string[];
    try {
      files = markdownFiles(learningRoot);
    } catch {
      continue;
    }
    for (const file of files) {
      const parts = path.relative(learningRoot, file).split(path.sep);
      if (parts.length < 2 || path.basename(file) === "_index.md") continue;
      const text = readFileSync(file, "utf8");
      if (!isPublished(text) || !rule(text)) continue;
      const slug = parts.map((segment) => segment.replace(/\.md$/, "")).join("/");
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
  }
  throw new Error(`no published sub-folder lesson of a learning track in the real corpus has ${reason}`);
}

// primaryCourse is the first course with at least two published learning pages, with those pages in weight order.
export function primaryCourse(): { course: CourseIndex; pages: LearningPage[] } {
  for (const course of courseIndexes()) {
    const pages = learningPages()
      .filter((page) => page.course === course.slug)
      .sort((a, b) => a.weight - b.weight || a.slug.localeCompare(b.slug));
    if (pages.length >= 2) return { course, pages };
  }
  throw new Error("no course in the real corpus has two published learning pages");
}

// courseWhere returns the first published course index whose frontmatter satisfies the rule.
export function courseWhere(rule: (course: CourseIndex) => boolean, reason: string): CourseIndex {
  const found = courseIndexes().find(rule);
  if (!found) throw new Error(`no published course in the real corpus has ${reason}`);
  return found;
}

// pathWitnesses lists the path manifests with their phases' course slugs, in path-id order.
export function pathWitnesses(): PathWitness[] {
  const paths: PathWitness[] = [];
  for (const file of markdownFilesOrJson(manifestRoot)) {
    const manifest = JSON.parse(readFileSync(file, "utf8")) as {
      pathId: string;
      title: string;
      phases?: { kind?: string; courses?: string[] }[];
    };
    const phases = (manifest.phases ?? []).map((phase) => phase.courses ?? []);
    const core = (manifest.phases ?? [])
      .filter((phase) => phase.kind === "core")
      .flatMap((phase) => phase.courses ?? []);
    paths.push({
      id: manifest.pathId,
      route: `/en/learn/paths/${manifest.pathId}`,
      title: manifest.title,
      phases,
      courses: phases.flat(),
      core,
    });
  }
  return paths.sort((a, b) => a.id.localeCompare(b.id));
}

// primaryPage returns the learning page at an index of the primary course; the primary course has at least two.
export function primaryPage(index: number): LearningPage {
  return nth(primaryCourse().pages, index, "two learning pages of the primary course");
}

// pathWhere returns the first path manifest with at least two phases, each holding a course.
export function pathWhere(): PathWitness {
  const found = pathWitnesses().find(
    (paths) => paths.phases.length >= 2 && paths.phases.every((phase) => phase.length > 0),
  );
  if (!found) throw new Error("no path manifest in the real corpus has two non-empty phases");
  return found;
}

// pathContaining returns the first path whose phases hold the course, so a lesson opened through it is in that path.
export function pathContaining(course: string): PathWitness {
  const found = pathWitnesses().find((paths) => paths.courses.includes(course));
  if (!found) throw new Error(`no path in the real corpus contains ${course}`);
  return found;
}

function markdownFilesOrJson(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      found.push(...markdownFilesOrJson(full));
    } else if (entry.endsWith(".json")) {
      found.push(full);
    }
  }
  return found;
}

// fenceLanguages lists the language tags of the fenced blocks in a source.
export function fenceLanguages(text: string): string[] {
  return [...text.matchAll(/^```([A-Za-z0-9_+.#-]*)/gm)].map((match) => match[1] ?? "").filter((tag) => tag.length > 0);
}

// longestFenceLine is the length of the longest line inside any fenced block of a source.
export function longestFenceLine(text: string): number {
  let longest = 0;
  for (const block of text.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)) {
    for (const line of (block[1] ?? "").split("\n")) {
      longest = Math.max(longest, line.length);
    }
  }
  return longest;
}

// outsideFences returns a source with its fenced code blocks removed, so structure rules never match code text.
export function outsideFences(text: string): string {
  return text.replace(/^```[\s\S]*?^```/gm, "");
}

// headingsOf lists the second-level headings of a source, in order.
export function headingsOf(text: string): string[] {
  return [...text.matchAll(/^## (.+)$/gm)].map((match) => (match[1] ?? "").trim());
}

// relativeFragmentLink returns the first Markdown link in a source that is relative (not root-absolute, not external) and carries a fragment.
export function relativeFragmentLink(text: string): string | undefined {
  const match = /\]\((?![/#]|https?:|mailto:)([^)\s]*#[^)\s]+)\)/.exec(text);
  return match ? match[1] : undefined;
}

// Course order for the lesson pager witness (AC-22, P7-FE). The mirror follows the content loader
// (apps/ayokoding-web/internal/content/load.go) and the app's lesson sequence (internal/web/server.go): a section takes
// its route path as its slug, a learning or drilling page takes its kind-relative slug, and drafts and titleless sources
// are left out. The Go integration witness applies the same rule to the app's own loader.
type OrderNode = {
  path: string;
  slug: string;
  weight: number;
  title: string;
  course: string;
  kind: string;
  draft: boolean;
  isSection: boolean;
  text: string;
};

export type LessonWitness = {
  route: string;
  prev: string;
  next: string;
  text: string;
};

const courseNodeCache = new Map<string, OrderNode[]>();

// courseNodes lists every loadable source of one course as a node of the app's content tree.
function courseNodes(course: string): OrderNode[] {
  const cached = courseNodeCache.get(course);
  if (cached !== undefined) return cached;
  const courseDir = path.join(coursesRoot, course);
  const root = `learn/courses/${course}`;
  const nodes: OrderNode[] = [];
  for (const file of markdownFiles(courseDir)) {
    const rel = path.relative(courseDir, file).split(path.sep).join("/");
    const text = readFileSync(file, "utf8");
    const fm = frontmatterOf(text);
    const title = fieldOf(fm, "title");
    if (title === "") continue;
    const weight = Number(fieldOf(fm, "weight") || 0);
    const draft = /^draft:\s*true\s*$/m.test(fm);
    const bare = rel.replace(/\.md$/, "");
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
    const kind = segments.length === 1 ? "course" : head === "learning" || head === "drilling" ? head : "";
    let slug = `${root}/${bare}`;
    if (kind === "course") slug = bare;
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
  courseNodeCache.set(course, nodes);
  return nodes;
}

// siblingOrder is the app's order between siblings: weight, then slug, then title (the loader's tie order).
function siblingOrder(a: OrderNode, b: OrderNode): number {
  if (a.weight !== b.weight) return a.weight - b.weight;
  if (a.slug !== b.slug) return a.slug < b.slug ? -1 : 1;
  if (a.title === b.title) return 0;
  return a.title < b.title ? -1 : 1;
}

// lessonOrderOf is the order the app's lesson pager walks a course, starting at its learning overview, else its first
// learning page, else its overview.
function lessonOrderOf(course: string): OrderNode[] {
  const nodes = courseNodes(course);
  const root = `learn/courses/${course}`;
  const walk: OrderNode[] = [];
  const visit = (parent: string): void => {
    const children = nodes
      .filter((node) => node.path !== parent && !node.draft && parentPathOf(node.path) === parent)
      .sort(siblingOrder);
    for (const child of children) {
      if (child.isSection) visit(child.path);
      else walk.push(child);
    }
  };
  visit(root);
  let start = walk.findIndex((node) => node.path === `${root}/learning/overview`);
  if (start === -1) start = walk.findIndex((node) => node.path.startsWith(`${root}/learning/`));
  if (start === -1) start = walk.findIndex((node) => node.path === `${root}/overview`);
  return start === -1 ? [] : walk.slice(start);
}

function parentPathOf(route: string): string {
  return route.includes("/") ? route.slice(0, route.lastIndexOf("/")) : "";
}

// lessonWitnessWhere returns the first lesson, in course and course order, whose source satisfies the rule and that has a
// lesson before and after it in the app's own course order. The lesson is served at course/kind/slug.
export function lessonWitnessWhere(rule: (text: string) => boolean, reason: string): LessonWitness {
  for (const course of readdirSync(coursesRoot).sort()) {
    if (!statSync(path.join(coursesRoot, course)).isDirectory()) continue;
    const order = lessonOrderOf(course);
    for (let index = 1; index + 1 < order.length; index += 1) {
      const before = order[index - 1];
      const node = order[index];
      const after = order[index + 1];
      if (before === undefined || node === undefined || after === undefined) continue;
      const lessonKind = node.kind === "learning" || node.kind === "drilling";
      const servedAsLesson = node.path.split("/").length === 5 && path.posix.basename(node.path) !== "overview";
      if (node.course !== course || !lessonKind || !servedAsLesson || !rule(node.text)) continue;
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
