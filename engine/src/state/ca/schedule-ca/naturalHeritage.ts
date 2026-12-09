/*
 * Schedule CA (540) Part II line 12 column B for property given with FTB
 * 3503's natural heritage preservation credit (line 14 column B adds it to
 * line 11's College Access part in collegeAccessGift.ts). "This credit is in lieu of any other state tax credit or deduction
 * that the taxpayer would otherwise be allowed for the contributed property"
 * (ca-3503-form-2025::sec::d-limitations::b03; R&TC section 17053.30(e),
 * ca-rtc-2025::sec::s17053.30::e), so California takes the federal deduction
 * of that property back out: column B subtracts from column A. The federal
 * deduction is the gift's Form 8283 column (h), already reduced by the credit
 * (irs-pub-526-2025::sec::deductible-as::b04; federal/8283/lines.ts).
 *
 * With no such property, the line keeps main's reason: the other column B
 * entries (the 50%-of-AGI limit, conservation easements at 30%) are not
 * modeled.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import type { ScheduleAFilingInfo } from "../../../federal/schedule-a/filingInfo.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form3503FilingInfo } from "../3503/filingInfo.js";
import { freshFruitCharitableGap } from "../3814/deductionReduction.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];
type Form = FormAccessor<ScheduleCa>;

export const LINE_12_SUBTRACTIONS_GAP =
  "Line 12 col B (the CA 50%-of-AGI contribution limit, conservation easements at 30%) needs the contribution limitation worksheet with CA percentages; not modeled.";

/*
 * "California limits the amount of your deduction to 50% of your federal AGI"
 * (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01).
 * Gifts at or under half of federal AGI are not limited, so column B holds
 * only the credit's property.
 */
export const CALIFORNIA_CONTRIBUTION_LIMIT_RATE = 0.5;

/*
 * "Under federal law, the amount of qualified conservation contribution
 * deductions allowed is no more than 50% of federal AGI. California law limits
 * the amount of qualified conservation contribution deductions to no more than
 * 30% of federal AGI" (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01;
 * ca-rtc-2025::sec::s17250.1::c keeps section 170(b)(1)(E) ended, so the
 * easement takes the 30% limit of capital gain property,
 * usc-26-2025::sec::s170::b-1-C-i). For California the easements join the
 * capital gain property given to 50% limit organizations (Pub. 526 Worksheet 2
 * line 8, federal/schedule-a/giftLimits.ts); at or under 30% of federal AGI
 * together, no California limit binds. The FTB 3503 property is counted in
 * the test: which line of the worksheet it takes is not recorded here.
 */
export const CALIFORNIA_CONSERVATION_LIMIT_RATE = 0.3;

const OVER_THE_CONSERVATION_LIMIT = unsupported(
  "A qualified conservation contribution with the capital gain property given to 50% limit organizations is above 30% of federal AGI, California's limit for conservation contributions (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01), so it may change line 12 column B; the engine does not figure California's limitation worksheet.",
);

/* The easements and the capital gain property at 30% above 30% of federal AGI; false with no easement. */
function overConservationLimit(info: ScheduleAFilingInfo, federalAgi: number): boolean {
  const gifts = info.giftLimits?.gifts;
  if (gifts === undefined || gifts.conservation <= 0) return false;
  return (
    gifts.conservation + gifts.capitalGainFifty > federalAgi * CALIFORNIA_CONSERVATION_LIMIT_RATE
  );
}

const OVER_THE_CALIFORNIA_LIMIT = unsupported(
  "Schedule A line 14 is above 50% of federal AGI, so California's contribution limit also changes line 12 column B (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01); the engine does not figure the limitation worksheet.",
);

const FEDERAL_NONCASH_LIMIT_GAP = unsupported(
  "Federal AGI percentage limits reduced Schedule A line 12 while other noncash gifts exist, so subtracting the full pre-limit FTB 3503 property deduction would erase valid California deductions for the other noncash gifts (ca-3503-form-2025::sec::d-limitations::b03; ca-rtc-2025::sec::s17053.30::e); the engine does not figure California's charitable limitation worksheet separately.",
);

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
  info: Form3503FilingInfo & Pick<ScheduleAFilingInfo, "giftLimits" | "giftsOtherThanCash">,
): number | Unsupported | undefined {
  // FTB 3814's credit reduces a charitable deduction for the donated food (3814/deductionReduction.ts).
  const freshFruit = freshFruitCharitableGap(info);
  if (freshFruit !== undefined) return freshFruit;
  const amounts = disallowedDeductions(info);
  if (amounts !== undefined && amounts.length === 0) return unsupported(LINE_12_SUBTRACTIONS_GAP);
  const federalLine12 = numberOrBlank(form["schedule-a.0.line.12_gifts_other_than_cash"]);
  if (federalLine12 === undefined || amounts === undefined) return undefined;
  const gifts = numberOrBlank(form["schedule-a.0.line.14_total_gifts"]);
  const federalAgi = numberOrBlank(form["form-1040.line.11b"]);
  if (gifts === undefined || federalAgi === undefined) return undefined;
  if (gifts > federalAgi * CALIFORNIA_CONTRIBUTION_LIMIT_RATE) return OVER_THE_CALIFORNIA_LIMIT;
  if (overConservationLimit(info, federalAgi)) return OVER_THE_CONSERVATION_LIMIT;
  const disallowed = sum(...amounts);
  const preLimitNoncash = info.giftsOtherThanCash;
  if (
    preLimitNoncash !== undefined &&
    federalLine12 < preLimitNoncash &&
    preLimitNoncash > disallowed
  ) {
    return FEDERAL_NONCASH_LIMIT_GAP;
  }
  return Math.min(federalLine12, disallowed);
}

export const naturalHeritageBindings: Bindings = {
  "5.page2.charity_12_subtractions": (form, info) =>
    naturalHeritageLine12Subtraction(form, info as Form3503FilingInfo & ScheduleCaFilingInfo),
  // Line 14 column B adds this line to line 11's College Access part (collegeAccessGift.ts).
};
