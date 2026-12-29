// Copyright (c) 2026 wahidyankf
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  checkExemptionProofs,
  extractTitles,
  findExemptionLines,
  parseProofReference,
} from "./check-exemption-proofs.mjs";

const checker = fileURLToPath(new URL("check-exemption-proofs.mjs", import.meta.url));
const REASON = "a pure library with no process or network boundary; it is consumed only through in-process imports";
const TSV_OK = `${REASON}\tvalid: no process or network boundary\n`;
const BT = "`";

/**
 * @param {string} proof
 * @param {string} [reason]
 * @returns {string}
 */
function e2eFeature(proof, reason = REASON) {
  return [
    "Feature: Demo",
    "",
    `  # Exemption(e2e): ${reason}; alternative-proof: ${proof}`,
    "  @e2e-exempt",
    "  # Behaviour: DEM-001",
    "  Scenario: joins class names",
    "    Given a thing",
    "",
  ].join("\n");
}

/** Every temporary repository root a fixture made, removed when this file's tests end. */
/** @type {string[]} */
const fixtureRoots = [];

after(() => {
  for (const root of fixtureRoots) {
    rmSync(root, { recursive: true, force: true });
  }
});

/**
 * Write a repository root with the given projects, files, and feature files.
 * @param {{ projects?: Record<string, string[]>, files?: Record<string, string>, features?: Record<string, string>, reasons?: string | null }} [options]
 * @returns {string}
 */
function fixture({
  projects = { alpha: ["test:unit", "test:integration"] },
  files = {
    "apps/alpha/tests/unit/cn.unit.test.ts": 'describe("cn", () => { it("joins class names", () => {}); });\n',
  },
  features = { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:unit / joins class names") },
  reasons = TSV_OK,
} = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "exemption-proofs-"));
  fixtureRoots.push(root);
  /**
   * @param {string} relative
   * @param {string} text
   */
  const write = (relative, text) => {
    mkdirSync(path.dirname(path.join(root, relative)), { recursive: true });
    writeFileSync(path.join(root, relative), text);
  };
  for (const [name, targets] of Object.entries(projects)) {
    write(
      path.join("apps", name, "project.json"),
      JSON.stringify({ name, targets: Object.fromEntries(targets.map((t) => [t, {}])) }),
    );
  }
  for (const [relative, text] of Object.entries(files)) {
    write(relative, text);
  }
  for (const [relative, text] of Object.entries(features)) {
    write(relative, text);
  }
  if (reasons !== null) {
    write("specs/e2e-exemption-reasons.tsv", reasons);
  }
  return root;
}

test("findExemptionLines reads the level, reason, and proof of each exemption line", () => {
  const found = findExemptionLines(e2eFeature("alpha:test:unit / joins class names"));
  assert.deepEqual(found.malformed, []);
  assert.deepEqual(
    found.exemptions.map(({ level, reason, proof }) => ({ level, reason, proof })),
    [{ level: "e2e", reason: REASON, proof: "alpha:test:unit / joins class names" }],
  );
});

test("findExemptionLines flags an exemption line with no alternative-proof part as malformed", () => {
  const found = findExemptionLines("  # Exemption(e2e): a reason with no proof\n");
  assert.equal(found.exemptions.length, 0);
  assert.deepEqual(found.malformed, [1]);
});

test("parseProofReference accepts project, level, and reference, and rejects prose", () => {
  assert.deepEqual(parseProofReference("alpha:test:unit / joins class names"), {
    project: "alpha",
    level: "unit",
    reference: "joins class names",
  });
  assert.equal(parseProofReference("nothing at all"), null);
  assert.equal(parseProofReference("alpha:test:unit"), null);
  assert.equal(parseProofReference("alpha:test:smoke / joins class names"), null);
  assert.equal(parseProofReference("alpha:test:unit /joins class names"), null);
});

