/*
 * Serves pdf.js's decoders for scanned pages (fax, JBIG2 and JPEG 2000 pictures) at /pdfjs/,
 * in a development run and in a build. Without them pdf.js draws such a page blank, and says
 * nothing. These are its plain JavaScript decoders: the page's security policy runs no
 * WebAssembly.
 */
import { createReadStream, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import type { Plugin } from "vite";

const FOLDER = resolve(__dirname, "node_modules/pdfjs-dist/wasm");
const FILES = ["jbig2_nowasm_fallback.js", "openjpeg_nowasm_fallback.js"];

export function pdfjsFilesPlugin(): Plugin {
  return {
    name: "openreturn-pdfjs-files",
    configureServer(server) {
      server.middlewares.use("/pdfjs", (request, response, next) => {
        const file = basename((request.url ?? "").split("?")[0]);
        if (!FILES.includes(file)) return next();
        response.setHeader("content-type", "text/javascript");
        createReadStream(resolve(FOLDER, file)).pipe(response);
      });
    },
    generateBundle() {
      for (const file of FILES)
        this.emitFile({
          type: "asset",
          fileName: `pdfjs/${file}`,
          source: readFileSync(resolve(FOLDER, file)),
        });
    },
  };
}
