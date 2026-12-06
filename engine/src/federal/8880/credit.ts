/*
 * Lines 7 through 12 and the Credit Limit Worksheet, from the columns and the
 * return. Every function reads cross-form fields by their full id, so Schedule 3
 * can call the gap test with its own accessor.
 */

import { valueOrGap } from "../../defineForm.js";
import { numberOrBlank, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { foreignTaxCredit, foreignTaxCreditGap } from "../1116/credit.js";
import { dependentCareCreditGap } from "../2441/creditGap.js";
import {
  claimsCredit as claimsDependentCareCredit,
  hasBenefits as hasDependentCareBenefits,
} from "../2441/lines.js";
import { withForm4563Line15 } from "../4563/results.js";
import { worksheetOf as form8863WorksheetOf, nonrefundableCreditGap } from "../8863/credit.js";
import { line6lGap, reportingYearTax } from "../8978/receivers.js";
import { partIBox } from "../schedule-r/boxes.js";
import type { Form8880FilingInfo } from "./filingInfo.js";
import {
  columnLines,
  creditLimit,
  line10,
  line7,
  line9Digit,
  type ColumnLines,
  type CreditLimitLines,
} from "./lines.js";

/* Any form's accessor: these functions read fields by their full id only. */
export type Accessor = { readonly [fieldId: string]: unknown };
type Value = number | Unsupported | undefined;

export const LINE_7_ID = "form-8880.0.line.7_total_line_6";
export const LINE_10_ID = "form-8880.0.line.10_line_7_times_line_9";
export const LINE_12_ID = "form-8880.0.line.12_retirement_savings_credit";

const FOREIGN_INCOME_GAP =
  "Line 8 must add back a foreign earned income or housing exclusion (Form 2555), and this line does not add it back yet (Pub. 590-A, irs-pub-590a-2025::sec::retirement-savings::b03).";

const files = (info: Form8880FilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * Form 2441 gap on Schedule 3 line 2: only when Form 2441 is not waiting on
 * its own missingInputs (a waiting Form 2441 waits in form2441Waits instead).
 */
function form2441Gap(form: Accessor, info: Form8880FilingInfo): string | undefined {
  if (!files(info, "form-2441")) return undefined;
  if ((info.missingInputs?.["form-2441"] ?? []).length > 0) return undefined;
  return dependentCareCreditGap(form, info);
}

/* Schedule R gap on Schedule 3 line 6d, if its line 22 reports one. */
function scheduleRGap(form: Accessor, info: Form8880FilingInfo): string | undefined {
  if (!files(info, "schedule-r")) return undefined;
  const credit = valueOrGap(form, "schedule-r.1.line.22_credit");
  return isGap(credit) ? `Schedule 3 line 6d (Schedule R): ${credit.reason}` : undefined;
}

/*
 * Schedule 3 lines 1 (Form 1116 or election), 2 (Form 2441), 3 (Form 8863),
 * 6d (Schedule R) and 6l (Form 8978) are all computed; a gap in any of them
 * makes the Credit Limit Worksheet a gap with its reason.
 */
function creditsGap(form: Accessor, info: Form8880FilingInfo): string | undefined {
  const educationGap = nonrefundableCreditGap(form, info);
  const gap =
    foreignTaxCreditGap(form, info) ??
    form2441Gap(form, info) ??
    (educationGap === undefined
      ? undefined
      : `Schedule 3 line 3 (Form 8863): ${educationGap.reason}`) ??
    scheduleRGap(form, info) ??
    line6lGap(info);
  return gap === undefined ? undefined : `Credit Limit Worksheet line 2 adds ${gap}`;
}

/* True when Form 2441 files and waits on missing answers or upstream lines (not a stop at 0). */
function form2441Waits(form: Accessor, info: Form8880FilingInfo, line18: number): boolean {
  if (!files(info, "form-2441")) return false;
  if (numberOrBlank(form["form-2441.0.line.11_dependent_care_credit"]) !== undefined) {
    return files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.2"]) === undefined;
  }
  const priorYear = (info.dependentCarePriorYearExpensesPaid ?? 0) > 0;
  const claims = claimsDependentCareCredit(info);
  if (claims === false && !priorYear) return false;
  if (claims === undefined) return true;
  if (hasDependentCareBenefits(info)) {
    const line29 = numberOrBlank(form["form-2441.1.line.29_line_27_minus_28"]);
    if (line29 !== undefined && line29 <= 0 && !priorYear) return false;
  }
  if (line18 - sum(form["schedule-3.0.line.1"], form["schedule-3.0.line.6l"]) <= 0) return false;
  return true;
}

/* True when Schedule R files and waits on missing answers or upstream lines (not a stop at 0). */
function scheduleRWaits(form: Accessor, info: Form8880FilingInfo, line18: number): boolean {
  if (!files(info, "schedule-r")) return false;
  if (numberOrBlank(form["schedule-r.1.line.22_credit"]) !== undefined) {
    return files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.6d"]) === undefined;
  }
  if (partIBox(info) === null) return false;
  const line19 = numberOrBlank(form["schedule-r.1.line.19_amount_after_reductions"]);
  if (line19 !== undefined && line19 <= 0) return false;
  const line20 = numberOrBlank(form["schedule-r.1.line.20_tentative_credit"]);
  if (
    line20 !== undefined &&
    line18 -
      sum(form["schedule-3.0.line.1"], form["schedule-3.0.line.2"], form["schedule-3.0.line.6l"]) <=
      0
  ) {
    return false;
  }
  return true;
}

/*
 * True while any filed upstream credit that Credit Limit Worksheet line 2 sums
 * (Schedule 3 lines 1, 2, 3, 6d, 6l) waits on missing inputs or evaluation, so
 * sum() never reads a waiting credit as $0.
 */
function creditsWait(form: Accessor, info: Form8880FilingInfo, line18: number): boolean {
  const line1Applies =
    info.foreignTax?.taxesWaiting === true ||
    info.foreignTax?.election === true ||
    files(info, "form-1116");
  if (
    line1Applies &&
    (typeof foreignTaxCredit(form, info) !== "number" ||
      (files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.1"]) === undefined))
  ) {
    return true;
  }
  const partner = reportingYearTax(info);
  if (
    partner.kind === "waits" ||
    (partner.kind === "amount" &&
      partner.value < 0 &&
      files(info, "schedule-3") &&
      numberOrBlank(form["schedule-3.0.line.6l"]) === undefined)
  ) {
    return true;
  }
  if (form2441Waits(form, info, line18)) return true;
  if (
    files(info, "form-8863") &&
    (form8863WorksheetOf(form, info) === undefined ||
      (files(info, "schedule-3") && numberOrBlank(form["schedule-3.0.line.3"]) === undefined))
  ) {
    return true;
  }
  return scheduleRWaits(form, info, line18);
}

export function columnOf(
  info: Form8880FilingInfo,
  column: "you" | "spouse",
): ColumnLines | undefined {
  const found = info.form8880Columns?.[column];
  return found?.kind === "counts" ? columnLines(found.inputs) : undefined;
}

/* Line 7; undefined while a column waits. Both columns blank (the explicit decision) gives 0. */
export function line7Of(info: Form8880FilingInfo): number | undefined {
  const columns = info.form8880Columns;
  if (columns === undefined) return undefined;
  if (columns.you.kind === "waits" || columns.spouse.kind === "waits") return undefined;
  return line7(columnOf(info, "you")?.line6, columnOf(info, "spouse")?.line6);
}

/*
 * Line 8: Form 1040 line 11a, plus "any exclusion or deduction claimed for the
 * year for ... Income from American Samoa, and Income from Puerto Rico"
 * (irs-pub-590a-2025::sec::retirement-savings::b03; 26 U.S.C. 25B(e), sections
 * 931 and 933): Form 4563 line 15 (every copy) and puerto_rico.residence
 * excluded income. Form 2555 (section 911) is a gap. Waits while an add-back
 * is missing; blank when line 7 is zero ("stop; you can't take this credit").
 */
export function line8Of(form: Accessor, info: Form8880FilingInfo): Value {
  const total = line7Of(info);
  if (total === undefined || total === 0) return undefined;
  if (files(info, "form-2555")) return unsupported(FOREIGN_INCOME_GAP);
  const puertoRico = info.form8880PuertoRicoExcluded;
  if (puertoRico === "waits") return undefined;
  const withAmericanSamoa = withForm4563Line15(numberOrBlank(form["form-1040.line.11a"]), info);
  if (withAmericanSamoa === undefined || puertoRico === undefined) return withAmericanSamoa;
  return sum(withAmericanSamoa, puertoRico);
}

/* Line 9: the digit after "0." from the table; blank while the filing status waits. */
export function line9Of(form: Accessor, info: Form8880FilingInfo): Value {
  const line8 = line8Of(form, info);
  if (typeof line8 !== "number") return line8;
  if (info.filingStatus === undefined) return undefined;
  return line9Digit(line8, info.filingStatus);
}

/* Line 10: blank when line 9 is zero ("stop; you can't take this credit"). */
export function line10Of(form: Accessor, info: Form8880FilingInfo): Value {
  const digit = line9Of(form, info);
  if (typeof digit !== "number") return digit;
  if (digit === 0) return undefined;
  return line10(line7Of(info) ?? 0, digit);
}

/* The Credit Limit Worksheet, once line 10 and all upstream credits are figured. */
export function worksheetOf(
  form: Accessor,
  info: Form8880FilingInfo,
): CreditLimitLines | Unsupported | undefined {
  const tentative = line10Of(form, info);
  if (typeof tentative !== "number") return tentative;
  const gap = creditsGap(form, info);
  if (gap !== undefined) return unsupported(gap);
  const line18 = numberOrBlank(form["form-1040.line.18"]);
  if (line18 === undefined) return undefined;
  if (creditsWait(form, info, line18)) return undefined;
  return creditLimit(line18, [
    form["schedule-3.0.line.1"],
    form["schedule-3.0.line.2"],
    form["schedule-3.0.line.3"],
    form["schedule-3.0.line.6d"],
    form["schedule-3.0.line.6l"],
  ] as Array<number | undefined>);
}

/*
 * Schedule 3 line 4 when Form 8880 line 12 is not a number: the gap that kept it
 * blank, so a gap is never read as "no credit". Line 7 above 0 with a Form 2555
 * is the line 8 gap; line 10 above 0 is a worksheet gap.
 */
export function creditGap(form: Accessor, info: Form8880FilingInfo): Unsupported | undefined {
  if (!files(info, "form-8880")) return undefined;
  const files2555 = files(info, "form-2555");
  if (files2555 && (numberOrBlank(form[LINE_7_ID]) ?? 0) > 0) {
    return unsupported(FOREIGN_INCOME_GAP);
  }
  const gap = (numberOrBlank(form[LINE_10_ID]) ?? 0) > 0 ? creditsGap(form, info) : undefined;
  return gap === undefined ? undefined : unsupported(gap);
}
