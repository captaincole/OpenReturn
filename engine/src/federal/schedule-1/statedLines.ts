/*
 * The resolver's part for Schedule 1 lines 1, 7 (the repayment), 8j to 8v,
 * 24b, 24c, 24g, 24k and the Form 1099-K entry space: the stated answers
 * (facts/kinds/otherIncome.ts, adjustments.ts, stateRefund.ts), the Form
 * 1099-G refunds and the trust K-1s' box 11 code A.
 */

import {
  ADJUSTMENT_KEYS,
  isSocialSecurityFactKey,
  isW2FactKey,
  OTHER_INCOME_KEYS,
  type W2FactValue,
} from "../../facts/index.js";
import { sumOrBlank } from "../../money.js";
import {
  factsInCategory,
  num,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { k1KeysWithRoute, receivedOnReturn } from "../passThrough/receipts.js";
import type { Schedule1FilingInfo } from "./filingInfo.js";
import { stateRefundLine, type StateRefundLine } from "./stateRefund.js";

const LINE_24K_ROUTE = "schedule_1_line_24k";
// W-2 box 12 code II: Medicaid waiver payments excluded from income.
const MEDICAID_WAIVER_CODE = "II";

/*
 * Line 8s: "Your nontaxable Medicaid waiver payments should be reported to
 * you on Form(s) W-2 in box 12, Code II. If nontaxable payments were reported
 * to you in box 1 of Form(s) W-2, report the amount on Form 1040 or 1040-SR,
 * line 1a" (irs-1040-inst-2025::sec::line-8s::b01). Box 12 does not say whether
 * box 1 also holds them, so a W-2 with code II asks the stated part in box 1.
 */
function medicaidWaiverOnW2(inputs: ResolverInputs): boolean {
  return factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .flatMap((row) => (row.value as W2FactValue).box12 ?? [])
    .some((entry) => entry.code.trim().toUpperCase() === MEDICAID_WAIVER_CODE);
}

/* Line 24k: every trust K-1's box 11 code A, cents kept, its gap, or a K-1 that waits. */
function section67eDeductions(inputs: ResolverInputs) {
  const receipt = receivedOnReturn(inputs, LINE_24K_ROUTE);
  if (receipt.kind === "unsupported") return { section67eGap: receipt.reason };
  if (receipt.kind === "waiting") return { section67eWaits: true };
  return {
    section67eDeductions: sumOrBlank(...receipt.items.map((received) => received.item.amount)),
  };
}

type StatedSlots = Pick<
  Schedule1FilingInfo,
  | "form1099KAmountInError"
  | "unemploymentRepaid"
  | "hobbyIncome"
  | "personalPropertyRental"
  | "olympicMedalsAndPrizes"
  | "ableTaxableDistributions"
  | "scholarshipsNotOnW2"
  | "medicaidWaiverInW2Box1"
  | "digitalAssetIncome"
  | "nonqualifiedPension"
  | "inmateWages"
  | "w2WagesOnScheduleOne"
  | "personalPropertyRentalExpenses"
  | "chaplain403bContributions"
>;

/* The stated amounts, each undefined when not stated. */
function statedSlots(inputs: ResolverInputs): StatedSlots {
  const read = (key: string) => num(inputs, key);
  const pensionInW2 = read(OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1);
  const inmateInW2 = read(OTHER_INCOME_KEYS.inmateWagesInW2Box1);
  return {
    form1099KAmountInError: read(OTHER_INCOME_KEYS.form1099KAmountInError),
    unemploymentRepaid: read(OTHER_INCOME_KEYS.unemploymentRepaid),
    hobbyIncome: read(OTHER_INCOME_KEYS.hobbyIncome),
    personalPropertyRental: read(OTHER_INCOME_KEYS.personalPropertyRental),
    olympicMedalsAndPrizes: read(OTHER_INCOME_KEYS.olympicMedalsAndPrizes),
    ableTaxableDistributions: read(OTHER_INCOME_KEYS.ableTaxableDistributions),
    scholarshipsNotOnW2: read(OTHER_INCOME_KEYS.scholarshipsNotOnW2),
    medicaidWaiverInW2Box1: read(OTHER_INCOME_KEYS.medicaidWaiverInW2Box1),
    digitalAssetIncome: read(OTHER_INCOME_KEYS.digitalAssetIncome),
    nonqualifiedPension: sumOrBlank(
      pensionInW2,
      read(OTHER_INCOME_KEYS.nonqualifiedPensionNotOnW2),
    ),
    inmateWages: sumOrBlank(inmateInW2, read(OTHER_INCOME_KEYS.inmateWagesNotOnW2)),
    // Form 1040 line 1a: "Do not report these wages on line 1a" (::line-1a::b01); "do not include this amount on Form 1040, line 1a" (::line-1a::b02).
    w2WagesOnScheduleOne: sumOrBlank(pensionInW2, inmateInW2),
    personalPropertyRentalExpenses: read(ADJUSTMENT_KEYS.personalPropertyRentalExpenses),
    chaplain403bContributions: read(ADJUSTMENT_KEYS.chaplain403bContributions),
  };
}

/*
 * The must-file fallbacks: any stated amount above 0 files the schedule, and
 * so does a refund in Form 1099-G box 2 that is taxable, waits on an answer or
 * is a gap, and a trust K-1 with an amount in box 11 code A.
 */
function remainingFallbacks(
  inputs: ResolverInputs,
  stated: StatedSlots,
  refund: StateRefundLine,
  waiverWaits: boolean,
): MustFileFallback[] {
  const statedAmount = [
    stated.form1099KAmountInError,
    stated.hobbyIncome,
    stated.personalPropertyRental,
    stated.olympicMedalsAndPrizes,
    stated.ableTaxableDistributions,
    stated.scholarshipsNotOnW2,
    stated.medicaidWaiverInW2Box1,
    stated.digitalAssetIncome,
    stated.nonqualifiedPension,
    stated.inmateWages,
    stated.personalPropertyRentalExpenses,
    stated.chaplain403bContributions,
  ].some((amount) => (amount ?? 0) > 0);
  const refundFiles =
    (refund.taxable ?? 0) > 0 || refund.gap !== undefined || refund.missing.length > 0;
  const k1Keys = k1KeysWithRoute(inputs, LINE_24K_ROUTE);
  return [
    {
      rule: "fallback: a stated amount for the Form 1099-K entry space or lines 8j, 8l, 8m, 8q, 8r, 8s, 8t, 8u, 8v, 24b or 24g",
      value: statedAmount,
    },
    {
      rule: `fallback: a state or local income tax refund (Form 1099-G box 2 $${refund.refund ?? 0}) that is taxable, waits or is a gap (line 1)`,
      value: refundFiles,
    },
    {
      rule: "fallback: a W-2 with box 12 code II while the Medicaid waiver payments in box 1 are not stated (line 8s)",
      value: waiverWaits,
    },
    {
      rule: "fallback: a trust K-1 box 11 code A amount (line 24k)",
      value: k1Keys.length > 0,
      triggeredByFactKeys: k1Keys,
    },
  ];
}

/* The slots, the must-file fallbacks and the missing answers of these lines. */
export function remainingLinesInfo(inputs: ResolverInputs): {
  info: Partial<Schedule1FilingInfo>;
  fallbacks: MustFileFallback[];
  missing: string[];
} {
  const stated = statedSlots(inputs);
  const refund = stateRefundLine(inputs);
  const waiverWaits = stated.medicaidWaiverInW2Box1 === undefined && medicaidWaiverOnW2(inputs);
  return {
    info: {
      ...stated,
      ...section67eDeductions(inputs),
      stateRefundTaxable: refund.taxable,
      stateRefundGap: refund.gap,
      stateRefundWaits: refund.missing.length > 0 ? true : undefined,
      medicaidWaiverWaits: waiverWaits ? true : undefined,
      socialSecurityOnReturn: factsInCategory(inputs, "retirement").some((row) =>
        isSocialSecurityFactKey(row.key),
      ),
    },
    fallbacks: remainingFallbacks(inputs, stated, refund, waiverWaits),
    missing: [
      ...refund.missing,
      ...(waiverWaits ? [OTHER_INCOME_KEYS.medicaidWaiverInW2Box1] : []),
    ],
  };
}
