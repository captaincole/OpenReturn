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
 * California's limits by percentage of AGI change the line too
 * (californiaGiftLimits.ts). With no such property, the line keeps main's
 * reason: the other column B entries are not modeled.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import type { ScheduleAFilingInfo } from "../../../federal/schedule-a/filingInfo.js";
import { pub526Worksheet2, type GiftsByLimit } from "../../../federal/schedule-a/giftLimits.js";
import { giftsUnderLimits } from "../../../federal/schedule-a/giftLines.js";
import { isUnsupported } from "../../../lineAmount.js";
import { numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form3503FilingInfo } from "../3503/filingInfo.js";
import { freshFruitCharitableGap } from "../3814/deductionReduction.js";
import { californiaAllowedGifts, type PropertyOffLine } from "./californiaGiftLimits.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];
type Form = FormAccessor<ScheduleCa>;

export const LINE_12_SUBTRACTIONS_GAP =
  "Line 12 col B (the CA 50%-of-AGI contribution limit, conservation easements at 30%) needs the contribution limitation worksheet with CA percentages; not modeled.";

const CASH_OVER_THE_CALIFORNIA_LIMIT = unsupported(
  "Cash gifts to 50% limit organizations are above 50% of federal AGI, California's limit (ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01), so line 11 column B holds the difference, which the engine does not enter there; lines 12 and 14 column B wait on it.",
);
const MORE_THAN_FEDERAL = unsupported(
  "California's worksheet allows more gifts other than cash than federal Schedule A line 12, and line 12 has only a column B entry (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01); the engine does not expect this case.",
);

/* The credit's property: each linked gift's federal deduction and line; [] with none; undefined while one waits. */
function propertiesOf(info: Form3503FilingInfo): PropertyOffLine[] | undefined {
  const linked = (info.naturalHeritage?.contributions ?? []).filter(
    (row) => typeof row.federalGiftFactKey === "string",
  );
  const rows = linked.map((row) => ({
    line: row.federalGiftLimitLine,
    amount: row.federalGiftDeduction,
  }));
  const known = rows.every((row) => row.line !== undefined && row.amount !== undefined);
  return known ? (rows as PropertyOffLine[]) : undefined;
}

type GiftsRead = Parameters<typeof giftsUnderLimits>[0];

/*
 * Above 20% of AGI: federal line 12 less California's allowed gifts other
 * than cash (californiaGiftLimits.ts). A gap when California's cash limit
 * binds: line 11 column B then changes, and the engine does not figure it.
 */
function limitedDifference(
  limited: { gifts: GiftsByLimit; agi: number },
  properties: PropertyOffLine[],
  federalLine12: number,
): number | Unsupported {
  const federal = pub526Worksheet2(limited.gifts, limited.agi);
  const california = californiaAllowedGifts(limited.gifts, properties, limited.agi);
  if (roundDollars(california.cash) < roundDollars(federal.cash)) {
    return CASH_OVER_THE_CALIFORNIA_LIMIT;
  }
  const difference = federalLine12 - roundDollars(california.noncash);
  return difference < 0 ? MORE_THAN_FEDERAL : difference;
}

/*
 * Line 12 column B: "Figure the difference between the amount allowed using
 * federal law and the amount allowed using California law"
 * (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01).
 * At or under 20% of AGI no limit applies in either law
 * (irs-pub-526-2025::sec::limits-on-deductions::b01), so the difference is the
 * property's federal deduction, never more than line 12. Above it, both
 * worksheets run on the same gifts. The gap with no such property; undefined
 * while it waits.
 */
export function naturalHeritageLine12Subtraction(
  form: Form,
  info: Form3503FilingInfo & Pick<ScheduleAFilingInfo, "giftLimits" | "giftsOtherThanCash">,
): number | Unsupported | undefined {
  // FTB 3814's credit reduces a charitable deduction for the donated food (3814/deductionReduction.ts).
  const freshFruit = freshFruitCharitableGap(info);
  if (freshFruit !== undefined) return freshFruit;
  const linked = (info.naturalHeritage?.contributions ?? []).some(
    (row) => typeof row.federalGiftFactKey === "string",
  );
  if (!linked) return unsupported(LINE_12_SUBTRACTIONS_GAP);
  const properties = propertiesOf(info);
  const federalLine12 = numberOrBlank(form["schedule-a.0.line.12_gifts_other_than_cash"]);
  if (federalLine12 === undefined || properties === undefined) return undefined;
  // The filing info joins every resolver's, so Schedule A's gift answers are on it.
  const limited = giftsUnderLimits(form as unknown as GiftsRead, info as ScheduleAFilingInfo);
  if (limited === undefined || isUnsupported(limited)) return limited;
  if (limited === null) return Math.min(federalLine12, sum(...properties.map((row) => row.amount)));
  return limitedDifference(limited, properties, federalLine12);
}

export const naturalHeritageBindings: Bindings = {
  "5.page2.charity_12_subtractions": (form, info) =>
    naturalHeritageLine12Subtraction(form, info as Form3503FilingInfo & ScheduleCaFilingInfo),
  // Line 14 column B adds this line to line 11's College Access part (collegeAccessGift.ts).
};