test("extractTitles reads vitest, cucumber, scenario comments, ExUnit, and Go test names", () => {
  const text = [
    'it("double quoted title", () => {});',
    "test('single quoted title', () => {});",
    `it(${BT}backtick title${BT}, () => {});`,
    'Scenario("scenario title", () => {});',
    "// @scenario specs/apps/alpha/demo.feature: bound scenario name",
    '  test "exunit title" do',
    "func TestGoThing(t *testing.T) {",
    '  t.Run("go subcase", func(t *testing.T) {})',
    'it.skip("skipped title", () => {});',
    'submit("not a test");',
  ].join("\n");
  const titles = new Set(extractTitles(text));
  for (const expected of [
    "double quoted title",
    "single quoted title",
    "backtick title",
    "scenario title",
    "bound scenario name",
    "exunit title",
    "TestGoThing",
    "go subcase",
  ]) {
    assert.ok(titles.has(expected), `missing title ${expected}`);
  }
  assert.ok(!titles.has("skipped title"), "a skipped test is not a proof");
  assert.ok(!titles.has("not a test"), "a call named like a test is not a test");
});

test("extractTitles ignores commented-out titles and keeps comment markers inside a title", () => {
  const text = [
    '// it("line commented title", () => {});',
    '/* test("block commented title", () => {}); */',
    "/*",
    ' * it("multi-line commented title", () => {});',
    " */",
    'it("live title // not a comment, #12", () => {});',
    "// @scenario specs/apps/alpha/demo.feature: bound scenario name",
  ].join("\n");
  const titles = new Set(extractTitles(text));
  assert.ok(titles.has("live title // not a comment, #12"), "a title with comment markers is still a title");
  assert.ok(titles.has("bound scenario name"), "a scenario binding comment still names its scenario");
  for (const commented of ["line commented title", "block commented title", "multi-line commented title"]) {
    assert.ok(!titles.has(commented), `commented-out title ${commented} is not a proof`);
  }
});

test("a comment after a string's line continuation stays a comment, with LF or CRLF line endings", () => {
  for (const eol of ["\n", "\r\n"]) {
    for (const quote of ['"', "'"]) {
      const lines = [
        `const note = ${quote}one \\`,
        `two${quote}; // it("joins class names", () => {});`,
        'it("live title", () => {});',
      ];
      const label = JSON.stringify([eol, quote]);
      assert.deepEqual(extractTitles(lines.join(eol)), ["live title"], label);
      const result = checkExemptionProofs(
        fixture({ files: { "apps/alpha/tests/unit/cn.unit.test.ts": lines.join(eol) } }),
      );
      assert.equal(result.failures.length, 1, `a commented-out title is no proof: ${label}`);
    }
  }
});

/**
 * Lines that each try to pass off a test title as data, beside the titles that live code really declares.
 * @type {{ name: string, lines: string[], titles: string[] }[]}
 */
