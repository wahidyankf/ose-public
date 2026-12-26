import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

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
      "@open-sharia-enterprise/ts-web-ui-token": fileURLToPath(new URL("src", import.meta.url)),
    },
  },
});
