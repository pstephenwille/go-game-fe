import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    optimizeDeps: {
      include: [
        "react",
        "react-dom/client",
        "react/jsx-dev-runtime",
        "vitest-browser-react",
        "@aws-amplify/ui-react",
        "aws-amplify",
        "aws-amplify/auth",
        "aws-amplify/utils",
        "@heroui/react",
        "@tanstack/react-query",
        "@tanstack/react-router",
        "ajv/dist/2020.js",
        "ajv-formats",
        "yaml",
      ],
    },
    test: {
      include: ["test/**/*.test.tsx"],
      testTimeout: 5_000,
      unstubGlobals: true,
      setupFiles: ["test/support/setup.ts"],
      browser: {
        enabled: true,
        headless: true,
        screenshotFailures: false,
        provider: playwright({
          contextOptions: { timezoneId: "UTC", locale: "en-US" },
        }),
        instances: [{ browser: "chromium" }],
      },
    },
  }),
);
