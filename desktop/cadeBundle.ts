/*
 * How the desktop bundles Cade's and Canon's own code (cade/src/mastra, canon/src) for the
 * WebView.
 *
 * - Mastra's agent, tool, skill, request-context and workflow
 *   modules become the small stand-ins in src/shims/mastra.
 * - Modules that need Node (files, the library files)
 *   become the files in src/cadeHost and src/canonHost with the same exports.
 * - Node built-ins imported by cade/, canon/ or engine/ become stubs: they are only
 *   read for default paths that the desktop never uses.
 *
 * Shared by vite.config.ts and vitest.config.ts.
 */
import path from "node:path";
import type { Plugin } from "vite";

/* Vite's module ids have forward slashes on every system. Node's paths have backslashes on Windows. */
const slashed = (file: string) => file.replaceAll("\\", "/");
const resolve = (...parts: string[]) => slashed(path.resolve(...parts));

const desktop = __dirname;
const repo = resolve(desktop, "..");
const cade = resolve(repo, "cade/src/mastra");
const shims = resolve(desktop, "src/shims");
const host = resolve(desktop, "src/cadeHost");
const canon = resolve(repo, "canon/src");
const canonHost = resolve(desktop, "src/canonHost");

const bareModules: Record<string, string> = {
  "@mastra/core/agent": resolve(shims, "mastra/agent.ts"),
  "@mastra/core/tools": resolve(shims, "mastra/tools.ts"),
  "@mastra/core/skills": resolve(shims, "mastra/skills.ts"),
  "@mastra/core/request-context": resolve(shims, "mastra/requestContext.ts"),
  "@mastra/core/workflows": resolve(shims, "mastra/workflows.ts"),
};

const nodeModulesForShared: Record<string, string> = {
  "node:fs": resolve(shims, "nodeFsStub.ts"),
  "node:path": resolve(shims, "node/path.ts"),
  "node:url": resolve(shims, "node/url.ts"),
  "dotenv/config": resolve(shims, "node/empty.ts"),
  "@libsql/client": resolve(shims, "libsqlStub.ts"),
};

/* A file of Cade or Canon (without extension) → the desktop's file with the same exports. */
const replacedModules: Record<string, string> = {
  [resolve(cade, "db/blobStore")]: resolve(host, "blobStore.ts"),
  [resolve(cade, "formAssets")]: resolve(host, "formAssets.ts"),
  [resolve(canon, "db/libsql")]: resolve(canonHost, "libraryDb.ts"),
};

const sharedRoots = ["cade/", "canon/", "engine/"].map((folder) => `${resolve(repo, folder)}/`);
const stripExt = (id: string) => id.replace(/\?.*$/, "").replace(/\.(ts|tsx|js|mjs)$/, "");

export function cadeBundlePlugin(): Plugin {
  return {
    name: "openreturn-cade-bundle",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (bareModules[source]) return bareModules[source];
      if (importer && nodeModulesForShared[source]) {
        if (sharedRoots.some((root) => slashed(importer).startsWith(root))) {
          return nodeModulesForShared[source];
        }
      }
      if (!importer || !source.startsWith(".")) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved) return null;
      return replacedModules[stripExt(slashed(resolved.id))] ?? null;
    },
  };
}
