/*
 * The decisions of each form: the rows of every DECISIONS.md under engine/src,
 * copied into docs/rule-decisions.md between two marker lines. A row's id is
 * `<folder>-<n>`, where <folder> is the name of the folder that holds the file
 * (the form's short name, `1040`, `schedule-lep`, or a shared folder, `facts`).
 * It is fixed when the row is written, so no id depends on the merge order.
 */

import type { Markers } from "../coverage/readme.js";

export const DECISION_MARKERS: Markers = {
  start: "<!-- form-decisions:start -->",
  end: "<!-- form-decisions:end -->",
};

/* The columns of the log, in its order. Every DECISIONS.md table has them. */
export const DECISION_COLUMNS = [
  "#",
  "Date",
  "Form",
  "Question",
  "Text A",
  "Text B",
  "Decision",
  "Dollars",
  "Where",
  "What the statute says (26 U.S.C.)",
] as const;

export const HEADER_ROW = `| ${DECISION_COLUMNS.join(" | ")} |`;
export const SEPARATOR_ROW = `| ${DECISION_COLUMNS.map(() => "---").join(" | ")} |`;

export type Group = "federal" | "california" | "shared";

export interface DecisionFile {
  /* The folder that holds DECISIONS.md, relative to engine/src ("federal/8990"). */
  folder: string;
  text: string;
}

export interface DecisionRow {
  id: string;
  folder: string;
  number: number;
  line: string;
}

/* A form's folder is federal or California; any other folder is shared code. */
export function groupOf(folder: string, formDirs: ReadonlySet<string>): Group {
  if (!formDirs.has(folder)) return "shared";
  return folder.startsWith("state/") ? "california" : "federal";
}

export const prefixOf = (folder: string): string => folder.split("/").at(-1) ?? folder;

/* The id is the text of the row's first cell. */
function idOfRow(line: string): string {
  return line.slice(1, line.indexOf("|", 1)).trim();
}

/* Collapse Prettier column padding so padded DECISIONS.md tables match HEADER_ROW. */
function normalizeTableRow(line: string): string {
  const trimmed = line.trim();
  const inner = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  const cells = inner.split(/(?<!\\)\|/).map((cell) => cell.trim());
  return `| ${cells.join(" | ")} |`;
}

/* The rows of one DECISIONS.md, each checked: the table's columns, then each id. */
export function parseDecisionFile(file: DecisionFile): DecisionRow[] {
  const lines = file.text.split("\n");
  const header = lines.findIndex((line) => line.startsWith("|") && idOfRow(line) === "#");
  const where = `engine/src/${file.folder}/DECISIONS.md`;
  if (header === -1) throw new Error(`${where}: no table whose first column is "#".`);
  if (normalizeTableRow(lines[header]!) !== HEADER_ROW) {
    throw new Error(`${where}: the table's columns must be exactly:\n${HEADER_ROW}`);
  }
  const rows: DecisionRow[] = [];
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith("|")) break;
    rows.push(checkedRow(normalizeTableRow(line), file.folder, where));
  }
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) throw new Error(`${where}: the id ${row.id} is used twice.`);
    seen.add(row.id);
  }
  return rows;
}

function checkedRow(line: string, folder: string, where: string): DecisionRow {
  const id = idOfRow(line);
  const prefix = prefixOf(folder);
  const number = Number(id.slice(prefix.length + 1));
  if (!id.startsWith(`${prefix}-`) || !Number.isInteger(number) || number < 1) {
    throw new Error(
      `${where}: the id "${id}" must be ${prefix}-<n>, with n a whole number from 1.`,
    );
  }
  return { id, folder, number, line };
}

const GROUP_TITLES: Record<Group, string> = {
  federal: "Federal forms",
  california: "California forms",
  shared: "Shared code",
};

/* The body between the markers: one table for each group, by folder, then by number. */
export function renderDecisions(files: DecisionFile[], formDirs: ReadonlySet<string>): string {
  const rows = files.flatMap(parseDecisionFile);
  if (rows.length === 0) return "No form has a decision in its DECISIONS.md yet.";
  const byOrder = (one: DecisionRow, other: DecisionRow) =>
    one.folder === other.folder
      ? one.number - other.number
      : one.folder.localeCompare(other.folder);
  return (["federal", "california", "shared"] as const)
    .map((group) => {
      const inGroup = rows.filter((row) => groupOf(row.folder, formDirs) === group).sort(byOrder);
      if (inGroup.length === 0) return "";
      return [
        `### ${GROUP_TITLES[group]}`,
        "",
        HEADER_ROW,
        SEPARATOR_ROW,
        ...inGroup.map((row) => row.line),
      ].join("\n");
    })
    .filter(Boolean)
    .join("\n\n");
}

/*
 * Every new row names its id in the DECISION comment of the code that applies
 * it, `DECISION (<date>, by the author, <id>):`, and every id in a comment has
 * a row. Returns the problems, one sentence each.
 */
export function unmatchedIds(rows: DecisionRow[], commentIds: ReadonlySet<string>): string[] {
  const rowIds = new Set(rows.map((row) => row.id));
  return [
    ...[...rowIds]
      .filter((id) => !commentIds.has(id))
      .map((id) => `The row ${id} has no DECISION comment in engine/src that names it.`),
    ...[...commentIds]
      .filter((id) => !rowIds.has(id))
      .map((id) => `A DECISION comment names ${id}, and no DECISIONS.md has that row.`),
  ].sort();
}

/*
 * The ids that DECISION comments name: the item after the last comma in the
 * parentheses, `(2026-11-29, by the author, 8990-1)`. An older comment,
 * `(2026-11-24, by the author)` or `(2026-11-24)`, names none.
 */
export function commentIdsIn(source: string): string[] {
  const ids: string[] = [];
  for (const match of source.matchAll(/DECISION \(([^)]*)\)/g)) {
    const parts = (match[1] ?? "").split(",");
    const last = parts.at(-1)?.trim() ?? "";
    if (
      parts.length > 1 &&
      /^[A-Za-z0-9-]*[A-Za-z0-9]-\d+$/.test(last) &&
      !/^\d{4}-\d{2}-\d{2}$/.test(last)
    ) {
      ids.push(last);
    }
  }
  return ids;
}