const POSITION_CASES = [
  {
    name: "demo.test.ts",
    lines: [
      `const single = 'it("in a single-quoted string", () => {})';`,
      `const double = "test('in a double-quoted string', () => {})";`,
      `const template = ${BT}`,
      'it("in a template literal", () => {})',
      `${BT};`,
      `const nested = ${BT}a \${flag ? ${BT}it("in a nested template")${BT} : "}"} b${BT};`,
      `const literal = /it("in a regex literal")/u;`,
      `const match = () => { return /[/]it("in a regex class")/u; };`,
      'const quote = /"/; // it("behind a regex quote", () => {});',
      'const ratio = /"/ / 2; // it("behind a division after a regex quote", () => {});',
      'const share = /"/ / 2; it("after a division after a regex", () => {});',
      'const half = total / 2; it("after a division", () => {});',
      'const rest = items[0] / count++ / 2; it("after two divisions", () => {});',
      String.raw`const bare = text.replace(/\/\*/gu, ""); it("after a regex that holds a comment opener", () => {});`,
      'const view = <p>Do not <br /> stop</p>; it("after closing and self-closing elements", () => {});',
      'const sized = <Box size={size} />; it("after a self-closing element with a braced value", () => {});',
      `const run = ${BT}\${it("inside an interpolation", () => ({ done: true }))}${BT};`,
      'const s = \'it("\'; it("after a title opener in a string", () => {});',
      'it(/* why */ "after a comment inside the call", () => {});',
      String.raw`if (ready(name)) /it("in a regex after a condition")/u.test(name);`,
      `const tagged = tag${BT}\${/it("in a regex in a tagged template")/u}${BT};`,
      'const each = total! / 2; const unit = "a/b"; it("after a non-null division", () => {});',
    ],
    titles: [
      "after a division after a regex",
      "after a division",
      "after two divisions",
      "after a regex that holds a comment opener",
      "after closing and self-closing elements",
      "after a self-closing element with a braced value",
      "inside an interpolation",
      "after a title opener in a string",
      "after a comment inside the call",
      "after a non-null division",
    ],
  },
  {
    name: "demo_test.go",
    lines: [
      String.raw`note := "t.Run(\"in a string\", nil)"`,
      `doc := ${BT}`,
      "func TestInARawString(t *testing.T) {",
      '  t.Run("in a raw string", nil)',
      BT,
      `dir := ${BT}C:\\${BT}`,
      `mark := '"'`,
      "func TestReal(t *testing.T) {",
      '  t.Run("real subcase", nil)',
      "}",
    ],
    titles: ["real subcase", "TestReal"],
  },
  {
    name: "demo_test.exs",
    lines: [
      '@moduledoc """',
      '  test "in a heredoc" do',
      '"""',
      'text = "first line',
      String.raw`test \"in a multi-line string\" do`,
      '"',
      'sigil = ~s(test("in a sigil"))',
      'raw = ~S"""',
      '  test "in a raw heredoc" do',
      '"""',
      'pattern = ~r/it("in a sigil regex")/',
      "list = 'it(\"in a charlist\")'",
      String.raw`mixed = "#{inspect("}")} it(\"after an interpolation\")"`,
      'quote = ?" # test "behind a character literal" do',
      String.raw`escaped = ?\" # it("behind an escaped character literal")`,
      'empty?("x")',
      '  test "real exunit" do',
    ],
    titles: ["real exunit"],
  },
  {
    name: "demo_test.dart",
    lines: [
      `var one = 'test("in a string", () {})';`,
      "var many = '''",
      'test("in a triple-quoted string", () {})',
      "''';",
      `var raw = r'C:\\'; test("after a raw string", () {});`,
      `var told = 'a \${b['c']} test("after an interpolation")';`,
      '/* test("in a block comment", () {}); */',
      "/*",
      "/* an inner comment */",
      'test("after an inner comment closes", () {});',
      "*/",
    ],
    titles: ["after a raw string"],
  },
];

test("extractTitles counts a test call only when the call itself is code", () => {
  for (const { name, lines, titles } of POSITION_CASES) {
    assert.deepEqual(extractTitles(lines.join("\n"), name), titles, name);
  }
});

test("a title that only a string holds is no proof", () => {
  const result = checkExemptionProofs(
    fixture({
      files: { "apps/alpha/tests/unit/cn.unit.test.ts": `const s = 'it("joins class names", () => {})';\n` },
    }),
  );
  assert.equal(result.failures.length, 1);
});

test("a commented-out title behind a regex and a division is no proof", () => {
  const result = checkExemptionProofs(
    fixture({
      files: {
        "apps/alpha/tests/unit/cn.unit.test.ts": 'const ratio = /"/ / 2; // it("joins class names", () => {});\n',
      },
    }),
  );
  assert.equal(result.failures.length, 1);
});

test("extractTitles reads past slashes, comments, and operators that open nothing", () => {
  const script = [
    '/it("in a regex that opens the file")/u.test(name);',
    'const half = value) / 2; it("after an unmatched parenthesis", () => {});',
    "const odd = / 2;",
    'it("after a slash that never closes", () => {});',
    '/* it("in a block comment that never closes", () => {});',
  ];
  assert.deepEqual(extractTitles(script.join("\n")), [
    "after an unmatched parenthesis",
    "after a slash that never closes",
  ]);
  const elixir = ["value = a ~> b", '  test "after an operator that is no sigil" do'];
  assert.deepEqual(extractTitles(elixir.join("\n"), "demo_test.exs"), ["after an operator that is no sigil"]);
});

/** Scenario bindings that are disabled or are data, beside the ones that are live. */
const BINDING_CASES = [
  {
    name: "steps.ts",
    lines: [
      "// // @scenario f.feature: commented twice",
      "/// @scenario f.feature: three slashes",
      "//# @scenario f.feature: slashes and a hash",
      "# @scenario f.feature: a hash outside Elixir",
      "/*",
      "// @scenario f.feature: inside a block comment",
      " * @scenario f.feature: a block comment line",
      "*/",
      "/* closed */ // @scenario f.feature: after a block comment",
      "run(); // @scenario f.feature: trailing code",
      'const s = "// @scenario f.feature: inside a string";',
      `const t = ${BT}`,
      "// @scenario f.feature: inside a template literal",
      `${BT};`,
      "  // @scenario f.feature: live indented",
      "//@scenario f.feature: live without a space",
    ],
    titles: ["live indented", "live without a space"],
  },
  {
    name: "demo_test.exs",
    lines: [
      "# # @scenario f.feature: commented twice",
      "## @scenario f.feature: two hashes",
      '@doc """',
      "# @scenario f.feature: inside a heredoc",
      '"""',
      "  # @scenario f.feature: live elixir",
    ],
    titles: ["live elixir"],
  },
];

