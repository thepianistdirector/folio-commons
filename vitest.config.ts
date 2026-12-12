import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";

const config = {
  test: {
    include: ["packages/*/tests/**/*.test.ts"],
    environment: "node",
  },
};

if (existsSync("examples/agents")) config.test.include.push("examples/agents/**/*.test.ts");
export default defineConfig(config);
