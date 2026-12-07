/*
 * One Schedule B (Form 1116) copy: lines 1 to 3 from the resolver (the stated
 * answer), lines 4 to 8 from the Form 1116 of the same category. A copy is
 * the lines, blank (undefined: an answer is missing, or Form 1116 waits), or
 * a gap (unsupported), and a gap carries to every line that reads it.
 */

import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form1116Set, type CopyLines } from "../1116/copies.js";
import { figured, isGap, type Value } from "../1116/lines.js";
import type { Accessor } from "../1116/returnAmounts.js";
import type { Form1116ScheduleBFilingInfo, ScheduleBCategoryInfo } from "./filingInfo.js";
import {
  carrybackWithNoRoom,
  currentYearLines,
  type CurrentYearLines,
  type PriorYearLines,
} from "./lines.js";

export interface ScheduleBCopy {
  info: ScheduleBCategoryInfo;
  prior: PriorYearLines;
  current: CurrentYearLines | Unsupported | undefined;
}

const NO_FORM_1116 =
  "Schedule B files by decision, but no Form 1116 files: each Schedule B attaches to the Form 1116 of its category (irs-1116-schb-inst-2025::sec::specific-instructions::b01).";

/*
 * The current year's excess: Form 1116 line 23 less current-year creditable
 * foreign taxes (lines 9, 12, and 13 combined; irs-1116-schb-inst-2025::sec::who-must-file::b01).
 * Line 9 is line 8 (copies.ts), and Form 1116 stores line 12 as a non-negative
 * reduction subtracted on line 14 (1116/lines.ts: eleven - twelve + thirteen).
 * Above 0 it is an excess limitation, below 0 excess foreign taxes.
 */
export function currentYearExcess(copy: CopyLines): Value {
  return figured(
    [copy.line23, copy.line8, copy.line12, copy.line13],
    ([line23, line9, line12, line13]) => roundDollars(line23 - (line9 - line12 + line13)),
  );
}

function currentOf(
  form: Accessor,
  info: Form1116ScheduleBFilingInfo,
  copy: ScheduleBCategoryInfo,
  prior: PriorYearLines,
): CurrentYearLines | Unsupported | undefined {
  if (info.foreignTax?.boycottGap !== undefined) return unsupported(info.foreignTax.boycottGap);
  const set = form1116Set(form, info);
  if (set === undefined || isGap(set)) return set;
  const form1116 = set.copies.find((each) => each.category === copy.category);
  if (form1116 === undefined) return undefined;
  const excess = currentYearExcess(form1116);
  if (typeof excess !== "number") return excess;
  if (copy.carryback === undefined) return undefined;
  return (
    carrybackWithNoRoom(prior, copy.carryback) ??
    currentYearLines(prior.line3, excess, copy.carryback)
  );
}

/* Copy `index` (the rendered copy by default), or why it cannot be figured. */
export function scheduleBCopy(
  form: Accessor,
  info: Form1116ScheduleBFilingInfo,
  index = info.form1116ScheduleBCopyIndex ?? 0,
): ScheduleBCopy | Unsupported | undefined {
  const copy = info.form1116ScheduleB?.copies[index];
  if (copy === undefined) {
    const files = info.mustFile?.["form-1116-schedule-b"]?.value === true;
    return files ? unsupported(NO_FORM_1116) : undefined;
  }
  if (copy.priorYearGap !== undefined) return unsupported(copy.priorYearGap);
  if (copy.priorYear === undefined) return undefined;
  return {
    info: copy,
    prior: copy.priorYear,
    current: currentOf(form, info, copy, copy.priorYear),
  };
}
