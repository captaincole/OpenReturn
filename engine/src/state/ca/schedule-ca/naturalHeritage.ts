/*
 * Schedule CA (540) Part II line 12 column B, and line 14 column B that
 * totals it, for property given with FTB 3503's natural heritage preservation
 * credit. "This credit is in lieu of any other state tax credit or deduction
 * that the taxpayer would otherwise be allowed for the contributed property"
 * (ca-3503-form-2025::sec::d-limitations::b03; R&TC section 17053.30(e),
 * ca-rtc-2025::sec::s17053.30::e), so California takes the federal deduction
 * of that property back out: column B subtracts from column A. The federal
 * deduction is the gift's Form 8283 column (h), already reduced by the credit
 * (irs-pub-526-2025::sec::deductible-as::b04; federal/8283/lines.ts).
 *
 * With no such property, both lines keep main's reason: the other column B
 * entries (the 50%-of-AGI limit, conservation easements at 30%) are not
 * modeled.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form3503FilingInfo } from "../3503/filingInfo.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];
type Form = FormAccessor<ScheduleCa>;

export const LINE_12_SUBTRACTIONS_GAP =
  "Line 12 col B (the CA 50%-of-AGI contribution limit, conservation easements at 30%) needs the contribution limitation worksheet with CA percentages; not modeled.";
export const LINE_14_SUBTRACTIONS_GAP =
  "Line 14 col B totals lines 11–13 col B; every upstream row is unsupported.";

/*
 * "California limits the amount of your deduction to 50% of your federal AGI"
 * (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01).
 * Gifts at or under half of federal AGI are not limited, so column B holds
 * only the credit's property.
 */
export const CALIFORNIA_CONTRIBUTION_LIMIT_RATE = 0.5;

const OVER_THE_CALIFORNIA_LIMIT = unsupported(
  "Schedule A line 14 is above 50% of federal AGI, so California's contribution limit also changes line 12 column B (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01); the engine does not figure the limitation worksheet.",
);

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* The federal deductions of the credit's property; [] with none; undefined while one waits. */
function disallowedDeductions(info: Form3503FilingInfo): number[] | undefined {
  const linked = (info.naturalHeritage?.contributions ?? []).filter(
    (row) => typeof row.federalGiftFactKey === "string",
  );
  const amounts = linked.map((row) => row.federalGiftDeduction);
  return amounts.some((amount) => amount === undefined) ? undefined : (amounts as number[]);
}

/* Line 12 column B: the gap with no such property; undefined while it waits. */
export function naturalHeritageLine12Subtraction(
  form: Form,
  info: Form3503FilingInfo,
): number | Unsupported | undefined {
  const amounts = disallowedDeductions(info);
  if (amounts !== undefined && amounts.length === 0) return unsupported(LINE_12_SUBTRACTIONS_GAP);
  const federalLine12 = numberOrBlank(form["schedule-a.0.line.12_gifts_other_than_cash"]);
  if (federalLine12 === undefined || amounts === undefined) return undefined;
  const gifts = numberOrBlank(form["schedule-a.0.line.14_total_gifts"]);
  const federalAgi = numberOrBlank(form["form-1040.line.11b"]);
  if (gifts === undefined || federalAgi === undefined) return undefined;
  if (gifts > federalAgi * CALIFORNIA_CONTRIBUTION_LIMIT_RATE) return OVER_THE_CALIFORNIA_LIMIT;
  return Math.min(federalLine12, sum(...amounts));
}

export const naturalHeritageBindings: Bindings = {
  "5.page2.charity_12_subtractions": (form, info) =>
    naturalHeritageLine12Subtraction(form, info as Form3503FilingInfo),
  /*
   * Line 14: "Add lines 11 through 13" in each column (the form). Lines 11 and
   * 13 column B have no rule, so the total is line 12's.
   */
  "5.page2.charity_14_subtractions": (form, info) => {
    const line12 = naturalHeritageLine12Subtraction(form, info as Form3503FilingInfo);
    if (isGap(line12) && line12.reason === LINE_12_SUBTRACTIONS_GAP) {
      return unsupported(LINE_14_SUBTRACTIONS_GAP);
    }
    return line12;
  },
};
