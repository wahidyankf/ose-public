import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/unit/**/*.test.{ts,tsx}", "tests/unit/**/*.steps.{ts,tsx}"],
    coverage: {
      include: ["src/**/*.ts"],
      reportsDirectory: "coverage/unit",
    },
  },
  resolve: {
    alias: {
      "@open-sharia-enterprise/ts-env-loader": path.resolve(import.meta.dirname, "src"),
      "@specs": path.resolve(import.meta.dirname, "../../specs"),
    },
  },
});
