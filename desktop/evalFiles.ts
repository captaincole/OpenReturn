/*
 * Serves the documents of the evals to the page, in a development run only: the made-up
 * documents of the engine's scenarios, and the published scans that a person downloaded. A
 * build has no evals.
 */
import { createReadStream, existsSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import type { Plugin } from "vite";

const REPO = resolve(__dirname, "..");
const SCANS = ".scratch/prior-year-fixtures";

/* A git worktree has no scans of its own: it uses those of the main checkout above it. */
function scansFolder(): string {
  for (let folder = REPO; folder !== dirname(folder); folder = dirname(folder))
    if (existsSync(join(folder, SCANS))) return join(folder, SCANS);
  return join(REPO, SCANS);
}

export function evalFilesPlugin(): Plugin {
  return {
    name: "openreturn-eval-files",
    apply: "serve",
    configureServer(server) {
      const folders = { scenarios: join(REPO, "engine/tests/scenarios"), scans: scansFolder() };
      server.middlewares.use("/eval-files", (request, response) => {
        const [, kind, ...rest] = decodeURIComponent((request.url ?? "").split("?")[0]).split("/");
        const folder = folders[kind as keyof typeof folders];
        const file = folder && normalize(join(folder, ...rest));
        if (!file?.startsWith(`${folder}/`) || extname(file) !== ".pdf" || !existsSync(file)) {
          response.statusCode = 404;
          return response.end();
        }
        response.setHeader("content-type", "application/pdf");
        createReadStream(file).pipe(response);
      });
    },
  };
}
