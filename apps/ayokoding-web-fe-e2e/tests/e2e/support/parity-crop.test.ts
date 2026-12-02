import assert from "node:assert/strict";
import { test } from "node:test";

import { cropClip } from "./parity-crop.ts";

const viewport = { width: 375, height: 812 };

test("the clip is the component box grown by the margin on every side", () => {
  assert.deepEqual(cropClip({ x: 100, y: 50, width: 200, height: 300 }, 8, viewport), {
    x: 92,
    y: 42,
    width: 216,
    height: 316,
  });
});

test("the clip stops at the viewport's left and top edges", () => {
  assert.deepEqual(cropClip({ x: 2, y: 0, width: 280, height: 812 }, 8, viewport), {
    x: 0,
    y: 0,
    width: 290,
    height: 812,
  });
});

test("the clip stops at the viewport's right and bottom edges", () => {
  assert.deepEqual(cropClip({ x: 300, y: 700, width: 100, height: 200 }, 8, viewport), {
    x: 292,
    y: 692,
    width: 83,
    height: 120,
  });
});

test("a zero margin returns the component box", () => {
  assert.deepEqual(cropClip({ x: 10, y: 20, width: 30, height: 40 }, 0, viewport), {
    x: 10,
    y: 20,
    width: 30,
    height: 40,
  });
});
