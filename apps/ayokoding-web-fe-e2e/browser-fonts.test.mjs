// Checks the font configuration that every Linux browser launches with, on every pull request. It checks one defect
// class: a comment that is not terminated, holds two hyphens in a row, or ends in a hyphen (as in "--->", which an XML
// parser rejects). Fontconfig drops a file with that defect without a visible error. This file does not parse the whole
// XML. The browser-side spec tests/e2e/font-environment.spec.ts parses the whole file with DOMParser in the e2e lane.
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { browserEnv, browserFontConfigPath } from "./browser-fonts.ts";

const COMMENT_OPEN = "<!--";
const COMMENT_CLOSE = "-->";
const FORBIDDEN_IN_COMMENT = "--";
const TRAILING_IN_COMMENT = "-";
const APP_DIR = import.meta.dirname;

/**
 * The first comment defect in an XML text, or null when every comment is terminated and clean. A defect is an
 * unterminated comment, two hyphens in a row inside a comment, or a comment ending in a hyphen, as in "--->".
 * @param {string} text - the XML text to check
 * @returns {string | null} the problem, or null when no comment has a defect
 */
function commentProblem(text) {
  let start = text.indexOf(COMMENT_OPEN);
  while (start !== -1) {
    const bodyStart = start + COMMENT_OPEN.length;
    const end = text.indexOf(COMMENT_CLOSE, bodyStart);
    if (end === -1) {
      return "an unterminated comment";
    }
    const body = text.slice(bodyStart, end);
    if (body.includes(FORBIDDEN_IN_COMMENT)) {
      return "a comment with two hyphens in a row";
    }
    if (body.endsWith(TRAILING_IN_COMMENT)) {
      return "a comment ending in a hyphen";
    }
    start = text.indexOf(COMMENT_OPEN, end + COMMENT_CLOSE.length);
  }
  return null;
}

test("the comments in the font configuration the browsers load have no defect", async () => {
  assert.equal(commentProblem(await readFile(browserFontConfigPath(APP_DIR), "utf8")), null);
});

test("a comment with two hyphens in a row is caught, as in the original broken comment", () => {
  assert.equal(
    commentProblem("<fontconfig>\n  <!-- as a command-line flag does: --flag -->\n</fontconfig>"),
    "a comment with two hyphens in a row",
  );
});

test("a comment that ends in a hyphen is caught, as an XML parser rejects it", () => {
  assert.equal(commentProblem("<fontconfig><!-- ends with dash ---></fontconfig>"), "a comment ending in a hyphen");
});

test("an unterminated comment is caught", () => {
  assert.equal(commentProblem("<fontconfig><!-- open</fontconfig>"), "an unterminated comment");
});

test("a double hyphen added to the real configuration is caught", async () => {
  const text = await readFile(browserFontConfigPath(APP_DIR), "utf8");
  const mutant = text.replace("command-line flag", "--command-line flag");
  assert.notEqual(mutant, text);
  assert.equal(commentProblem(mutant), "a comment with two hyphens in a row");
});

test("the browser environment names the file the browsers load", () => {
  const env = browserEnv({}, APP_DIR);
  if (globalThis.process.platform === "linux") {
    assert.equal(env.FONTCONFIG_FILE, browserFontConfigPath(APP_DIR));
  } else {
    assert.equal(env.FONTCONFIG_FILE, undefined);
  }
});
