/*
 * MANUAL EDIT: written by hand. Every field of Form 1118 reads one cell of the
 * copy being printed (figures.ts): the header and Schedules A to G from the
 * copy of its category, Part III and Schedule H from the summary copy only.
 * A field with no cell is blank: nothing applies (ALWAYS_BLANK lists the
 * fields the instructions keep empty on every return).
 */

import { defineForm } from "../../defineForm.js";
import { formatDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import catalogJson from "./catalog.json";
import type { Form1118FilingInfo } from "./filingInfo.js";
import type { Cell } from "./lines.js";
import type { Form1118 } from "./types.js";

const FORM_PREFIX = "form-1118.";
/* Part III and Schedule H: "Complete Schedule B, Part III; Schedule H; ... only once" (irs-1118-inst-2025::sec::how-to-complete-form-1118::b01). */
const SUMMARY_PREFIXES = ["2.sched_b_part3.", "7.", "8.", "9.", "10.", "11."];
const HEADER_PREFIX = "0.header.";
const LINE_3 = "1.sched_b_part2.3_reductions_of_taxes";

/*
 * Blank on every return. Columns 14 and 15 of lines A to C: "only enter an
 * amount in the totals line of column 14" and "only enter an amount on the
 * totals line of column 15" (irs-1118-inst-2025::sec::code-aggregate-foreign-source-income::b14,
 * ::b16). The totals box of Schedule B column 2(b)(2): the column holds a
 * PTEP group code, and codes do not add.
 */
export const ALWAYS_BLANK = new Set([
  "0.sched_a.a_col_14",
  "0.sched_a.b_col_14",
  "0.sched_a.c_col_14",
  "0.sched_a.a_col_15",
  "0.sched_a.b_col_15",
  "0.sched_a.c_col_15",
  "1.sched_b_part1.total_col_2b2",
]);

type Rule = (form: unknown, info: Form1118FilingInfo) => Cell | boolean;

/* One field: the cell of the copy being printed, its gap, or blank. */
function fieldRule(key: string): Rule {
  const summary = SUMMARY_PREFIXES.some((prefix) => key.startsWith(prefix));
  return (_, info) => {
    const figures = info.form1118;
    const index = info.form1118CopyIndex ?? 0;
    const copy = figures?.copies[index];
    if (figures === undefined || copy === undefined || ALWAYS_BLANK.has(key)) return undefined;
    if (summary) {
      if (index !== 0) return undefined;
      return figures.summaryGap === undefined
        ? figures.summaryCells[key]
        : unsupported(figures.summaryGap);
    }
    if (copy.gap !== undefined && !key.startsWith(HEADER_PREFIX)) return unsupported(copy.gap);
    return copy.cells[key];
  };
}

export function form1118Bindings(): Record<string, Rule> {
  const bindings: Record<string, Rule> = {};
  for (const { fieldId } of catalogJson.fields) {
    const key = fieldId.slice(FORM_PREFIX.length);
    bindings[key] = fieldRule(key);
  }
  return bindings;
}

/* Line 3's box ends in the form's printed ")": a trailing space keeps the last digit clear of it. */
const beforeClosingParenthesis = (value: unknown): string => `${formatDollars(value as number)} `;

export function register(): void {
  defineForm<Form1118, Form1118FilingInfo>("form-1118", {
    // The fields are built in a loop over the catalog, so the record's keys are strings.
    bindings: form1118Bindings() as never,
    formatters: { [LINE_3]: beforeClosingParenthesis },
  });
}
