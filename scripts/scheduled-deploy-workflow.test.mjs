// Copyright (c) 2026 wahidyankf
import assert from "node:assert/strict";
import test from "node:test";

import { commandsOf, jobIds, jobLines, mapping, needsOf, topBlock } from "./scheduled-deploy-workflow.mjs";

// The workflow contracts of the scheduled deploys run from the module itself. These cases pin the parser's
// behaviour on the shapes the contracts never meet: a file with no jobs, an unknown job, a block-form needs list,
// and a backslash continuation at the end of a script.

const KEY_INDENT = 2;

test("topBlock reads a column-0 key's lines and reports a missing key as absent", () => {
  assert.equal(topBlock("name: x\n", "jobs"), null);
  assert.deepEqual(topBlock("jobs:\n  a:\n    runs-on: x\non: push\n", "jobs"), ["  a:", "    runs-on: x"]);
});

test("mapping reads scalars at one indent, and no lines give an empty mapping", () => {
  assert.deepEqual(mapping(null, KEY_INDENT), {});
  assert.deepEqual(mapping(["  if: x", "    nested: y"], KEY_INDENT), { if: "x" });
});

test("jobIds and jobLines are empty for a file with no jobs", () => {
  assert.deepEqual(jobIds("on: push\n"), []);
  assert.equal(jobLines("on: push\n", "a"), null);
});

test("jobLines returns each job's own lines, the last one to the end of the block", () => {
  const text = "jobs:\n  a:\n    runs-on: x\n  b:\n    runs-on: y\n";
  assert.deepEqual(jobLines(text, "a"), ["    runs-on: x"]);
  assert.deepEqual(jobLines(text, "b"), ["    runs-on: y", ""]);
  assert.equal(jobLines(text, "missing"), null);
});

test("needsOf is empty without a needs key and reads a block-form list past blank lines", () => {
  assert.deepEqual(needsOf([]), []);
  assert.deepEqual(needsOf(["    runs-on: x", "    needs:", "      - a", "", "      - b", "    steps:"]), ["a", "b"]);
});

test("commandsOf joins backslash continuations and keeps a continued final command", () => {
  assert.deepEqual(commandsOf(["echo a \\", "  b", "echo c"]), ["echo a  b", "echo c"]);
  assert.deepEqual(commandsOf(["echo tail \\"]), ["echo tail"]);
});
