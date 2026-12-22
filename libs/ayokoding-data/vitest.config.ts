import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    coverage: {
      include: ["src/**/*.ts"],
      reportsDirectory: "coverage/unit",
    },
  },
  resolve: {
    alias: {
      "@open-sharia-enterprise/ayokoding-data": fileURLToPath(new URL("src", import.meta.url)),
    },
  },
});
