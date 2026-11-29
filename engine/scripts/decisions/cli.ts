/*
 * Writes the rows of every form's DECISIONS.md into docs/rule-decisions.md,
 * between its form-decisions markers. `npm run decisions` writes the document;
 * `npm run decisions -- --check` changes nothing and fails when the document is
 * stale or a row's id does not match a DECISION comment. The document is
 * regenerated with the reports, not in each form's pull request.
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { ENGINE_ROOT, engineSrcDir } from "../../paths.js";
import { FORMS } from "../../src/registry.js";
import { replaceBetween } from "../coverage/readme.js";
import {
  commentIdsIn,
  DECISION_MARKERS,
  parseDecisionFile,
  renderDecisions,
  unmatchedIds,
  type DecisionFile,
} from "./decisions.js";

const DOCUMENT_PATH = resolve(ENGINE_ROOT, "../docs/rule-decisions.md");

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : [full];
  });
}

function main(): void {
  const check = process.argv.includes("--check");
  const all = filesUnder(engineSrcDir);
  const files: DecisionFile[] = all
    .filter((path) => path.endsWith("/DECISIONS.md"))
    .map((path) => ({
      folder: relative(engineSrcDir, path).split("/").slice(0, -1).join("/"),
      text: readFileSync(path, "utf8"),
    }));
  const commentIds = new Set(
    all
      .filter((path) => path.endsWith(".ts"))
      .flatMap((path) => commentIdsIn(readFileSync(path, "utf8"))),
  );
  const problems = unmatchedIds(files.flatMap(parseDecisionFile), commentIds);
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  const document = readFileSync(DOCUMENT_PATH, "utf8");
  const updated = replaceBetween(
    document,
    DECISION_MARKERS,
    renderDecisions(files, new Set(FORMS.map((spec) => spec.relativeDir))),
  );
  const where = relative(process.cwd(), DOCUMENT_PATH);
  if (check) {
    if (updated !== document) {
      console.error(`${where} is stale: run npm run decisions.`);
      process.exit(1);
    }
    console.log(`${where} is up to date (${files.length} DECISIONS.md files).`);
    return;
  }
  writeFileSync(DOCUMENT_PATH, updated);
  console.log(`Wrote ${where} from ${files.length} DECISIONS.md files.`);
}

main();
