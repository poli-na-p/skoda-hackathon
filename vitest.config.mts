import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@pipelines": path.resolve(__dirname, "pipelines"),
      "@config": path.resolve(__dirname, "config"),
    },
  },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
