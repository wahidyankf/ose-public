import { defineConfig } from "vitest/config";

// The browser progress module is production code, so it is measured with the
// v8 instrument over the whole file. Coverage counts only the unit test file,
// and every metric must reach 99% (test-and-gate contract C15). An excluded
// file would need a category reason here; none is taken.
export default defineConfig({
  test: {
    environment: "node",
    include: [
      "assets/js/progress.test.ts",
      "assets/js/progress.dom.test.ts",
      "assets/js/learn-card-progress.dom.test.ts",
      "assets/js/completion-on-a-real-lesson.dom.test.ts",
      "assets/js/copy.dom.test.ts",
      "assets/js/last-updated.dom.test.ts",
      "assets/js/mobile-nav-width.dom.test.ts",
      "assets/js/search-dialog.dom.test.ts",
      "assets/js/calculator-request.dom.test.ts",
      "assets/js/calculator-address.dom.test.ts",
      "assets/js/swap-focus.dom.test.ts",
      "assets/js/shell.dom.test.ts",
      "tests/unit/build-assets.unit.test.ts",
    ],
    coverage: {
      provider: "v8",
      include: [
        "assets/js/progress.ts",
        "assets/js/copy.ts",
        "assets/js/last-updated.ts",
        "assets/js/mobile-nav-width.ts",
        "assets/js/search-dialog.ts",
        "assets/js/calculator-request.ts",
        "assets/js/calculator-address.ts",
        "assets/js/swap-focus.ts",
        "assets/js/shell.ts",
      ],
      all: true,
      reportsDirectory: "coverage/browser",
      reporter: ["text", "json-summary"],
      thresholds: {
        lines: 99,
        functions: 99,
        branches: 99,
        statements: 99,
      },
    },
  },
});
