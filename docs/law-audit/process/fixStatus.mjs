/*
 * Writes docs/law-audit/fixes/README.md: the state of every class 1 finding.
 * Run from the repository root: node docs/law-audit/process/fixStatus.mjs
 *
 * It reads two folders. docs/law-audit/forms/<form>.md holds the findings (the
 * audit's script writes those files). docs/law-audit/fixes/<form>.md holds one
 * row for each finding a fix handled, with its outcome. A class 1 finding with
 * no row is open.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const FORMS_DIR = "docs/law-audit/forms";
const FIXES_DIR = "docs/law-audit/fixes";
const OUTCOMES = ["fixed", "already fixed", "refuted", "gap reported", "needs a person"];

const markdownFiles = (dir) =>
  readdirSync(dir).filter((name) => name.endsWith(".md") && name !== "README.md");

/* "**8960-F1** (high confidence)..." under "## Class 1" gives "8960-F1". */
function classOneIds(text) {
  const lines = text.split("\n");
  const ids = [];
  let inClassOne = false;
  for (const line of lines) {
    if (line.startsWith("## ")) inClassOne = line.startsWith("## Class 1");
    if (inClassOne && line.startsWith("**")) ids.push(line.slice(2).split("**")[0]);
  }
  return ids;
}

const cells = (row) =>
  row
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());

/* The outcome column can say more than the outcome ("fixed (side effect of F5)"). */
const MATCH_ORDER = ["already fixed", "refuted", "gap reported", "needs a person", "fixed"];
const outcomeOf = (text) =>
  MATCH_ORDER.find((outcome) => text.toLowerCase().includes(outcome)) ?? "other";

/* Rows of a fixes file whose first cell starts with a finding id of any form. */
function fixRows(text) {
  return text
    .split("\n")
    .filter((line) => line.startsWith("| ") && line.includes("-F"))
    .map(cells)
    .filter((row) => row.length >= 2 && !row[0].startsWith("Finding"))
    .map((row) => ({ id: row[0].split(" ")[0], outcome: outcomeOf(row[1]) }));
}

const findingIds = new Map(
  markdownFiles(FORMS_DIR).map((name) => [
    name.slice(0, -3),
    classOneIds(readFileSync(`${FORMS_DIR}/${name}`, "utf8")),
  ]),
);
const handled = new Map(
  markdownFiles(FIXES_DIR)
    .flatMap((name) => fixRows(readFileSync(`${FIXES_DIR}/${name}`, "utf8")))
    .map((row) => [row.id, row.outcome]),
);

const count = (ids, outcome) => ids.filter((id) => handled.get(id) === outcome).length;
const openIds = (ids) => ids.filter((id) => !handled.has(id));

const formRows = [...findingIds.entries()]
  .filter(([, ids]) => ids.length > 0)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([form, ids]) => {
    const open = openIds(ids);
    const link =
      handled.size > 0 && ids.some((id) => handled.has(id)) ? `[${form}](${form}.md)` : form;
    const counts = OUTCOMES.map((outcome) => count(ids, outcome)).join(" | ");
    const openText = open.length === 0 ? "none" : open.map((id) => id.split("-F")[1]).join(", ");
    return `| ${link} | ${ids.length} | ${counts} | ${open.length} | ${openText} |`;
  });

const everyId = [...findingIds.values()].flat();
const totals = OUTCOMES.map((outcome) => `- ${outcome}: ${count(everyId, outcome)}`);

const text = [
  "# Law audit fixes: the state of each class 1 finding",
  "",
  "This file is written by `node docs/law-audit/process/fixStatus.mjs`. Do not edit it by hand.",
  "",
  "A class 1 finding says the official texts agree and the engine does something else or less. Each fix records its outcome in `<form>.md` in this folder, one row for each finding, with the test that shows it. A finding with no row is open.",
  "",
  "The outcomes:",
  "",
  "- **fixed**: a test from the finding failed, and the rule now passes it.",
  "- **already fixed**: the audit ran on older code; a test now locks the right result.",
  "- **refuted**: the texts do not support the finding; the row says why.",
  "- **gap reported**: the case now shows a named gap where it was silent; the rule is still to write.",
  "- **needs a person**: the fix would change a pattern of the repository.",
  "",
  "Errors that a fix saw in another form, outside its list, are in [seen-elsewhere.md](seen-elsewhere.md).",
  "",
  "## Totals",
  "",
  `- class 1 findings: ${everyId.length}`,
  ...totals,
  `- open: ${openIds(everyId).length}`,
  "",
  "## By form",
  "",
  "The last column lists the open findings by number (`3, 4` means F3 and F4).",
  "",
  `| Form | Class 1 | ${OUTCOMES.join(" | ")} | Open | Open findings |`,
  `| --- | --- | ${OUTCOMES.map(() => "---").join(" | ")} | --- | --- |`,
  ...formRows,
  "",
].join("\n");

writeFileSync(`${FIXES_DIR}/README.md`, text);
console.log(`${everyId.length} class 1 findings, ${openIds(everyId).length} open`);