test("extractTitles reads a binding only from a line with one leading comment token", () => {
  for (const { name, lines, titles } of BINDING_CASES) {
    assert.deepEqual(extractTitles(lines.join("\n"), name), titles, name);
    assert.deepEqual(extractTitles(lines.join("\r\n"), name), titles, `${name} with CRLF`);
  }
});

test("extractTitles treats # as a comment only in Elixir files", () => {
  const text = ['# test "commented exunit" do', '  test "live exunit" do'].join("\n");
  const elixir = new Set(extractTitles(text, "apps/alpha/test/demo_test.exs"));
  assert.ok(elixir.has("live exunit"));
  assert.ok(!elixir.has("commented exunit"), "a # comment in Elixir is not a test");
});

test("checkExemptionProofs passes when the proof names an existing unit test by title", () => {
  const result = checkExemptionProofs(fixture());
  assert.deepEqual(result.failures, []);
  assert.equal(result.exemptions, 1);
});

test("checkExemptionProofs rejects a prose-only proof that names no test", () => {
  const result = checkExemptionProofs(
    fixture({ features: { "specs/apps/alpha/demo.feature": e2eFeature("nothing at all") } }),
  );
  assert.equal(result.failures.length, 1);
  assert.match(String(result.failures[0]), /demo\.feature:3/u);
});

test("checkExemptionProofs fails when the named proof test is deleted", () => {
  const result = checkExemptionProofs(
    fixture({
      files: { "apps/alpha/tests/unit/cn.unit.test.ts": 'describe("cn", () => { it("another name", () => {}); });\n' },
    }),
  );
  assert.equal(result.failures.length, 1);
  assert.match(String(result.failures[0]), /joins class names/u);
});

test("checkExemptionProofs rejects a proof whose project does not exist", () => {
  const result = checkExemptionProofs(
    fixture({ features: { "specs/apps/alpha/demo.feature": e2eFeature("beta:test:unit / joins class names") } }),
  );
  assert.equal(result.failures.length, 1);
  assert.match(String(result.failures[0]), /beta/u);
});

test("checkExemptionProofs rejects a proof whose target is not declared by the project", () => {
  const result = checkExemptionProofs(
    fixture({
      projects: { alpha: ["test:integration"] },
      features: { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:unit / joins class names") },
    }),
  );
  assert.equal(result.failures.length, 1);
  assert.match(String(result.failures[0]), /test:unit/u);
});

test("checkExemptionProofs rejects a proof at the same level as the exemption it proves", () => {
  const result = checkExemptionProofs(
    fixture({
      features: { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:e2e / joins class names") },
      projects: { alpha: ["test:unit", "test:e2e"] },
      files: { "apps/alpha/tests/e2e/cn.e2e.test.ts": 'it("joins class names", () => {});\n' },
    }),
  );
  assert.equal(result.failures.length, 1);
});

test("checkExemptionProofs resolves a file path plus title under the proof level's directory", () => {
  const files = { "apps/alpha/tests/unit/cn.unit.test.ts": 'it("joins class names", () => {});\n' };
  const ok = checkExemptionProofs(
    fixture({
      files,
      features: {
        "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:unit / tests/unit/cn.unit.test.ts joins class names"),
      },
    }),
  );
  assert.deepEqual(ok.failures, []);

  const missingFile = checkExemptionProofs(
    fixture({
      files,
      features: {
        "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:unit / tests/unit/gone.test.ts joins class names"),
      },
    }),
  );
  assert.equal(missingFile.failures.length, 1);

  const wrongDirectory = checkExemptionProofs(
    fixture({
      files: { ...files, "apps/alpha/tests/integration/cn.int.test.ts": 'it("joins class names", () => {});\n' },
      features: {
        "specs/apps/alpha/demo.feature": e2eFeature(
          "alpha:test:unit / tests/integration/cn.int.test.ts joins class names",
        ),
      },
    }),
  );
  assert.equal(wrongDirectory.failures.length, 1);

  const missingTitle = checkExemptionProofs(
    fixture({
      files,
      features: {
        "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:unit / tests/unit/cn.unit.test.ts some other title"),
      },
    }),
  );
  assert.equal(missingTitle.failures.length, 1);
});

