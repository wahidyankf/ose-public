// Real-corpus witnesses for the HTTP boundary. The routes are the witnesses recorded in
// evidence/P3-E2E/moved-scenario-verification.md. The text an assertion expects is read from the witness file itself,
// by rule, so no assertion copies a title, description, or sentence from the fixture.
import { promises } from "node:fs";
import path from "node:path";

const contentRoot = path.resolve(__dirname, "../../../../ayokoding-www/content");

// The `lessonRoute` constant is a published lesson of the real corpus. Lesson pages declare no description, so the
// description witness is courseRoute, whose course index declares one.
export const lessonRoute = "/en/learn/courses/just-enough-python/learning/beginner";
export const lessonFile = "en/learn/courses/just-enough-python/learning/beginner.md";

// The `courseRoute` constant is a published course of the real corpus that declares a title and a description.
export const courseRoute = "/en/learn/courses/sql-essentials";
export const courseFile = "en/learn/courses/sql-essentials/_index.md";

// The `legacyRoute` constant is a published legacy leaf of the real corpus. Section _index.md files serve no route.
export const legacyRoute = "/en/learn/legacy/software-engineering/overview";
export const legacyFile = "en/learn/legacy/software-engineering/overview.md";

async function witnessText(relative: string): Promise<string> {
  return promises.readFile(path.join(contentRoot, relative), "utf8");
}

// The `frontmatterDeclared` helper reports whether a witness file declares one top-level frontmatter field.
export async function frontmatterDeclared(relative: string, key: string): Promise<boolean> {
  return new RegExp(`^${key}:`, "mu").test(await witnessText(relative));
}

// The `frontmatterValue` helper returns one top-level frontmatter field of a witness file.
async function frontmatterValue(relative: string, key: string): Promise<string> {
  const match = new RegExp(`^${key}:\\s*"?([^"\\n]+?)"?\\s*$`, "mu").exec(await witnessText(relative));
  if (!match) {
    throw new Error(`witness ${relative} declares no ${key}`);
  }
  return (match[1] ?? "").trim();
}

// The `frontmatterTitle` helper returns the title a witness file declares.
export async function frontmatterTitle(relative: string): Promise<string> {
  return frontmatterValue(relative, "title");
}

// The `frontmatterDescription` helper returns the description a witness file declares.
export async function frontmatterDescription(relative: string): Promise<string> {
  return frontmatterValue(relative, "description");
}

// The `firstHeadingHTML` helper returns the first second-level heading of a witness file as the server writes it into HTML:
// the characters the Go renderer escapes are escaped the same way, so the assertion matches served bytes.
export async function firstHeadingHTML(relative: string): Promise<string> {
  const match = /^## (?<heading>.+)$/mu.exec(await witnessText(relative));
  if (!match) {
    throw new Error(`witness ${relative} has no second-level heading`);
  }
  return (match[1] ?? "")
    .trim()
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&#34;")
    .replaceAll("'", "&#39;");
}
