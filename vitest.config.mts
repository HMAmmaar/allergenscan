import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
  test: {
    passWithNoTests: false,
    exclude: [
      "node_modules",
      ".next",
      "out",
      "build",
      "dist",
      ".gemini",
      ".android",
      ".gradle",
      ".cache",
      ".config",
      ".local",
      ".npm",
      "upload",
    ],
  },
});
