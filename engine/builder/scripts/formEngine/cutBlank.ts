/*
 * blank.pdf from the pages of an official publication that print the form:
 * blank.cut.json names the source document, its sha256 and the pages. The
 * source PDF is a download of the sidecar's sourceUrl; a file with another
 * sha256 is refused.
 */

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { blankCutPath, cutPages, readBlankCut, sha256Of } from "../../src/cutPages.js";
import { formTargetFromArgv, REPO_ROOT } from "../../src/formTarget.js";
import type { Command } from "../lib/cli";

async function run(argv: string[]): Promise<void> {
  const target = formTargetFromArgv(argv);
  const fromFlag = argv.find((arg) => arg.startsWith("--from="));
  if (!fromFlag) throw new Error("--from=<the downloaded source PDF> is required");
  if (!existsSync(blankCutPath(target.pdfPath))) {
    throw new Error(`${relative(REPO_ROOT, blankCutPath(target.pdfPath))} not found`);
  }
  const cut = readBlankCut(target.pdfPath);
  // npm runs the CLI in engine/builder; a relative path is read from the folder npm was started in.
  const startDir = process.env.INIT_CWD ?? process.cwd();
  const source = await readFile(resolve(startDir, fromFlag.slice("--from=".length)));
  const sha256 = sha256Of(source);
  if (sha256 !== cut.sha256) {
    throw new Error(`the source PDF has sha256 ${sha256}; blank.cut.json expects ${cut.sha256}`);
  }
  const blank = await cutPages(source, cut.pages);
  await writeFile(target.pdfPath, blank);
  console.log(
    `wrote ${relative(REPO_ROOT, target.pdfPath)}: pages ${cut.pages.join(", ")} of ${cut.docId} (sha256 ${sha256Of(blank)})`,
  );
}

export const cutBlankCommand: Command = {
  name: "cut-blank",
  summary: "Write a form's blank.pdf from the publication pages that blank.cut.json names",
  usage: "<federal/<short> | state/<st>/<short>> --from=<source PDF>",
  options: [
    { flag: "--from=<path>", desc: "the source PDF, downloaded from blank.cut.json's sourceUrl" },
    { flag: "--tax-year=<year>", desc: "default 2025" },
  ],
  run,
};
