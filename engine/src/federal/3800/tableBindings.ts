/*
 * The bindings of Parts III to VI, one rule per column (issue #175). Each
 * catalog field `<page>.<part>.<row key>_col_<column>` finds its row in the
 * tables of rows.ts, or its total line, or its Part V or VI row on this copy.
 */

import { RESEARCH_CREDIT_KEY } from "../../facts/index.js";
import { numberOrBlank } from "../../money.js";
import { payrollOf } from "../6765/payroll.js";
import {
  PART_V_ROWS_PER_COPY,
  PART_VI_ROWS_PER_COPY,
  partVCredits,
  partVICarryovers,
  partVIRow,
  partVRow,
} from "./breakdown.js";
import catalogJson from "./catalog.json";
import { addCells, isGap, type Cell } from "./cells.js";
import { makesElection, type Carryover, type CurrentCredit } from "./credits.js";
import {
  carryforwardOf,
  form3800Of,
  form3800RowsOf,
  partIIIRowOf,
  partIIIUsed,
  partIVRowOf,
  usedBy,
  type Form3800Result,
  type Form3800Rows,
} from "./form.js";
import { partIVColumns, type PartIIIColumns } from "./rowLines.js";
import { PART_III_ROWS, PART_IV_ROWS } from "./rows.js";
import type { Accessor, Form3800Info } from "./tax.js";

export type Value = number | string | boolean | Cell;
export type Rule = (form: Accessor, info: Form3800Info) => Value;

const FORM_PREFIX = "form-3800.";
const COLUMN_MARK = "_col_";

/* A table field split into its page, part, row key and column; undefined for any other field. */
function tableFieldOf(fieldId: string) {
  const [page, part, rest] = fieldId.slice(FORM_PREFIX.length).split(".");
  if (rest === undefined || !part.startsWith("part")) return undefined;
  const mark = rest.lastIndexOf(COLUMN_MARK);
  return {
    page: Number(page),
    part,
    key: rest.slice(0, mark),
    column: rest.slice(mark + COLUMN_MARK.length),
  };
}

const withRows =
  (pick: (rows: Form3800Rows) => Value): Rule =>
  (form, info) => {
    const rows = form3800RowsOf(form, info);
    return rows === undefined ? undefined : pick(rows);
  };
const withResult =
  (pick: (result: Form3800Result) => Value): Rule =>
  (form, info) => {
    const result = form3800Of(form, info);
    return result === undefined ? undefined : pick(result);
  };

/*
 * Empty-row early exit (skip blank table cells before evaluating the form):
 * Form 3800 has 1,635 catalog fields, nearly all Part III–VI table cells that
 * stay blank on a typical return. Because the engine only caches committed `ok`
 * results and retries `undefined` on every fixpoint pass, letting blank table
 * cells call `form3800RowsOf` / `form3800Of` re-evaluates Form 3800 (and
 * Form 8582-CR) over a thousand times per pass. We prefer checking `info` up
 * front to skip provably empty rows rather than caching computed form results
 * across fields or passes, which keeps validation simple and avoids stale reads
 * or skipped cross-form dependency/gap tracking.
 */
const filesForm = (info: Form3800Info, formId: string) => info.mustFile?.[formId]?.value === true;

/*
 * Upper bound on the number of Part III credits on `line`, figured from `info`
 * alone. Includes resolver sources plus the lines `currentCreditsOf` can add
 * from Form 8911 (1s) and Form 8936 (1y, 1aa).
 */
function possibleCurrentCreditsOnLine(info: Form3800Info, line: string): number {
  let count = 0;
  for (const source of info.form3800Sources?.current ?? []) {
    if (source.credit.line === line) count += 1;
  }
  if (line === "1s" && filesForm(info, "form-8911")) {
    count += 1 + (info.refuelingSchedulesA?.length ?? 0);
  }
  if (
    line === "1y" &&
    (filesForm(info, "form-8936") ||
      (info.cleanVehicleAnswers?.k1Credits?.newVehicleCodeAY ?? 0) > 0)
  ) {
    count += 2 + (info.cleanVehicles?.length ?? 0);
  }
  if (
    line === "1aa" &&
    (filesForm(info, "form-8936") ||
      (info.cleanVehicleAnswers?.k1Credits?.commercialCodeAZ ?? 0) > 0)
  ) {
    count += 2 + (info.cleanVehicles?.length ?? 0);
  }
  return count;
}

const hasCurrentElection = (info: Form3800Info): boolean =>
  (info.form3800Sources?.current ?? []).some((source) => makesElection(source.credit));

