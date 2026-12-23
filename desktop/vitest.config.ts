import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import { cadeBundlePlugin } from "./cadeBundle";

const engineSrc = resolve(__dirname, "../engine/src");
const engineTests = resolve(__dirname, "../engine/tests");

export default defineConfig({
  plugins: [cadeBundlePlugin()],
  resolve: {
    alias: [
      { find: "@openreturn/engine/facts", replacement: resolve(engineSrc, "facts/index.ts") },
      {
        find: "@openreturn/engine/scenarios",
        replacement: resolve(engineTests, "scenarios/index.ts"),
      },
      { find: "@openreturn/engine", replacement: resolve(engineSrc, "index.ts") },
    ],
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
