import assert from "node:assert/strict";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import nodePath from "node:path";
import test from "node:test";
import { inspectCssGraph } from "./oxfmt-safe-css.mjs";

const EXPECTED_GRAPH_SIZE = 2;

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
