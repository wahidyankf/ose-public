import assert from "node:assert/strict";
import test from "node:test";
import { validateConfig } from "./oxfmt-safe-config.mjs";

test("accepts explicit stylesheet options and checks every override", () => {
  validateConfig({
    sortTailwindcss: { stylesheet: "./app.css" },
    overrides: [{ files: "*.tsx", options: { sortTailwindcss: false } }],
  });
  assert.throws(() =>
    validateConfig({
      sortTailwindcss: { stylesheet: "./app.css" },
      overrides: [{ files: "*.ts", options: { sortTailwindcss: { config: "./code.cjs" } } }],
    }),
  );
});
test("refuses prototype-shaped and plugin settings at every depth", () => {
  assert.throws(() => validateConfig(JSON.parse('{"overrides":[{"files":"*","options":{"__proto__":{}}}]}')));
  assert.throws(() => validateConfig({ overrides: [{ files: "*", options: { plugins: ["./evil.cjs"] } }] }));
});
test("rejects malformed ignore patterns instead of interpreting arbitrary values as path patterns", () => {
  for (const ignorePatterns of ["*.tsx", [1], { path: "*.tsx" }]) {
    assert.throws(() => validateConfig({ ignorePatterns }), /Invalid ignore patterns/u);
  }
});
for (const value of [
  true,
  { config: "./code.cjs" },
  { stylesheet: "/outside.css" },
  { stylesheet: "../outside.css" },
  { stylesheet: "./code.js" },
  { stylesheet: "./app.css", functions: [1] },
]) {
  test(`rejects unsafe sorting ${JSON.stringify(value)}`, () =>
    assert.throws(() => validateConfig({ sortTailwindcss: value })));
}

test("refuses a boolean Tailwind option given as text, a non-object config, plugins, and non-array overrides", () => {
  const sorting = { stylesheet: "a.css" };
  assert.throws(
    () => validateConfig({ sortTailwindcss: { ...sorting, preserveDuplicates: "yes" } }),
    /preserveDuplicates/u,
  );
  assert.throws(() => validateConfig(null), /Invalid Oxfmt config/u);
  assert.throws(() => validateConfig({ plugins: [], sortTailwindcss: sorting }), /Executable formatter plugins/u);
  assert.throws(() => validateConfig({ sortTailwindcss: sorting, overrides: {} }), /Invalid overrides/u);
});