const hasCurrentMatching = (info: Form3800Info, inLine: (line: string) => boolean): boolean =>
  PART_III_ROWS.some((row) => inLine(row.line) && possibleCurrentCreditsOnLine(info, row.line) > 0);

const hasCarryoverMatching = (info: Form3800Info, inLine: (line: string) => boolean): boolean =>
  (info.form3800Sources?.carryovers ?? []).some((carryover) => inLine(carryover.line));

function maxPartVRowCount(info: Form3800Info): number {
  const current = info.form3800Sources?.current ?? [];
  const hasExtraSource =
    filesForm(info, "form-8911") ||
    filesForm(info, "form-8936") ||
    (info.cleanVehicleAnswers?.k1Credits?.newVehicleCodeAY ?? 0) > 0 ||
    (info.cleanVehicleAnswers?.k1Credits?.commercialCodeAZ ?? 0) > 0;
  if (current.length < 2 && !hasExtraSource) return 0;
  let total = 0;
  for (const { line } of PART_III_ROWS) {
    const count = possibleCurrentCreditsOnLine(info, line);
    if (count > 1) total += count;
  }
  return total;
}

function partVIRowCount(info: Form3800Info): number {
  const carryovers = info.form3800Sources?.carryovers ?? [];
  if (carryovers.length < 2) return 0;
  return partVICarryovers({ carryovers }).length;
}

const skipWhen =
  (isEmpty: (info: Form3800Info) => boolean, rule: Rule): Rule =>
  (form, info) =>
    isEmpty(info) ? undefined : rule(form, info);

/* Part III: a row's column (a) to (j); (i) needs the allocation. */
function partIIIRule(line: string, column: string): Rule {
  const isEmpty = (info: Form3800Info) =>
    possibleCurrentCreditsOnLine(info, line) === 0 || (column === "i" && !hasCurrentElection(info));
  if (column === "i") {
    return skipWhen(
      isEmpty,
      withResult((result) =>
        partIIIUsed(
          result,
          result.current.filter((credit) => credit.line === line),
        ),
      ),
    );
  }
  return skipWhen(
    isEmpty,
    withRows((rows) => partIIIRowOf(rows, line)?.[column as keyof PartIIIColumns]),
  );
}

const TOTAL_LINES: Readonly<Record<string, (line: string) => boolean>> = {
  "2": (line) => line.startsWith("1"),
  "5": (line) => line.startsWith("4"),
  "6": () => true,
};

/* Part III lines 2, 5 and 6: each column added over the rows it totals. */
function partIIITotalRule(total: string, column: string): Rule {
  const inTotal = TOTAL_LINES[total];
  const isEmpty = (info: Form3800Info) =>
    !hasCurrentMatching(info, inTotal) || (column === "i" && !hasCurrentElection(info));
  const credits = (rows: Form3800Rows) => rows.current.filter((credit) => inTotal(credit.line));
  if (column === "i")
    return skipWhen(
      isEmpty,
      withResult((result) => partIIIUsed(result, credits(result))),
    );
  return skipWhen(
    isEmpty,
    withRows((rows) => {
      const lines = PART_III_ROWS.filter((row) => inTotal(row.line)).map((row) =>
        partIIIRowOf(rows, row.line),
      );
      return addCells(...lines.map((columns) => columns?.[column as keyof PartIIIColumns] as Cell));
    }),
  );
}

const carryoversOn = (rows: Form3800Rows, inLine: (line: string) => boolean): Carryover[] =>
  rows.carryovers.filter((carryover) => inLine(carryover.line));

/* Part IV columns (g) and (i) of a set of carryovers (part-iv-2::b04). */
function usedAndLeft(result: Form3800Result, carryovers: Carryover[], column: "g" | "i"): Cell {
  if (carryovers.length === 0) return undefined;
  const used = usedBy(result, carryovers);
  return column === "g" ? used : carryforwardOf(partIVColumns(carryovers), used);
}

function partIVRule(line: string, column: string): Rule {
  const isEmpty = (info: Form3800Info) => !hasCarryoverMatching(info, (each) => each === line);
  if (column === "g" || column === "i") {
    return skipWhen(
      isEmpty,
      withResult((result) =>
        usedAndLeft(
          result,
          carryoversOn(result, (each) => each === line),
          column,
        ),
      ),
    );
  }
  return skipWhen(
    isEmpty,
    withRows((rows) => {
      const columns = partIVRowOf(rows, line);
      if (column === "b") return columns?.b === undefined ? undefined : String(columns.b);
      return columns?.[column as "a" | "c" | "d" | "e" | "f" | "h"];
    }),
  );
}

const PART_IV_TOTALS: Readonly<Record<string, (line: string) => boolean>> = {
  "5": (line) => line.startsWith("4"),
  "6": (line) => line.startsWith("1") || line.startsWith("2"),
  "7": () => true,
};

