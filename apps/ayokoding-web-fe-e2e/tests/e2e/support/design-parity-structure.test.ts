import assert from "node:assert/strict";
import { test } from "node:test";

import { chromium } from "@playwright/test";

import { readStructure } from "./parity-structure.ts";

// A state row compares its component only (D39), so the structure reader scopes to the component root on both sites.
// The page here has a landmark and a heading outside the component, a component with its own landmark and headings,
// and a hidden panel that the reader must leave out.
const page = `<header><nav aria-label="Outside"><a href="/">home</a></nav><h1>Page</h1></header>
<div id="menu" role="menu"><nav aria-label="Inside"><a href="#">one</a></nav><h2>Inside</h2><h3>Deeper</h3></div>
<div id="closed" hidden><h2>Hidden</h2></div>`;

test("a scoped read counts only the landmarks and headings inside its component root", async () => {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage();
    await tab.setContent(page);
    const scoped = await readStructure(tab, "#menu");
    assert.deepEqual(scoped.landmarks, ["nav"]);
    assert.deepEqual(scoped.headings, ["h2", "h3"]);
    assert.deepEqual(scoped.focus, ["a:one"]);
  } finally {
    await browser.close();
  }
});

test("an unscoped read counts the whole page and still leaves out the hidden panel", async () => {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage();
    await tab.setContent(page);
    const whole = await readStructure(tab);
    assert.deepEqual(whole.landmarks, ["header", "nav", "nav"]);
    assert.deepEqual(whole.headings, ["h1", "h2", "h3"]);
  } finally {
    await browser.close();
  }
});

test("a component root the page does not render reads as an empty structure", async () => {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage();
    await tab.setContent(page);
    assert.deepEqual(await readStructure(tab, "#absent"), { landmarks: [], headings: [], focus: [] });
  } finally {
    await browser.close();
  }
});
