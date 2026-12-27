import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import { cadeBundlePlugin } from "./cadeBundle";
import { evalFilesPlugin } from "./evalFiles";
import { pdfjsFilesPlugin } from "./pdfjsFiles";

const engineSrc = resolve(__dirname, "../engine/src");
const engineTests = resolve(__dirname, "../engine/tests");
const nodeFsStub = resolve(__dirname, "src/shims/nodeFsStub.ts");

const sharedAliases = [
  { find: "@openreturn/engine/facts", replacement: resolve(engineSrc, "facts/index.ts") },
  { find: "@openreturn/engine/scenarios", replacement: resolve(engineTests, "scenarios/index.ts") },
  { find: "@openreturn/engine", replacement: resolve(engineSrc, "index.ts") },
  /*
   * engine/src/catalog.ts has one top-level `import { promises as fs } from "node:fs"`
   * for offline fixture tests. Runtime form catalogs are bundled via static JSON imports,
   * so aliasing node:fs to a throwing stub keeps @openreturn/engine 100% untouched.
   */
  { find: "node:fs", replacement: nodeFsStub },
];

export default defineConfig({
  plugins: [
    cadeBundlePlugin(),
    pdfjsFilesPlugin(),
    evalFilesPlugin(),
    react(),
    tailwindcss(),
    process.env.OPENRETURN_E2E_PACKAGED === "1" && {
      name: "openreturn-window-test",
      apply: "build",
      transformIndexHtml: {
        order: "pre",
        handler: () => [
          { tag: "script", attrs: { type: "module" }, children: 'import "@wdio/tauri-plugin"' },
        ],
      },
    },
  ],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    fs: {
      allow: [resolve(__dirname, "..")],
    },
  },
  resolve: {
    alias: sharedAliases,
  },
  /*
   * The document reader's packages, which are CommonJS. Vite would find them only when the
   * first file is read, and load the page anew in the middle of it.
   */
  optimizeDeps: {
    include: [
      "tesseract.js-core/tesseract-core-simd-lstm.js",
      "tesseract.js/src/worker-script/index.js",
      "unpdf",
      "unpdf/pdfjs",
    ],
  },
  worker: {
    format: "es",
    plugins: () => [],
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
  build: {
    /*
     * Syntax for the whole app. Newer APIs such as Promise.try are needed only for reading
     * documents here. Check them on attachment (documents/apart.ts), so typing still works.
     */
    target: ["es2022", "safari16", "chrome115"],
    outDir: "dist",
    emptyOutDir: true,
  },
});
