import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/tests/**/*.test.ts", "scripts/review-bound.test.mjs"],
    environment: "node",
  },
});
