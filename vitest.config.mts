import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next.js enforces "server-only" at build time; in tests it is a no-op.
      "server-only": fileURLToPath(new URL("./tests/support/empty.ts", import.meta.url)),
    },
  },
  test: {
    projects: [
      // Engine, checks, workflow and API route: plain Node, no DOM.
      { extends: true, test: { name: "node", environment: "node", include: ["tests/**/*.test.ts"] } },
      // React components only: jsdom.
      { extends: true, test: { name: "dom", environment: "jsdom", include: ["tests/**/*.test.tsx"] } },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text-summary", "text", "html"],
    },
  },
});
