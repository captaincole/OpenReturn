/*
 * Lines 1a through 3 and 8a through 10: the Form 8949 totals of each box. Each
 * line reads the totals across every copy of Form 8949, not one copy's, and
 * covers a 1099-B box and its 1099-DA twin. (h) = rounded (d) − rounded (e) + (g).
 */

import type { BindingFn, FormatterFn } from "../../defineForm.js";
import type { Form8949Box } from "../../facts/index.js";
import { formatDollars, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";
import type { ScheduleD } from "./types.js";

type Fn = BindingFn<ScheduleD, ScheduleDFilingInfo, keyof ScheduleD>;
type Bindings = Partial<{ [K in keyof ScheduleD]: BindingFn<ScheduleD, ScheduleDFilingInfo, K> }>;

const BOX_LINES: Array<[string, Form8949Box[]]> = [
  ["1b", ["partI.boxA", "partI.boxG"]],
  ["2", ["partI.boxB", "partI.boxH"]],
  ["3", ["partI.boxC", "partI.boxI"]],
  ["8b", ["partII.boxD", "partII.boxJ"]],
  ["9", ["partII.boxE", "partII.boxK"]],
  ["10", ["partII.boxF", "partII.boxL"]],
];

/*
 * MANUAL EDIT: a gain deferred into a qualified opportunity fund (code Z) or a
 * deferred gain now included (code Y) is a Form 8949 row in box C or I (line 3)
 * or box F or L (line 10), with its amount in column (g)
 * (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b02;
 * how-to-report-gain-previously-deferred-in-a::b01). Form 8997 gives the
 * amounts (resolveInfo.ts); Form 8949 does not print the rows yet, and names
 * them on its column (g). A QOF fact the engine cannot read holds the line.
 */
const QOF_TERM: Record<string, "shortTerm" | "longTerm"> = { "3": "shortTerm", "10": "longTerm" };

function qofGapOf(line: string, info: ScheduleDFilingInfo): string | undefined {
  const term = QOF_TERM[line];
  return term === undefined ? undefined : info.qofScheduleDGaps?.[term];
}

function qofAmountOf(line: string, info: ScheduleDFilingInfo): number | undefined {
  const term = QOF_TERM[line];
  return term === undefined ? undefined : info.qofColumnG?.[term];
}

/*
 * Column (g): "Adjustments to gain or loss from Form(s) 8949, Part I, line 2,
 * column (g)" (irs-1040sd-face-2025::sec::face-part-i; "The total of the
 * amounts in column (h) of line 2 of all your Forms 8949 should equal the
 * amount you get by combining columns (d), (e), and (g)",
 * irs-8949-inst-2025::sec::line-2::b01): each row's adjustment (sales.ts),
 * plus the QOF rows of lines 3 and 10. With sales in the box and no
 * adjustment the column is 0, so (h) = (d) − (e) + 0, and it prints blank:
 * "For most transactions, you don't need to complete columns (f) and (g) and
 * can leave them blank" (irs-8949-inst-2025::sec::part-ii::b30). A line with
 * no sale and no QOF row is blank; lines 3 and 10 are blank with no adjusted
 * row and no QOF row (the rule of Form 8949's column (g) total).
 */
function boxBindings(line: string, boxes: Form8949Box[]): Record<string, Fn> {
  const totalsOf = (info: ScheduleDFilingInfo) =>
    boxes.map((box) => info.form8949BoxTotals?.[box]).filter((total) => total !== undefined);
  const gapOf = (info: ScheduleDFilingInfo) =>
    totalsOf(info).find((total) => total.gap !== undefined)?.gap;
  const waits = (info: ScheduleDFilingInfo) => totalsOf(info).some((total) => total.waits === true);
  const column =
    (col: "proceeds" | "cost"): Fn =>
    (_, info) => {
      const totals = totalsOf(info);
      // A Form 8949 sale that cannot be converted makes the line a gap; one that waits, blank.
      const gap = gapOf(info);
      if (gap !== undefined) return unsupported(gap);
      if (waits(info)) return undefined;
      return totals.length > 0
        ? roundDollars(sum(...totals.map((total) => total[col])))
        : undefined;
    };
  const adjustments: Fn = (_, info) => {
    const gap = gapOf(info) ?? qofGapOf(line, info);
    if (gap !== undefined) return unsupported(gap);
    if (waits(info)) return undefined;
    const rows = boxes.map((box) => info.form8949Adjustments?.[box]);
    if (QOF_TERM[line] === undefined) {
      return totalsOf(info).length > 0 ? roundDollars(sum(...rows)) : undefined;
    }
    // Lines 3 and 10: only an adjusted row or a QOF row prints an amount.
    const adjusted = rows.some((amount) => amount !== undefined);
    return sumOrBlank(adjusted ? roundDollars(sum(...rows)) : undefined, qofAmountOf(line, info));
  };
  return {
    [`0.line.${line}_proceeds`]: column("proceeds"),
    [`0.line.${line}_cost`]: column("cost"),
    [`0.line.${line}_adjustments`]: adjustments,
    [`0.line.${line}_gain_loss`]: (form, info) => {
      const gap = gapOf(info) ?? qofGapOf(line, info);
      if (gap !== undefined) return unsupported(gap);
      const proceeds = form[`0.line.${line}_proceeds` as keyof ScheduleD];
      const adjustment = form[`0.line.${line}_adjustments` as keyof ScheduleD];
      // MANUAL EDIT: a QOF row with no trade in the box has column (g) only.
      if (typeof proceeds !== "number")
        return typeof adjustment === "number" ? adjustment : undefined;
      const cost = form[`0.line.${line}_cost` as keyof ScheduleD];
      return sum(proceeds, typeof cost === "number" ? -cost : 0, adjustment);
    },
  };
}

/*
 * DECISION (2026-11-29, by the author, schedule-d-1): lines 1a and 8a stay
 * blank, and every sale goes on Form 8949. Text A: "You can report on line 1a
 * ... or line 8a ... the aggregate totals from any transactions (except sales
 * of collectibles) for which: You received a Form 1099-B or Form 1099-DA ...
 * that shows basis was reported to the IRS and doesn't show any adjustments"
 * (irs-1040sd-inst-2025::sec::lines-1a-and-8a::b01). Text B, the form's line 1a:
 * "However, if you choose to report all these transactions on Form 8949, leave
 * this line blank and go to line 1b" (irs-1040sd-face-2025::sec::face-part-i).
 * The engine follows Text B for every return: one rule, the same totals on
 * line 7 and line 15, and Form 8949 lists each sale with its box.
 */
const blankByChoice: Fn = () => undefined;

/*
 * Column (g) of lines 1b, 2, 8b and 9 prints blank at 0 (boxBindings); lines 3
 * and 10 are blank with no adjusted row and no QOF row.
 */
export function adjustmentFormatters(): Partial<Record<keyof ScheduleD, FormatterFn<unknown>>> {
  const blankAtZero: FormatterFn<unknown> = (value) =>
    value === 0 ? "" : formatDollars(value as number);
  return Object.fromEntries(
    ["1b", "2", "8b", "9"].map((line) => [`0.line.${line}_adjustments`, blankAtZero]),
  ) as Partial<Record<keyof ScheduleD, FormatterFn<unknown>>>;
}

export function boxLineBindings(): Bindings {
  const out: Record<string, Fn> = {};
  for (const [line, boxes] of BOX_LINES) Object.assign(out, boxBindings(line, boxes));
  for (const line of ["1a", "8a"]) {
    out[`0.line.${line}_proceeds`] = blankByChoice;
    out[`0.line.${line}_cost`] = blankByChoice;
    out[`0.line.${line}_gain_loss`] = blankByChoice;
  }
  return out as Bindings;
}
