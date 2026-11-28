#!/usr/bin/env node
/*
 * The engine's unit tests for the commit hook.
 *
 * Each form has two kinds of unit test. `lines.test.ts` and the like check
 * arithmetic and are fast. `form.test.ts` computes a whole return in each
 * test, to check how the form connects to the others, and one file takes 10
 * to 40 seconds: the 100 or so of them were 93% of the unit test time.
 *
 * The hook runs every fast test, and the `form.test.ts` files only of the
 * forms that the commit changes. GitHub runs all of them for each pull
 * request (.github/workflows/gates.yml), and `npm run test:unit` runs all of
 * them here.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SLOW_TEST = "form.test.ts";

/* The folders that hold forms, each with the test folder that mirrors it. */
const FORM_ROOTS = [
  { source: "engine/src/federal/", tests: "engine/tests/unit/federal/" },
  { source: "engine/src/state/ca/", tests: "engine/tests/unit/state/ca/" },
];

const stagedFiles = () =>
  execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\n")
    .filter((line) => line.length > 0);

/* The form.test.ts of the form a staged file belongs to, when it has one. */
const slowTestOf = (file) =>
  FORM_ROOTS.flatMap(({ source, tests }) =>
    [source, tests]
      .filter((prefix) => file.startsWith(prefix))
      .map((prefix) => file.slice(prefix.length).split("/"))
      .filter((parts) => parts.length > 1)
      .map((parts) => join(tests, parts[0], SLOW_TEST)),
  ).filter((testFile) => existsSync(join(root, testFile)));

const vitest = (args) =>
  spawnSync("npx", ["vitest", "run", ...args], { cwd: join(root, "engine"), stdio: "inherit" })
    .status ?? 1;

const fromEngine = (file) => file.slice("engine/".length);

const fast = vitest(["tests/unit", "--exclude", `**/${SLOW_TEST}`]);
if (fast !== 0) process.exit(fast);

const slow = [...new Set(stagedFiles().flatMap(slowTestOf))].map(fromEngine);
if (slow.length === 0) {
  console.log(`No form changed: no ${SLOW_TEST} to run.`);
  process.exit(0);
}
console.log(`Whole-return tests of the forms this commit changes: ${slow.join(", ")}`);
process.exit(vitest(slow));
