import { defineConfig } from "vitest/config";

// The integration level runs the process-level contract tests: the ones that start a child process or read the
// source tree outside the unit folder. The unit run (vitest.config.ts) stays offline and reads nothing outside
// tests/unit and assets/js.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/integration/**/*.integration.test.ts"],
  },
});
