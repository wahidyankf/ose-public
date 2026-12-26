import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        // Non-production code (category N): the test setup and doubles. Reason also in the project README.
        "src/test/**",
      ],
      thresholds: {
        // Repository-enforced floor (AC-COVERAGE-01): every metric must reach 99%.
        // Vitest fails the run when any of these four metrics falls below its floor.
        lines: 99,
        functions: 99,
        branches: 99,
        statements: 99,
      },
      reporter: ["text", "json-summary", "lcov"],
    },
    // This project has no isolated local-resource boundary, so it owns no Integration runtime.
    include: ["tests/unit/**/*.test.{ts,tsx}", "tests/unit/**/*.steps.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
  },
});
