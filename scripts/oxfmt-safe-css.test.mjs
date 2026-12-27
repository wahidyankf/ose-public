import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import test from "node:test";
import {
  materializeCssGraph,
  approvedLoaders,
  assertOpenedFile,
  callableMethod,
  checkedFile,
  importParts,
  inspectCssGraph,
  walkRules,
} from "./oxfmt-safe-css.mjs";

const EXPECTED_GRAPH_SIZE = 2;
const ANSWER = 7;
const NOT_A_STRING = 42;
const SHARED_GRAPH_SIZE = 3;

/**
 * @param {unknown[]} rules
 * @returns {{ walkAtRules: (visit: (rule: unknown) => void) => void }}
 */
function fakeAst(rules) {
  return {
    walkAtRules(visit) {
      for (const rule of rules) {
        visit(rule);
      }
    },
  };
}

test("walks static CSS and refuses transitive executable directives", () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-css-graph-"));
  try {
    writeFileSync(nodePath.join(root, "a.css"), '@import "./b.css";\n/* @plugin "ignored" */\n');
    writeFileSync(nodePath.join(root, "b.css"), '.a { content: "@config ignored"; }\n');
    assert.equal(inspectCssGraph(root, "a.css").size, EXPECTED_GRAPH_SIZE);
    writeFileSync(nodePath.join(root, "b.css"), '@source "../../outside/*.tsx";\n');
    assert.throws(() => inspectCssGraph(root, "a.css"), /outside/u);
    writeFileSync(nodePath.join(root, "b.css"), '@source inline("p-2 flex");\n');
    assert.equal(inspectCssGraph(root, "a.css").size, EXPECTED_GRAPH_SIZE);
    writeFileSync(nodePath.join(root, "b.css"), '@plugin "./payload.js";\n');
    assert.throws(() => inspectCssGraph(root, "a.css"), /Executable/u);
    writeFileSync(nodePath.join(root, "b.css"), '@\\70 lugin "./payload.js";\n');
    assert.throws(() => inspectCssGraph(root, "a.css"), /Escaped|At-rule without name/u);
    writeFileSync(nodePath.join(root, "b.css"), '@import "./a.css";\n');
    assert.throws(() => inspectCssGraph(root, "a.css"), /cycle/u);
    symlinkSync("/etc/passwd", nodePath.join(root, "link.css"));
    writeFileSync(nodePath.join(root, "a.css"), '@import "./link.css";\n');
    assert.throws(() => inspectCssGraph(root, "a.css"), /symlink/u);
    symlinkSync("/etc", nodePath.join(root, "link-dir"));
    writeFileSync(nodePath.join(root, "a.css"), '@source "./link-dir/*.json";\n');
    assert.throws(() => inspectCssGraph(root, "a.css"), /symlink/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/**
 * @param {Record<string, string>} files
 * @param {(root: string) => void} body
 */
function cssRoot(files, body) {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-css-edge-"));
  try {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(nodePath.dirname(nodePath.join(root, name)), { recursive: true });
      writeFileSync(nodePath.join(root, name), text);
    }
    body(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("callableMethod refuses a target without the method and binds the method it is given", () => {
  assert.throws(() => callableMethod(null, "parse"), /Missing formatter method: parse/u);
  assert.throws(() => callableMethod({}, "parse"), /Missing formatter method: parse/u);
  assert.equal(callableMethod({ answer: () => ANSWER }, "answer")(), ANSWER);
});

test("walkRules refuses a directive that is not a rule and visits each rule", () => {
  /** @type {string[]} */
  const seen = [];
  walkRules(fakeAst([{ name: "import", params: '"a.css"' }]), (rule) => seen.push(rule.name));
  assert.deepEqual(seen, ["import"]);
  assert.throws(
    () => walkRules(fakeAst([{ name: 1 }]), () => assert.fail("a refused rule is never visited")),
    /Unexpected CSS directive/u,
  );
});

test("assertOpenedFile accepts the checked file and refuses any other descriptor or path", () => {
  const expected = { ino: 1, dev: 1 };
  const regular = { isFile: () => true, ino: 1, dev: 1 };
  assert.doesNotThrow(() => assertOpenedFile(expected, regular, "/x/a.css", "/x/a.css"));
  assert.throws(
    () => assertOpenedFile(expected, { ...regular, isFile: () => false }, "/x/a.css", "/x/a.css"),
    /identity changed/u,
  );
  assert.throws(() => assertOpenedFile(expected, { ...regular, ino: 2 }, "/x/a.css", "/x/a.css"), /identity changed/u);
  assert.throws(() => assertOpenedFile(expected, { ...regular, dev: 2 }, "/x/a.css", "/x/a.css"), /identity changed/u);
  assert.throws(() => assertOpenedFile(expected, regular, "/x/b.css", "/x/a.css"), /identity changed/u);
});

test("importParts reads the quoted path and keeps the rest of the directive as its suffix", () => {
  assert.deepEqual(importParts('"a.css"'), { specifier: "a.css", suffix: "" });
  assert.deepEqual(importParts("'b.css' layer(base)"), { specifier: "b.css", suffix: " layer(base)" });
  assert.throws(() => importParts("bare.css"), /unescaped quoted path/u);
  assert.throws(() => importParts('"a.css"x'), /unescaped quoted path/u);
});

test("approvedLoaders serves only rendered stylesheets and never loads a module", () => {
  const loaders = approvedLoaders(new Map([["/out/0.css", "body"]]));
  assert.throws(() => loaders.loadModule(), /Executable Tailwind modules are forbidden/u);
  assert.deepEqual(loaders.loadStylesheet("/out/0.css"), { content: "body", base: "/out" });
  assert.throws(() => loaders.loadStylesheet("/out/missing.css"), /Unexpected Tailwind stylesheet/u);
  assert.throws(() => loaders.loadStylesheet(NOT_A_STRING), /Unexpected Tailwind stylesheet/u);
});

test("checkedFile refuses a path that climbs out of its root and a directory named like a stylesheet", () => {
  cssRoot({ "dir.css/inner.txt": "x" }, (root) => {
    assert.throws(() => checkedFile(root, "../escape.css"), /outside its approved root/u);
    assert.throws(() => checkedFile(root, "dir.css"), /regular file/u);
  });
});

test("inspectCssGraph refuses escaped, unquoted, absolute, unapproved, and escaping imports", () => {
  /** @type {[string, RegExp][]} */
  const cases = [
    ['@imp\\ort "b.css";\n', /Escaped CSS directives are forbidden/u],
    ["@import foo;\n", /unescaped quoted path/u],
    ['@import "/abs.css";\n', /Unsupported CSS import/u],
    ['@import "bare-package";\n', /Unapproved CSS import/u],
    ['@import "../outside.css";\n', /outside its approved root/u],
    ['@import "./cycle-b.css";\n', /CSS import cycle/u],
  ];
  for (const [entry, expected] of cases) {
    cssRoot({ "a.css": entry, "cycle-b.css": '@import "./a.css";\n' }, (root) => {
      assert.throws(() => inspectCssGraph(root, "a.css", {}, process.cwd()), expected, entry);
    });
  }
});

test("inspectCssGraph visits a shared import once and reads a relative import", () => {
  cssRoot(
    {
      "a.css": '@import "./b.css";\n@import "./c.css";\n',
      "b.css": "/* shared */\n",
      "c.css": '@import "./b.css";\n',
    },
    (root) => {
      assert.equal(inspectCssGraph(root, "a.css", {}, process.cwd()).size, SHARED_GRAPH_SIZE);
    },
  );
});

test("inspectCssGraph refuses a @source directive that is unsupported, escaping, or behind a link", () => {
  /** @type {[string, RegExp][]} */
  const cases = [
    ['@source "a:b";\n', /Unsupported CSS source directive/u],
    ['@source "/x";\n', /Unsupported CSS source directive/u],
    ["@source foo;\n", /Unsupported CSS source directive/u],
    ['@source "../escape";\n', /outside its approved root/u],
  ];
  for (const [entry, expected] of cases) {
    cssRoot({ "a.css": entry }, (root) => {
      assert.throws(() => inspectCssGraph(root, "a.css", {}, process.cwd()), expected, entry);
    });
  }
  cssRoot({ "real/x.css": "/* x */\n", "a.css": '@source "linked/x.css";\n' }, (root) => {
    symlinkSync(nodePath.join(root, "real"), nodePath.join(root, "linked"));
    assert.throws(() => inspectCssGraph(root, "a.css", {}, process.cwd()), /contains a symlink/u);
  });
});

test("materializes a relative import into its generated path inside the output directory", async () => {
  const root = mkdtempSync(nodePath.join(tmpdir(), "ose-css-materialize-"));
  const output = mkdtempSync(nodePath.join(tmpdir(), "ose-css-output-"));
  try {
    writeFileSync(nodePath.join(root, "a.css"), '@import "./b.css";\n');
    writeFileSync(nodePath.join(root, "b.css"), "/* shared */\n");
    const result = await materializeCssGraph(root, "a.css", {}, output, process.cwd());
    assert.equal(result.graph.size, EXPECTED_GRAPH_SIZE);
    assert.ok(result.entry.startsWith(output));
    assert.match(readFileSync(result.entry, "utf8"), /@import "/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(output, { recursive: true, force: true });
  }
});

test("fails closed when a graph path, a rendered sheet, or the entry has no generated output", async () => {
  const css = await import("./oxfmt-safe-css.mjs");
  const absent = "CSS import is absent from the approved graph";
  assert.equal(css.requireGenerated("/out/0.css", absent), "/out/0.css");
  assert.throws(() => css.requireGenerated(undefined, absent), /CSS import is absent from the approved graph/u);
  assert.throws(() => css.requireGenerated("", absent), /CSS import is absent from the approved graph/u);
  assert.equal(css.renderedText("a{}"), "a{}");
  assert.throws(() => css.renderedText(NOT_A_STRING), /Unable to materialize approved CSS/u);
  const rendered = new Map([["/out/0.css", "a{}"]]);
  assert.equal(css.requireEntry("/out/0.css", rendered), "a{}");
  assert.throws(() => css.requireEntry(undefined, rendered), /CSS entry is absent from the approved graph/u);
  assert.throws(() => css.requireEntry("/out/1.css", rendered), /CSS entry is absent from the approved graph/u);
});