/* Part IV lines 5, 6 and 7: each column added over its rows. */
function partIVTotalRule(total: string, column: string): Rule {
  const inTotal = PART_IV_TOTALS[total];
  const isEmpty = (info: Form3800Info) => !hasCarryoverMatching(info, inTotal);
  const rowLines = PART_IV_ROWS.filter((row) => inTotal(row.line)).map((row) => row.line);
  if (column === "g" || column === "i") {
    return skipWhen(
      isEmpty,
      withResult((result) =>
        addCells(
          ...rowLines.map((line) =>
            usedAndLeft(
              result,
              carryoversOn(result, (each) => each === line),
              column,
            ),
          ),
        ),
      ),
    );
  }
  return skipWhen(
    isEmpty,
    withRows((rows) =>
      addCells(
        ...rowLines.map((line) => partIVRowOf(rows, line)?.[column as "d" | "e" | "f" | "h"]),
      ),
    ),
  );
}

const copyIndexOf = (info: Form3800Info) => info.form3800CopyIndex ?? 0;

/* Part V row `slot` of this copy (breakdown.ts). */
function partVRule(slot: number, column: string): Rule {
  return (form, info) => {
    const index = copyIndexOf(info) * PART_V_ROWS_PER_COPY + slot;
    if (index >= maxPartVRowCount(info)) return undefined;
    const result = form3800Of(form, info);
    if (result === undefined) return undefined;
    const credit: CurrentCredit | undefined = partVCredits(result)[index];
    return (
      credit &&
      partVRow(credit, usedBy(result, [credit]), payrollElectionOf(form, info, credit))[
        column as keyof ReturnType<typeof partVRow>
      ]
    );
  };
}

const FORM_6765_LINE_36 = "form-6765.1.line.36_payroll_tax_credit_amount";

/*
 * Form 6765 line 36 for the taxpayer's own research credit (the Form 6765
 * source): the part elected as a payroll tax credit; blank with no election,
 * "waiting" while the line waits (3800-F12).
 */
function payrollElectionOf(
  form: Accessor,
  info: Form3800Info,
  credit: CurrentCredit,
): Cell | "waiting" {
  if (credit.key !== RESEARCH_CREDIT_KEY) return undefined;
  const payroll = payrollOf(info);
  if (payroll === undefined || isGap(payroll)) return payroll;
  const line36 = numberOrBlank(form[FORM_6765_LINE_36]);
  return line36 === undefined ? "waiting" : line36;
}

function partVIRule(slot: number, column: string): Rule {
  return (form, info) => {
    const index = copyIndexOf(info) * PART_VI_ROWS_PER_COPY + slot;
    if (index >= partVIRowCount(info)) return undefined;
    const result = form3800Of(form, info);
    if (result === undefined) return undefined;
    const carryover = partVICarryovers(result)[index];
    if (carryover === undefined) return undefined;
    const row = partVIRow(carryover, usedBy(result, [carryover]));
    const value = row[column as keyof typeof row];
    return column === "b" ? String(value) : value;
  };
}

const lineOfKey = (key: string) => key.slice(0, key.indexOf("_"));
const totalKey = (key: string) => key.includes("_add_lines_");

function ruleFor(field: NonNullable<ReturnType<typeof tableFieldOf>>): Rule | undefined {
  const { page, part, key, column } = field;
  const line = lineOfKey(key);
  if (part === "part3") {
    if (totalKey(key)) return partIIITotalRule(line, column);
    return PART_III_ROWS.some((row) => row.page === page && row.key === key)
      ? partIIIRule(line, column)
      : undefined;
  }
  if (part === "part4") {
    if (totalKey(key)) return partIVTotalRule(line, column);
    return PART_IV_ROWS.some((row) => row.page === page && row.key === key)
      ? partIVRule(line, column)
      : undefined;
  }
  const slot = Number(line) - 1;
  if (part === "part5") return partVRule(slot, column);
  return part === "part6" ? partVIRule(slot, column) : undefined;
}

/* Every table field of the catalog and its rule; a field no row knows throws, so a catalog change is caught at load. */
export function tableBindings(): Record<string, Rule> {
  const bindings: Record<string, Rule> = {};
  for (const { fieldId } of catalogJson.fields) {
    const field = tableFieldOf(fieldId);
    if (field === undefined) continue;
    const rule = ruleFor(field);
    if (rule === undefined) throw new Error(`Form 3800: no row for ${fieldId}`);
    bindings[fieldId.slice(FORM_PREFIX.length)] = rule;
  }
  return bindings;
}