test("checkExemptionProofs also reads the Mix test/<level> directory that ExUnit projects use", () => {
  const exunit =
    'defmodule AlphaTest do\n  # @scenario specs/apps/alpha/demo.feature: Bound scenario name\n  test "exunit title" do\n  end\nend\n';
  const files = { "apps/alpha/test/integration/content_test.exs": exunit };
  const byTitle = checkExemptionProofs(
    fixture({
      projects: { alpha: ["test:unit", "test:integration"] },
      files,
      features: { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:integration / exunit title") },
    }),
  );
  assert.deepEqual(byTitle.failures, []);
  const byBinding = checkExemptionProofs(
    fixture({
      projects: { alpha: ["test:unit", "test:integration"] },
      files,
      features: { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:integration / Bound scenario name") },
    }),
  );
  assert.deepEqual(byBinding.failures, []);
  const byPath = checkExemptionProofs(
    fixture({
      projects: { alpha: ["test:unit", "test:integration"] },
      files,
      features: {
        "specs/apps/alpha/demo.feature": e2eFeature(
          "alpha:test:integration / test/integration/content_test.exs exunit title",
        ),
      },
    }),
  );
  assert.deepEqual(byPath.failures, []);
});

test("checkExemptionProofs keys a project by its directory when it has no name, and refuses a target it does not declare", () => {
  const files = {
    "apps/beta/project.json": JSON.stringify({ targets: { "test:unit": {} } }),
    "apps/beta/tests/unit/b.test.ts": 'it("beta title", () => {});\n',
    "apps/gamma/project.json": JSON.stringify({ name: "gamma" }),
    "apps/notes/readme.md": "not a project\n",
  };
  const ok = checkExemptionProofs(
    fixture({
      files,
      features: { "specs/apps/alpha/demo.feature": e2eFeature("beta:test:unit / beta title") },
    }),
  );
  assert.deepEqual(ok.failures, []);
  const undeclared = checkExemptionProofs(
    fixture({
      files,
      features: { "specs/apps/alpha/demo.feature": e2eFeature("gamma:test:unit / beta title") },
    }),
  );
  assert.ok(undeclared.failures.some((failure) => /declares no test:unit target/u.test(failure)));
});

test("checkExemptionProofs accepts a file alone when it declares a test, and refuses one that declares none", () => {
  const files = {
    "apps/alpha/tests/unit/cn.unit.test.ts": 'it("joins class names", () => {});\n',
    "apps/alpha/tests/unit/empty.test.ts": "export {};\n",
  };
  const ok = checkExemptionProofs(
    fixture({
      files,
      features: { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:unit / tests/unit/cn.unit.test.ts") },
    }),
  );
  assert.deepEqual(ok.failures, []);
  const none = checkExemptionProofs(
    fixture({
      files,
      features: { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:unit / tests/unit/empty.test.ts") },
    }),
  );
  assert.ok(none.failures.some((failure) => /declares no test/u.test(failure)));
});

test("checkExemptionProofs refuses an unknown exemption level and an exemption with no reason", () => {
  const unknown = checkExemptionProofs(
    fixture({
      features: {
        "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:unit / joins class names", REASON).replace(
          "(e2e)",
          "(smoke)",
        ),
      },
      reasons: "",
    }),
  );
  assert.ok(unknown.failures.some((failure) => /unknown exemption level smoke/u.test(failure)));
  const noReason = checkExemptionProofs(
    fixture({
      features: {
        "specs/apps/alpha/demo.feature":
          "Feature: X\n\n  # Exemption(integration):  ; alternative-proof: alpha:test:unit / joins class names\n",
      },
      reasons: "",
    }),
  );
  assert.ok(noReason.failures.some((failure) => /gives no reason/u.test(failure)));
});

test("checkExemptionProofs resolves a scenario bound at the proof level by its @scenario comment", () => {
  const bound = {
    "apps/alpha/tests/integration/steps.ts": "// @scenario specs/apps/alpha/demo.feature: Bound scenario name\n",
  };
  const ok = checkExemptionProofs(
    fixture({
      projects: { alpha: ["test:unit", "test:integration"] },
      files: bound,
      features: { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:integration / Bound scenario name") },
    }),
  );
  assert.deepEqual(ok.failures, []);

  const wrongLevel = checkExemptionProofs(
    fixture({
      projects: { alpha: ["test:unit", "test:integration"] },
      files: { "apps/alpha/tests/unit/steps.ts": bound["apps/alpha/tests/integration/steps.ts"] },
      features: { "specs/apps/alpha/demo.feature": e2eFeature("alpha:test:integration / Bound scenario name") },
    }),
  );
  assert.equal(wrongLevel.failures.length, 1);
});

test("checkExemptionProofs fails closed when the corpus has no exemption at all", () => {
  const result = checkExemptionProofs(
    fixture({
      features: { "specs/apps/alpha/demo.feature": "Feature: Plain\n\n  Scenario: none\n    Given a thing\n" },
      reasons: "",
    }),
  );
  assert.equal(result.exemptions, 0);
  assert.equal(result.failures.length, 1);
  assert.match(String(result.failures[0]), /no exemption/u);
});

test("checkExemptionProofs fails a malformed exemption line", () => {
  const result = checkExemptionProofs(
    fixture({
      features: { "specs/apps/alpha/demo.feature": "Feature: X\n\n  # Exemption(e2e): reason but no proof\n" },
    }),
  );
  assert.ok(result.failures.some((failure) => /malformed/u.test(failure)));
});

test("checkExemptionProofs enforces the e2e reasons table in both directions", () => {
  const missingReason = checkExemptionProofs(fixture({ reasons: "some other reason\tvalid: x\n" }));
  assert.ok(missingReason.failures.some((failure) => /not in specs\/e2e-exemption-reasons\.tsv/u.test(failure)));
  assert.ok(missingReason.failures.some((failure) => /no feature uses/u.test(failure)));

  const badVerdict = checkExemptionProofs(fixture({ reasons: `${REASON}\tplausible\n` }));
  assert.ok(badVerdict.failures.some((failure) => /verdict/u.test(failure)));

  const noTab = checkExemptionProofs(fixture({ reasons: `${REASON} valid: x\n` }));
  assert.ok(noTab.failures.some((failure) => /TAB/u.test(failure)));

  const duplicate = checkExemptionProofs(fixture({ reasons: TSV_OK + TSV_OK }));
  assert.ok(duplicate.failures.some((failure) => /twice/u.test(failure)));

  const absent = checkExemptionProofs(fixture({ reasons: null }));
  assert.ok(absent.failures.some((failure) => /missing/u.test(failure)));
});

test("checkExemptionProofs counts e2e tags against e2e exemption lines", () => {
  const untagged = e2eFeature("alpha:test:unit / joins class names").replace("  @e2e-exempt\n", "");
  const result = checkExemptionProofs(fixture({ features: { "specs/apps/alpha/demo.feature": untagged } }));
  assert.ok(result.failures.some((failure) => /@e2e-exempt/u.test(failure)));
});

test("the command exits 1 with the failing line for a prose-only proof, and 0 for a valid corpus", () => {
  const good = spawnSync(process.execPath, [checker, fixture()], { encoding: "utf8" });
  assert.equal(good.status, 0, good.stderr);
  const cwdRun = spawnSync(process.execPath, [checker], { cwd: fixture(), encoding: "utf8" });
  assert.equal(cwdRun.status, 0, cwdRun.stderr);

  const bad = spawnSync(
    process.execPath,
    [checker, fixture({ features: { "specs/apps/alpha/demo.feature": e2eFeature("nothing at all") } })],
    { encoding: "utf8" },
  );
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /demo\.feature:3/u);
});

test("extractTitles scans escaped quotes and strings that end at a line or at the file", () => {
  const text = [
    String.raw`const note = "escaped \" quote"; it("after escape", () => {});`,
    "const broken = 'unterminated",
    'it("after newline", () => {});',
    "const dangling = `unclosed to the end of the file",
  ].join("\n");
  const titles = new Set(extractTitles(text));
  assert.ok(titles.has("after escape"), "an escaped quote does not end the string");
  assert.ok(titles.has("after newline"), "a quote that never closes ends at its line");
});
