import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { env as inheritedEnvironment } from "node:process";
import test from "node:test";

const repository = path.resolve(import.meta.dirname, "..");
const staged = path.join(repository, "scripts/format-staged");
const env = {
  ...inheritedEnvironment,
  PATH: `${path.join(repository, "node_modules/.bin")}${path.delimiter}${inheritedEnvironment.PATH}`,
};

/** @param {string} prefix
 * @returns {string}
 */
function fixture(prefix) {
  const root = mkdtempSync(prefix);
  mkdirSync(path.join(root, "scripts"));
  for (const file of [
    "format-oxfmt.mjs",
    "oxfmt-safe-main.mjs",
    "oxfmt-safe-config.mjs",
    "oxfmt-safe-css.mjs",
    "oxfmt-safe-mirror.mjs",
    "oxfmt-safe-toolchain.mjs",
    "oxfmt-safe-apply.mjs",
    "oxfmt_safe_exchange.py",
  ]) {
    cpSync(path.join(repository, "scripts", file), path.join(root, "scripts", file));
  }
  return root;
}

test("formats selected JSON and SQL while leaving Java, course content and unselected files unchanged", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-oxc-"));
  const course = "apps/ayokoding-www/content/en/learn/courses/example/code/lesson.md";
  try {
    mkdirSync(path.join(root, "apps/project"), { recursive: true });
    mkdirSync(path.join(root, course, ".."), { recursive: true });
    writeFileSync(path.join(root, ".oxfmtrc.json"), JSON.stringify({ printWidth: 120 }));
    writeFileSync(path.join(root, "apps/project/a.json"), '{"a":1}\n');
    writeFileSync(path.join(root, "apps/project/other.json"), '{"b":2}\n');
    writeFileSync(path.join(root, "apps/project/A.java"), "class A{int x=1;}\n");
    writeFileSync(path.join(root, "apps/project/Unselected.java"), "class B{int x=1;}\n");
    writeFileSync(path.join(root, "apps/project/a.sql"), "select  * from t;\n");
    const lesson = "# Lesson\n\n```ts\nconst x=  1;\n```\n";
    writeFileSync(path.join(root, course), lesson);
    execFileSync(staged, ["apps/project/a.json", "apps/project/A.java", "apps/project/a.sql", course], {
      cwd: root,
      env,
      stdio: "pipe",
    });
    assert.equal(readFileSync(path.join(root, course), "utf8"), lesson);
    assert.equal(readFileSync(path.join(root, "apps/project/other.json"), "utf8"), '{"b":2}\n');
    assert.equal(readFileSync(path.join(root, "apps/project/a.json"), "utf8"), '{ "a": 1 }\n');
    assert.equal(readFileSync(path.join(root, "apps/project/A.java"), "utf8"), "class A{int x=1;}\n");
    assert.equal(readFileSync(path.join(root, "apps/project/Unselected.java"), "utf8"), "class B{int x=1;}\n");
    assert.equal(readFileSync(path.join(root, "apps/project/a.sql"), "utf8"), "select\n  *\nfrom\n  t;\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("sorts Tailwind classes using the snapshot stylesheet", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-tailwind-"));
  try {
    writeFileSync(path.join(root, "input.css"), '@import "tailwindcss";\n');
    writeFileSync(path.join(root, ".oxfmtrc.json"), JSON.stringify({ sortTailwindcss: { stylesheet: "./input.css" } }));
    writeFileSync(path.join(root, "input.tsx"), 'export const x = <div className="p-2 flex block" />;\n');
    execFileSync(staged, ["input.tsx"], { cwd: root, env, stdio: "pipe" });
    assert.match(readFileSync(path.join(root, "input.tsx"), "utf8"), /className="block flex p-2"/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("formats selected Python without touching another file or leaving cache", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-python-"));
  try {
    writeFileSync(path.join(root, "selected.py"), 'value = {"a":1}\n');
    writeFileSync(path.join(root, "other.py"), 'value = {"b":2}\n');
    execFileSync(staged, ["selected.py", "deleted.py"], { cwd: root, env, stdio: "pipe" });
    assert.equal(readFileSync(path.join(root, "selected.py"), "utf8"), 'value = {"a": 1}\n');
    assert.equal(readFileSync(path.join(root, "other.py"), "utf8"), 'value = {"b":2}\n');
    assert.deepEqual(readdirSync(root).toSorted(), ["other.py", "scripts", "selected.py"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects a malformed staged configuration without altering the selected file", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-invalid-"));
  try {
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{invalid\n");
    writeFileSync(path.join(root, "file.json"), '{"a":1}\n');
    const result = spawnSync(staged, ["file.json"], { cwd: root, env, encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.equal(readFileSync(path.join(root, "file.json"), "utf8"), '{"a":1}\n');
    assert.deepEqual(readdirSync(root).toSorted(), [".oxfmtrc.json", "file.json", "scripts"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("fails when a selected formatter is absent without downloading anything", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-missing-"));
  try {
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(path.join(root, "file.json"), '{"a":1}\n');
    const result = spawnSync(staged, ["file.json"], {
      cwd: root,
      env: { ...env, PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin` },
      encoding: "utf8",
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /oxfmt/u);
    assert.equal(readFileSync(path.join(root, "file.json"), "utf8"), '{"a":1}\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("preserves each selected course source byte-for-byte and formats an operational path with spaces", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-course-"));
  const course = "apps/ayokoding-www/content/en/learn/courses/example/code";
  const samples = {
    "a.java": "class A{int x=1;}\n",
    "a.sql": "select  * from t;\n",
    "a.json": '{"a":1}\n',
    "a.ts": "const x=  1;\n",
    "a.sh": "if true;then echo hi;fi\n",
    "lesson.md": "# Lesson\n\n```ts\nconst x=  1;\n```\n",
  };
  try {
    mkdirSync(path.join(root, course), { recursive: true });
    mkdirSync(path.join(root, "a space"));
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    for (const [name, contents] of Object.entries(samples)) {
      writeFileSync(path.join(root, course, name), contents);
      writeFileSync(path.join(root, "a space", name), contents);
    }
    writeFileSync(path.join(root, "a space", "data.json"), '{"a":1}\n');
    execFileSync(
      staged,
      [
        ...Object.keys(samples).flatMap((name) => [path.join(course, name), path.join("a space", name)]),
        "a space/data.json",
      ],
      {
        cwd: root,
        env,
        stdio: "pipe",
      },
    );
    for (const [name, contents] of Object.entries(samples)) {
      assert.equal(readFileSync(path.join(root, course, name), "utf8"), contents, name);
    }
    assert.equal(readFileSync(path.join(root, "a space", "data.json"), "utf8"), '{ "a": 1 }\n');
    assert.equal(readFileSync(path.join(root, "a space", "a.java"), "utf8"), "class A{int x=1;}\n");
    assert.equal(readFileSync(path.join(root, "a space", "a.sql"), "utf8"), "select\n  *\nfrom\n  t;\n");
    assert.equal(readFileSync(path.join(root, "a space", "a.json"), "utf8"), '{ "a": 1 }\n');
    assert.equal(readFileSync(path.join(root, "a space", "a.ts"), "utf8"), "const x = 1;\n");
    assert.notEqual(readFileSync(path.join(root, "a space", "a.sh"), "utf8"), samples["a.sh"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("keeps course content outside code as authored, formatting only its Markdown", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-content-"));
  const drill = "apps/ayokoding-www/content/en/learn/courses/example/drilling/kata-01/before";
  const samples = {
    "drill.py": "def f( x ):\n  return x\n",
    "drill.json": '{"a":1}\n',
    "capstone.toml": "a =   1\n",
  };
  const lesson = "apps/ayokoding-www/content/en/learn/courses/example/lesson.md";
  const lessonText = "# Lesson\n\n```ts\nconst x=  1;\n```\n";
  try {
    mkdirSync(path.join(root, drill), { recursive: true });
    mkdirSync(path.dirname(path.join(root, lesson)), { recursive: true });
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    for (const [name, contents] of Object.entries(samples)) {
      writeFileSync(path.join(root, drill, name), contents);
    }
    writeFileSync(path.join(root, lesson), lessonText);
    execFileSync(staged, [...Object.keys(samples).map((name) => path.join(drill, name)), lesson], {
      cwd: root,
      env,
      stdio: "pipe",
    });
    for (const [name, contents] of Object.entries(samples)) {
      assert.equal(readFileSync(path.join(root, drill, name), "utf8"), contents, name);
    }
    const formatted = readFileSync(path.join(root, lesson), "utf8");
    assert.notEqual(formatted, lessonText);
    assert.match(formatted, /const x = 1;/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/**
 * @param {unknown} value - JSON object candidate.
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value - JSON object candidate.
 * @returns {Record<string, unknown>}
 */
function requireObject(value) {
  if (!isObject(value)) {
    throw new TypeError("Expected a JSON object");
  }
  return value;
}

test("formats course lesson Markdown with the repository Oxfmt rules and leaves course data alone", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-lesson-"));
  const directory = "apps/ayokoding-www/content/en/learn/courses/example";
  const lesson = `${directory}/lesson.md`;
  const data = `${directory}/data.json`;
  const table = "# Lesson\n\n| Name | Value |\n| - | - |\n| a | 1 |\n";
  const json = '{"a":1}\n';
  try {
    mkdirSync(path.join(root, directory), { recursive: true });
    const config = requireObject(JSON.parse(readFileSync(path.join(repository, ".oxfmtrc.json"), "utf8")));
    delete config.sortTailwindcss;
    writeFileSync(path.join(root, ".oxfmtrc.json"), JSON.stringify(config));
    writeFileSync(path.join(root, lesson), table);
    writeFileSync(path.join(root, data), json);
    execFileSync(staged, [lesson, data], { cwd: root, env, stdio: "pipe" });
    assert.match(readFileSync(path.join(root, lesson), "utf8"), /\| a {4}\| 1 {5}\|/u);
    assert.equal(readFileSync(path.join(root, data), "utf8"), json);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("formats a TypeScript fence in ordinary Markdown", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-markdown-"));
  try {
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(path.join(root, "notes.md"), "# Notes\n\n```ts\nconst x=  1;\n```\n");
    execFileSync(staged, ["notes.md"], { cwd: root, env, stdio: "pipe" });
    assert.match(readFileSync(path.join(root, "notes.md"), "utf8"), /const x = 1;/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("does not execute a JavaScript plugin named by an untrusted staged config", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-plugin-"));
  try {
    writeFileSync(path.join(root, "plugin.cjs"), 'require("node:fs").writeFileSync("marker", "ran");\n');
    writeFileSync(path.join(root, ".oxfmtrc.json"), JSON.stringify({ plugins: ["./plugin.cjs"] }));
    writeFileSync(path.join(root, "file.json"), '{"a":1}\n');
    const result = spawnSync(staged, ["file.json"], { cwd: root, env, encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.equal(readFileSync(path.join(root, "file.json"), "utf8"), '{"a":1}\n');
    assert.deepEqual(readdirSync(root).toSorted(), [".oxfmtrc.json", "file.json", "plugin.cjs", "scripts"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("keeps a Java fence in ordinary Markdown intact", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-java-fence-"));
  const markdown = "# Notes\n\n```java\nclass A{int x=1;}\n```\n";
  try {
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(path.join(root, "notes.md"), markdown);
    writeFileSync(path.join(root, "A.java"), "class A{int x=1;}\n");
    execFileSync(staged, ["notes.md", "A.java"], { cwd: root, env, stdio: "pipe" });
    assert.equal(readFileSync(path.join(root, "notes.md"), "utf8"), markdown);
    assert.equal(readFileSync(path.join(root, "A.java"), "utf8"), "class A{int x=1;}\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("keeps a Java fence intact with the repository formatter configuration", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-real-config-"));
  const markdown = "# Notes\n\n```java\nclass A{int x=1;}\n```\n";
  try {
    cpSync(path.join(repository, ".oxfmtrc.json"), path.join(root, ".oxfmtrc.json"));
    mkdirSync(path.join(root, "apps/organiclever-www/src/app"), { recursive: true });
    cpSync(
      path.join(repository, "apps/organiclever-www/src/app/globals.css"),
      path.join(root, "apps/organiclever-www/src/app/globals.css"),
    );
    mkdirSync(path.join(root, "libs/ts-web-ui-token/src"), { recursive: true });
    for (const file of ["package.json", "src/tokens.css", "src/organiclever.css"]) {
      cpSync(path.join(repository, "libs/ts-web-ui-token", file), path.join(root, "libs/ts-web-ui-token", file));
    }
    mkdirSync(path.join(root, "node_modules/@open-sharia-enterprise"), { recursive: true });
    symlinkSync(
      realpathSync(path.join(repository, "node_modules/tailwindcss")),
      path.join(root, "node_modules/tailwindcss"),
    );
    symlinkSync(
      path.join(root, "libs/ts-web-ui-token"),
      path.join(root, "node_modules/@open-sharia-enterprise/ts-web-ui-token"),
    );
    writeFileSync(path.join(root, "notes.md"), markdown);
    writeFileSync(path.join(root, "A.java"), "class A{int x=1;}\n");
    execFileSync(staged, ["notes.md", "A.java"], { cwd: root, env, stdio: "pipe" });
    assert.equal(readFileSync(path.join(root, "notes.md"), "utf8"), markdown);
    assert.equal(readFileSync(path.join(root, "A.java"), "utf8"), "class A{int x=1;}\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("formats names beginning with a dash without interpreting them as options", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-dash-"));
  try {
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(path.join(root, "--sample.json"), '{"a":1}\n');
    writeFileSync(path.join(root, "--sample.sql"), "select  * from t;\n");
    writeFileSync(path.join(root, "--sample.java"), "class A{int x=1;}\n");
    execFileSync(staged, ["--sample.json", "--sample.sql", "--sample.java"], { cwd: root, env, stdio: "pipe" });
    assert.equal(readFileSync(path.join(root, "--sample.json"), "utf8"), '{ "a": 1 }\n');
    assert.notEqual(readFileSync(path.join(root, "--sample.sql"), "utf8"), "select  * from t;\n");
    assert.equal(readFileSync(path.join(root, "--sample.java"), "utf8"), "class A{int x=1;}\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("formats TypeScript module and TOML paths selected in the snapshot", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-extensions-"));
  try {
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(path.join(root, "sample.mts"), "export const value=1;\n");
    writeFileSync(path.join(root, "config.toml"), "a=1\n");
    execFileSync(staged, ["sample.mts", "config.toml"], { cwd: root, env, stdio: "pipe" });
    assert.equal(readFileSync(path.join(root, "sample.mts"), "utf8"), "export const value = 1;\n");
    assert.equal(readFileSync(path.join(root, "config.toml"), "utf8"), "a = 1\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("formats staged files when mise refuses the snapshot's own untrusted config", () => {
  const root = fixture(path.join(tmpdir(), "ose-staged-mise-"));
  const shims = mkdtempSync(path.join(tmpdir(), "ose-staged-shim-"));
  try {
    writeFileSync(path.join(root, ".mise.toml"), '[tools]\nnode = "24.24.0"\n');
    writeFileSync(path.join(root, ".oxfmtrc.json"), "{}\n");
    writeFileSync(path.join(root, "file.json"), '{"a":1}\n');
    // A stand-in for the mise node shim: like mise, it refuses a directory whose .mise.toml is not trusted.
    writeFileSync(
      path.join(shims, "node"),
      `#!/bin/sh
dir=$(pwd -P)
if [ -f "$dir/.mise.toml" ]; then
  case ":\${MISE_TRUSTED_CONFIG_PATHS:-}:" in
    *":$dir:"*) ;;
    *) echo "mise ERROR Config files in $dir/.mise.toml are not trusted." >&2; exit 1 ;;
  esac
fi
exec "\${MISE_REAL_NODE}" "$@"
`,
      { mode: 0o755 },
    );
    const shimEnv = {
      ...env,
      MISE_REAL_NODE: process.execPath,
      MISE_TRUSTED_CONFIG_PATHS: "",
      PATH: `${shims}${path.delimiter}${env.PATH}`,
    };
    execFileSync(staged, ["file.json"], { cwd: root, env: shimEnv, stdio: "pipe" });
    assert.equal(readFileSync(path.join(root, "file.json"), "utf8"), '{ "a": 1 }\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(shims, { recursive: true, force: true });
  }
});
