import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

/*
 * What reading a file needs beside this server's own code, found by its path when there
 * is something to read: a Node to start (reader.ts) and the files of the OCR engine
 * (ocr.ts). A bundler can't see them. A build that packs the server as one program, as a
 * desktop app may, has this one place to set.
 */

const { resolve } = createRequire(import.meta.url);

/*
 * What a program needs of its computer: where files and libraries are. The other process opens
 * files that may be hostile, so it gets nothing else that the server has, such as an API key or
 * what its own Node is told to load or listen on.
 */
const NEEDED =
  "PATH HOME TMPDIR TEMP TMP SystemRoot LD_LIBRARY_PATH NODE_PATH NAPI_RS_NATIVE_LIBRARY_PATH";
const environment = () =>
  Object.fromEntries(NEEDED.split(" ").map((name) => [name, process.env[name]]));

/*
 * How to run a module in a process of its own. A server that is packed as one program is not
 * itself a Node, and names one in READER_NODE_PATH; Electron is one when it is told to be.
 */
export const nodeFor = (module: string) => ({
  execPath: process.env.READER_NODE_PATH || process.execPath,
  /* From source, as in a test: a built server has no TypeScript left. */
  execArgv: module.endsWith(".ts") ? ["--import", pathToFileURL(resolve("tsx")).href] : [],
  env: { ...environment(), ELECTRON_RUN_AS_NODE: "1" },
  windowsHide: true,
});

/* The neural reader only, in whole numbers: three megabytes, and as good on print as the full one. */
const LANGUAGE = "4.0.0_best_int/eng.traineddata.gz";

export const engineFiles = () => ({
  script: resolve("tesseract.js/src/worker-script/index.js"),
  core: resolve("tesseract.js/src/worker-script/node/getCore.js"),
  language: path.join(path.dirname(resolve("@tesseract.js-data/eng/package.json")), LANGUAGE),
});
