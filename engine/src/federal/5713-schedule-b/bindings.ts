/*
 * Schedule B (Form 5713), Specifically Attributable Taxes and Income, for an
 * individual: one schedule for each boycott, one row for each boycott
 * operation, and line o, the totals that Schedule C (Form 5713) takes
 * (totals.ts). The schedules come from the resolver (resolveInfo.ts).
 * MANUAL EDIT: hand-written.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { Form5713FilingInfo } from "../5713/filingInfo.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form5713ScheduleBFilingInfo } from "./filingInfo.js";
import {
  ISRAEL,
  ROW_LETTERS,
  copyTotals,
  overflows,
  type ScheduleBColumnTotals,
  type ScheduleBCopy,
  type ScheduleBRow,
} from "./lines.js";
import { TABLE_OVERFLOWS } from "./totals.js";
import type { Form5713ScheduleB } from "./types.js";

/* Form 5713's gap (no report, a spouse on a return that is not joint) is this schedule's gap too. */
type Info = Form5713ScheduleBFilingInfo & Form5713FilingInfo;
type Rule = (form: unknown, info: Info) => unknown;
type Bindings = Partial<{ [K in keyof Form5713ScheduleB]: BindingFn<Form5713ScheduleB, Info, K> }>;

/* The schedule being rendered: the gap, blank while an answer waits, or the copy (none when every operation is rebutted). */
function onSchedule(pick: (copy: ScheduleBCopy | undefined, info: Info) => unknown): Rule {
  return (_, info) => {
    if (info.form5713Gap !== undefined) return unsupported(info.form5713Gap);
    if (info.form5713ScheduleBGap !== undefined) return unsupported(info.form5713ScheduleBGap);
    const schedules = info.form5713ScheduleB;
    if (schedules === undefined) return undefined;
    return pick(schedules.copies[info.form5713ScheduleBCopyIndex ?? 0], info);
  };
}

/*
 * The header. The name line and the number are the return's, as on Form 5713
 * (federal/5713/bindings.ts): both spouses' names on a joint return and the
 * taxpayer's SSN. "Name of country being boycotted (check one)": the copy's
 * boycott (irs-5713-schb-form-2025::sec::face-page-1::b01).
 */
const headerBindings: Record<string, Rule> = {
  "0.header.name": onSchedule((_, info) => namesOnReturn(info)),
  "0.header.identifying_number": onSchedule((_, info) =>
    info.taxpayerSSN === undefined ? undefined : SSN.format(info.taxpayerSSN),
  ),
  "0.header.boycott_country_israel": onSchedule((copy) =>
    copy?.boycottedCountry === ISRAEL ? true : undefined,
  ),
  "0.header.boycott_country_other": onSchedule((copy) =>
    copy !== undefined && copy.boycottedCountry !== ISRAEL ? true : undefined,
  ),
  "0.header.boycott_country_other_name": onSchedule((copy) =>
    copy !== undefined && copy.boycottedCountry !== ISRAEL ? copy.boycottedCountry : undefined,
  ),
};

/*
 * Columns (1) to (7) of one row (irs-5713-schb-form-2025::sec::columns-1-through-7::b01 to b03).
 * Columns (1) to (3) are the report's country and activity for the operation;
 * columns (4) to (6) print rounded to the dollar. Column (7) is an FSC's own
 * income, blank for an individual (lines.ts copyTotals).
 */
const ROW_COLUMNS: ReadonlyArray<[number, (row: ScheduleBRow) => unknown]> = [
  [1, (row) => row.country],
  [2, (row) => row.activityCode],
  [3, (row) => row.activityDescription],
  [4, (row) => roundDollars(row.foreignTaxes)],
  [5, (row) => roundDollars(row.subpartFIncome)],
  [6, (row) => roundDollars(row.icDiscIncome)],
  [7, () => undefined],
];

function rowBindings(): Record<string, Rule> {
  const out: Record<string, Rule> = {};
  ROW_LETTERS.forEach((letter, index) => {
    for (const [column, pick] of ROW_COLUMNS) {
      out[`0.line.${letter}_col_${column}`] = onSchedule((copy) => {
        const row = copy?.rows[index];
        return row === undefined ? undefined : pick(row);
      });
    }
  });
  return out;
}

/* Line o, "Total": each column of the copy's rows; a gap when the rows do not fit. */
function totalOf(pick: (totals: ScheduleBColumnTotals) => number | undefined): Rule {
  return onSchedule((copy) => {
    if (copy === undefined) return undefined;
    if (overflows(copy)) return unsupported(TABLE_OVERFLOWS(copy.boycottedCountry));
    return pick(copyTotals(copy));
  });
}

const totalBindings: Record<string, Rule> = {
  "0.line.o_col_4": totalOf((totals) => totals.foreignTaxes),
  "0.line.o_col_5": totalOf((totals) => totals.subpartFIncome),
  "0.line.o_col_6": totalOf((totals) => totals.icDiscIncome),
  "0.line.o_col_7": totalOf((totals) => totals.fscIncome),
};

export function register(): void {
  defineForm<Form5713ScheduleB, Info>("form-5713-schedule-b", {
    bindings: { ...headerBindings, ...rowBindings(), ...totalBindings } as Bindings,
  });
}
