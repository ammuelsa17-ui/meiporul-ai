import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: [
        "src/lib/analytics/**/*.ts",
        "src/lib/validation/**/*.ts",
        "src/lib/comparison/**/*.ts",
        "src/lib/claims/**/*.ts",
        "src/lib/evidence/**/*.ts",
        "src/lib/explanations/**/*.ts",
        "src/lib/services/**/*.ts",
      ],
      exclude: ["**/index.ts", "**/types.ts", "**/evidence-types.ts"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
});
