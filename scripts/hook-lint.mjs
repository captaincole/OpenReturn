#!/usr/bin/env node
/*
 * Format check and lint for the commit hook, on the staged files only.
 *
 * `npm run format:check` and `npm run lint` read every file of the repository
 * (about 80 seconds and 220 seconds on a busy machine). A commit changes a few
 * files, and those take a few seconds. GitHub runs both over the whole
 * repository for each pull request (.github/workflows/gates.yml).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/* The extensions that `npm run format:check` and `npm run lint` cover. */
const CHECKED = [".ts", ".tsx", ".mjs", ".js"];

const staged = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"], {
  cwd: root,
  encoding: "utf8",
})
  .split("\n")
  .filter((file) => CHECKED.some((extension) => file.endsWith(extension)));

if (staged.length === 0) {
  console.log("No staged code file: nothing to format-check or lint.");
  process.exit(0);
}

const run = (tool, args) =>
  spawnSync("npx", [tool, ...args, ...staged], { cwd: root, stdio: "inherit" }).status ?? 1;

console.log(`Format check and lint of ${staged.length} staged file(s).`);
const format = run("prettier", ["--check", "--ignore-unknown"]);
if (format !== 0) process.exit(format);
/* A staged file that the lint config ignores is not a warning here. */
process.exit(run("eslint", ["--max-warnings", "0", "--no-warn-ignored"]));
