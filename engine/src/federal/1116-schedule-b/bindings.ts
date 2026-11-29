/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormAccessor } from "../../defineForm.js";
import { type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { isGap } from "../1116/lines.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form1116ScheduleBFilingInfo } from "./filingInfo.js";
import {
  OTHER_ADJUSTMENT_ROWS,
  pageOneSubtotal,
  rowTotal,
  type CurrentYearLines,
  type Row,
} from "./lines.js";
import { scheduleBCopy, type ScheduleBCopy } from "./schedule.js";
import type { Form1116ScheduleB } from "./types.js";

/* A binding of any field; each helper checks its own value type. */
type Fn = (form: FormAccessor<Form1116ScheduleB>, info: Form1116ScheduleBFilingInfo) => never;
type Printed = string | number | boolean | Unsupported | undefined;
type Picked = Row | Unsupported | undefined;

const CALENDAR_YEAR_LAST_TWO_DIGITS = "25";

/* The year columns in CARRYOVER_YEARS order: (i)–(vi) on page 1, (ix)–(xii) on page 2. */
const YEAR_COLUMNS = ["i", "ii", "iii", "iv", "v", "vi", "ix", "x", "xi", "xii"] as const;
const PAGE_ONE_COLUMNS = ["i", "ii", "iii", "iv", "v", "vi", "vii"];
/* Every column of a line that carries a year, both subtotals and the total; not (xiii). */
const PRIOR_YEAR_COLUMNS = [...PAGE_ONE_COLUMNS, "viii", "ix", "x", "xi", "xii", "xiv"];

/* A row's amount in one column: a year, a subtotal (vii, viii), the current year (xiii) or the total (xiv). */
function cellOf(row: Row, column: string): number | undefined {
  const year = YEAR_COLUMNS.findIndex((each) => each === column);
  if (year >= 0) return row.years[year];
  if (column === "vii" || column === "viii") return pageOneSubtotal(row);
  if (column === "xiii") return row.current;
  return rowTotal(row);
}

const fieldId = (line: string, column: string) =>
  `${PAGE_ONE_COLUMNS.includes(column) ? 0 : 1}.line.${line}_col_${column}`;

/* A field of the rendered copy: blank while it waits, the gap with one. */
function onCopy(pick: (copy: ScheduleBCopy) => Printed): Fn {
  return (form, info) => {
    const copy = scheduleBCopy(form, info);
    if (copy === undefined || isGap(copy)) return copy as never;
    return pick(copy) as never;
  };
}

/* Lines 4 to 8: blank while Form 1116 or the carryback waits; Form 1116's gap. */
const current =
  (pick: (lines: CurrentYearLines) => Row) =>
  (copy: ScheduleBCopy): Picked =>
    copy.current === undefined || isGap(copy.current) ? copy.current : pick(copy.current);

const ROWS: ReadonlyArray<[string, (copy: ScheduleBCopy) => Picked, readonly string[]]> = [
  ["1_prior_year_carryover", (copy) => copy.prior.line1, PRIOR_YEAR_COLUMNS],
  ["2a_carryback_adjustment", (copy) => copy.prior.line2a, ["xii", "xiv"]],
  ["2b_section_905c_redeterminations", (copy) => copy.prior.line2b, PRIOR_YEAR_COLUMNS],
  ["3_adjusted_prior_year_carryover", (copy) => copy.prior.line3, PRIOR_YEAR_COLUMNS],
  ["4_carryover_used_current_year", current((lines) => lines.line4), PRIOR_YEAR_COLUMNS],
  ["5_carryover_expired_unused", current((lines) => lines.line5), ["i", "vii", "viii", "xiv"]],
  ["6_carryover_generated_current_year", current((lines) => lines.line6), ["xiii", "xiv"]],
  ["7_carryback_to_prior_year", current((lines) => lines.line7), ["xiii", "xiv"]],
  [
    "8_carryover_to_following_year",
    current((lines) => lines.line8),
    ["ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv"],
  ],
];

const OTHER_ROW_LETTERS = ["c", "d", "e", "f", "g"] as const;

function rowBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  const bind = (
    line: string,
    pick: (copy: ScheduleBCopy) => Picked,
    columns: readonly string[],
  ) => {
    for (const column of columns) {
      out[fieldId(line, column)] = onCopy((copy) => {
        const row = pick(copy);
        return row === undefined || isGap(row) ? row : cellOf(row, column);
      });
    }
  };
  for (const [line, pick, columns] of ROWS) bind(line, pick, columns);
  // MANUAL EDIT: lines 2c–2g, one stated adjustment each, in order; the description prints on both pages.
  OTHER_ROW_LETTERS.slice(0, OTHER_ADJUSTMENT_ROWS).forEach((letter, index) => {
    const line = `2${letter}_other_adjustment`;
    bind(line, (copy) => copy.prior.otherAdjustments[index]?.row, PRIOR_YEAR_COLUMNS);
    const description = onCopy((copy) => copy.prior.otherAdjustments[index]?.description);
    out[`0.line.${line}_description`] = description;
    out[`1.line.${line}_description`] = description;
  });
  return out;
}

/* A category box: checked on its own category's copy (specific-instructions::b01: one box each). */
const box = (category: string): Fn =>
  onCopy((copy) => (copy.info.category === category ? true : undefined));

export function register(): void {
  defineForm<Form1116ScheduleB, Form1116ScheduleBFilingInfo>("form-1116-schedule-b", {
    bindings: {
      // MANUAL EDIT: a calendar-year return; the fiscal-year fields stay blank.
      "0.header.calendar_year": () => CALENDAR_YEAR_LAST_TWO_DIGITS,
      "0.header.tax_year_beginning": () => undefined,
      "0.header.tax_year_beginning_year": () => undefined,
      "0.header.tax_year_ending": () => undefined,
      "0.header.tax_year_ending_year": () => undefined,
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      // MANUAL EDIT: the engine figures Forms 1116 for the passive and general categories only (federal/1116/resolveInfo.ts).
      "0.header.box_b_foreign_branch": box("foreign_branch"),
      "0.header.box_c_passive_category": box("passive"),
      "0.header.box_d_general_category": box("general"),
      "0.header.box_e_section_901j": box("section_901j"),
      "0.header.box_f_resourced_by_treaty": box("treaty_resourced"),
      "0.header.box_g_lump_sum_distributions": box("lump_sum"),
      // MANUAL EDIT: lines h and i only with box e or f, which no copy checks.
      "0.header.h_sanctioned_country_code": () => undefined,
      "0.header.i_treaty_country_code": () => undefined,
      ...(rowBindings() as Record<string, never>),
    },

    // The SSN widget keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
