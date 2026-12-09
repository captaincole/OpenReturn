/*
 * What Form 8995-A reads from its Schedules A, B and D (Schedule C is read in
 * bindings.ts). With none of their facts, nothing here changes a line.
 */

import type { QbiAggregationFact } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import {
  applicableAmount,
  applicablePercentScaled,
  phaseInRatioScaled,
  scheduleABusinesses,
  scheduleAColumnOf,
} from "../8995-a-schedule-a/lines.js";
import { isPatronBusiness, scheduleDColumnOf } from "../8995-a-schedule-d/lines.js";
import { qbiOf } from "../qbi/excessBusinessLoss.js";
import type { QbiBusiness, QbiFilingInfo } from "../qbi/filingInfo.js";
import { taxableIncomeBeforeQbi } from "../qbi/lines.js";
import { qbiLimits } from "./lines.js";

type Read = Record<string, unknown>;
type Info = Pick<QbiFilingInfo, "filingStatus" | "mustFile" | "qbiBusinesses"> & {
  qbiAggregations?: QbiAggregationFact[];
};

const num = (value: unknown) => (typeof value === "number" ? value : undefined);

const files = (info: Info, formId: string) => info.mustFile?.[formId]?.value === true;

/*
 * Schedule A lines 11 to 13 for an SSTB in the phase-in range: the applicable
 * percentage of its QBI, W-2 wages and UBIA, which go on Schedule C (Form
 * 8995-A) or Form 8995-A line 2, and lines 4 and 7
 * (irs-8995a-scha-face-2025::sec::face-part-i::b01, ::b02). Undefined while the
 * schedule waits.
 */
const SCHEDULE_A_LINES = {
  qbi: "11_applicable_pct_qbi",
  w2Wages: "12_applicable_pct_w2_wages",
  ubia: "13_applicable_pct_ubia",
} as const;

export function scheduleAAmount(
  form: Read,
  info: Info,
  business: QbiBusiness,
  amount: keyof typeof SCHEDULE_A_LINES,
): number | undefined {
  if (!files(info, "form-8995-a-schedule-a")) return undefined;
  const column = scheduleAColumnOf(form, info, business);
  if (column !== undefined) {
    return num(form[`form-8995-a-schedule-a.0.line.${SCHEDULE_A_LINES[amount]}_col_${column}`]);
  }
  const sstbList = scheduleABusinesses(form, info);
  if (!sstbList?.some((each) => each.factKey === business.factKey)) return undefined;
  const limits = qbiLimits(info);
  const income = taxableIncomeBeforeQbi(form, info);
  if (!limits || income === undefined) return undefined;
  const applicable = applicablePercentScaled(
    phaseInRatioScaled(income - limits.threshold, limits.range),
  );
  const raw =
    amount === "qbi"
      ? qbiOf(form, info, business)
      : amount === "w2Wages"
        ? business.w2WagesPaid
        : business.qualifiedPropertyUbia;
  return raw === undefined ? undefined : applicableAmount(roundDollars(raw), applicable);
}

/*
 * Line 14: "Report the amount from Schedule D (Form 8995-A), line 6, if any"
 * (irs-8995a-inst-2025::sec::line-14::b01). A business with no qualified
 * payments has no patron reduction; a patron's line 14 waits for Schedule D.
 */
export function patronReduction(
  form: Read,
  info: Info,
  business: QbiBusiness,
): number | "none" | undefined {
  if (!isPatronBusiness(business)) return "none";
  if (!files(info, "form-8995-a-schedule-d")) return undefined;
  const column = scheduleDColumnOf(form, info, business);
  return column === undefined
    ? undefined
    : num(form[`form-8995-a-schedule-d.0.line.6_patron_reduction_${column}`]);
}

/*
 * Line 38: "DPAD under section 199A(g) allocated from an agricultural or
 * horticultural cooperative. Don't enter more than line 33 minus line 37"
 * (irs-8995a-face-2025::sec::face-part-iv::b01): the Form 1099-PATR box 6
 * amounts of the patrons' businesses. Undefined while a patron's box 6 answer
 * is open; "none" when no business has one.
 */
export function section199AgDeductions(info: Info): number | "none" | undefined {
  const amounts = (info.qbiBusinesses ?? [])
    .filter(isPatronBusiness)
    .map((business) => business.section199AgDeduction);
  if (amounts.some((amount) => amount === undefined)) return undefined;
  const total = roundDollars(sum(...amounts));
  return total > 0 ? total : "none";
}

/* Line 38's amount, at most line 33 minus line 37; blank with no deduction passed through. */
export function line38(form: Read, info: Info): number | undefined {
  const total = section199AgDeductions(info);
  const line33 = num(form["1.line.33"]);
  const line37 = num(form["1.line.37"]);
  if (typeof total !== "number" || line33 === undefined || line37 === undefined) return undefined;
  return Math.min(total, atLeast(0, line33 - line37));
}

/*
 * Line 1(b) patron box: a farm's Form 1099-PATR box 7 answer says it. No fact says
 * whether another kind of business is a cooperative's patron.
 */
export function isPatron(business: QbiBusiness): boolean | undefined {
  return business.qualifiedPayments === undefined ? undefined : isPatronBusiness(business);
}

/*
 * MANUAL EDIT: an aggregated trade or business is one column of Part I, with
 * the Schedule B (Form 8995-A) line 4 totals (irs-8995a-inst-2025::sec::line-4::b01,
 * ::line-1::b01). Form 8995-A takes each business as its own column, and its
 * columns, Schedule C (Form 8995-A) and the Form 461 hold all work business by
 * business, so a business in an aggregation is a gap here (QUESTIONS.md in
 * federal/8995-a-schedule-b, "Proposals for a discussion").
 */
export const AGGREGATION_GAP =
  "The business is in an aggregation (Schedule B (Form 8995-A)); Form 8995-A would take the aggregation's totals as one column, which is not modeled.";

export function isAggregated(info: Info, business: QbiBusiness): boolean {
  return (info.qbiAggregations ?? []).some((aggregation) =>
    aggregation.value.businessKeys.includes(business.factKey),
  );
}
