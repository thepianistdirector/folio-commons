import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/tests/**/*.test.ts", "examples/agents/**/*.test.ts"],
    environment: "node",
  },
});
