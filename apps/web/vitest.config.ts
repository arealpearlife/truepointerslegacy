import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
  resolve: {
    alias: [
      {
        find: "@truepointers/commerce/shopify-admin",
        replacement: path.resolve(__dirname, "../../packages/commerce/src/shopify/admin.ts"),
      },
      {
        find: "@truepointers/commerce/approval",
        replacement: path.resolve(__dirname, "../../packages/commerce/src/approval.ts"),
      },
      {
        find: "@truepointers/commerce/shopify",
        replacement: path.resolve(__dirname, "../../packages/commerce/src/shopify/client.ts"),
      },
      {
        find: "@truepointers/commerce/testing",
        replacement: path.resolve(__dirname, "../../packages/commerce/src/testing.ts"),
      },
      {
        find: "@truepointers/commerce",
        replacement: path.resolve(__dirname, "../../packages/commerce/src/index.ts"),
      },
      { find: "@", replacement: path.resolve(__dirname, "src") },
    ],
  },
});
