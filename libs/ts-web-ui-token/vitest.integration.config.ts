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
      "@open-sharia-enterprise/ts-web-ui-token": fileURLToPath(new URL("src", import.meta.url)),
    },
  },
});
