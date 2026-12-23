import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/integration/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@open-sharia-enterprise/ayokoding-data": fileURLToPath(new URL("src", import.meta.url)),
      "@ayokoding-test": fileURLToPath(new URL("tests/unit", import.meta.url)),
    },
  },
});
