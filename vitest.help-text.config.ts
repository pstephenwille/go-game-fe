import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["help-text/**/*.test.ts"] },
});
