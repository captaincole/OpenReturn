/*
 * The resolver side of Schedule 3 lines 10, 11, 13a, 13b, 13d and 13z's 1062NL: the amounts
 * in whole dollars, from the facts alone, so that Schedule 3 and Form 1040
 * line 31 both read them from the filing info (partTwo.ts).
 */

import {
  CLAIM_OF_RIGHT_KEYS,
  CLAIM_OF_RIGHT_METHODS,
  ESTIMATED_TAX_KEYS,
  FARMER_ESTIMATED_TAX_KEYS,
  isW2FactKey,
  type ClaimOfRightMethod,
  type W2FactValue,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import {
  factsInCategory,
  missingInputs,
  num,
  text,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { SECTION_1062_SHARE } from "../2210-f/lines.js";
import { TRIGGERED_THIS_YEAR } from "../965-a/liabilityLines.js";
import { resolve965AInfo } from "../965-a/resolveInfo.js";
import { k1EntitiesWithRoute } from "../passThrough/receipts.js";
import { excessSocialSecurityOf, type ExcessSocialSecurity } from "./excessSocialSecurity.js";
import type { Schedule3PartTwoInfo } from "./filingInfo.js";
import { claimOfRightCredit, repaymentTakesCredit } from "./lines.js";

const UNPLACED_W2_GAP =
  "A W-2 on this joint return names neither spouse, and line 11 is figured separately for each spouse (irs-1040-inst-2025::sec::line-11-2::b01).";

export const DEFERRED_965_GAP =
  "Form 965-A has a 2025 triggering event of a deferred S corporation net 965 tax liability: with an installment election, line 13d takes the amount still to be paid in later years (irs-1040-inst-2025::sec::line-13d::b01), and the engine does not figure a triggered liability (federal/965-a/QUESTIONS.md, item 14).";

const PEOPLE = ["taxpayer", "spouse"] as const;

/* Line 10: the payment with an extension (irs-1040-inst-2025::sec::line-10-4::b01); undefined with none. */
function extensionPayment(inputs: ResolverInputs): number | undefined {
  const paid = num(inputs, ESTIMATED_TAX_KEYS.extensionPayment);
  return paid !== undefined && paid > 0 ? roundDollars(paid) : undefined;
}

/*
 * Line 11: each person's excess, then the two added and rounded once, as a
 * document sum (AGENTS.md, whole-dollar rounding). A W-2 that no spouse owns
 * is a gap only when the W-2s could give an excess: taken as one person's,
 * they have one.
 */
function excessSocialSecurity(inputs: ResolverInputs): ExcessSocialSecurity {
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue);
  if (w2s.some((w2) => w2Owner(inputs, w2) === undefined)) {
    const together = excessSocialSecurityOf(w2s);
    return "amount" in together && together.amount === 0 ? together : { gap: UNPLACED_W2_GAP };
  }
  const people = PEOPLE.map((person) =>
    excessSocialSecurityOf(w2s.filter((w2) => w2Owner(inputs, w2) === person)),
  );
  const gap = people.find((person) => "gap" in person);
  if (gap !== undefined) return gap;
  return { amount: sum(...people.map((person) => ("amount" in person ? person.amount : 0))) };
}

/*
 * Line 13a: "Form 2439". The tax a RIC or REIT paid, from each Schedule K-1
 * box 15 (Form 1065) or box 13 (Form 1120-S) code H: "Report these taxes on
 * Schedule 3 (Form 1040), Part II, line 13a" (irs-1065k1-inst-2025::sec::box-15-credits::b04,
 * irs-1120sk1-inst-2025::sec::box-13-credits::b05). Added with cents, rounded
 * once. A credit is not limited by the loss rules, so the items are read
 * before them. The engine holds no Form 2439 itself (QUESTIONS.md, proposal 1).
 */
function undistributedGainsTax(inputs: ResolverInputs): number | undefined {
  const received = k1EntitiesWithRoute(inputs, "schedule_3_line_13a");
  const total = roundDollars(sum(...received.map(({ item }) => item.amount ?? 0)));
  return total > 0 ? total : undefined;
}

export const CLAIM_OF_RIGHT_DEDUCTION_GAP =
  "The repayment under a claim of right gives less tax as a Schedule A line 16 deduction (Pub. 525 Method 1: irs-pub-525-2025::sec::other-income::b44), and the engine does not put the repayment on Schedule A line 16 (schedule-3/QUESTIONS.md, proposal 2).";

const methodOf = (inputs: ResolverInputs): ClaimOfRightMethod | undefined =>
  CLAIM_OF_RIGHT_METHODS.find((method) => method === text(inputs, CLAIM_OF_RIGHT_KEYS.method));

/*
 * Line 13b: the section 1341 credit, or the answers it waits for. "Figure your
 * tax under both methods and compare the results. Use the method (deduction or
 * credit) that results in less tax" (irs-pub-525-2025::sec::other-income::b44):
 * the stated method first; with the deduction, the gap, since line 13b is
 * blank but the deduction it replaces is not figured; with the credit, the two
 * earlier-year taxes.
 *
 * DECISION (2026-12-02, by the author, schedule-3-1): Pub. 525 says "(If the
 * year of repayment is 2024, and you're taking the credit, enter the credit on
 * Schedule 3 (Form 1040), line 13b ...)" (irs-pub-525-2025::sec::other-income::b45);
 * its Example 40 repays "In 2025" (::b45), and the Form 1040 instructions put
 * the credit on line 13b with no year (irs-1040-inst-2025::sec::line-13b-2::b01).
 * The engine follows the second: a 2025 repayment takes the credit on the
 * 2025 line 13b, because section 1341(a) sets the tax "for the taxable year"
 * of the repayment (usc-26-2025::sec::s1341::a-cont).
 */
function claimOfRight(inputs: ResolverInputs): {
  credit?: number;
  gap?: string;
  missing: string[];
} {
  const repaid = num(inputs, CLAIM_OF_RIGHT_KEYS.repaid);
  if (repaid === undefined || !repaymentTakesCredit(repaid)) return { missing: [] };
  const method = methodOf(inputs);
  if (method === undefined) return { missing: [CLAIM_OF_RIGHT_KEYS.method] };
  if (method === "deduction") return { gap: CLAIM_OF_RIGHT_DEDUCTION_GAP, missing: [] };
  const earlierYearTax = num(inputs, CLAIM_OF_RIGHT_KEYS.earlierYearTax);
  const refigured = num(inputs, CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured);
  if (earlierYearTax === undefined || refigured === undefined) {
    return {
      missing: missingInputs({
        [CLAIM_OF_RIGHT_KEYS.earlierYearTax]: earlierYearTax,
        [CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured]: refigured,
      }),
    };
  }
  const credit = claimOfRightCredit(earlierYearTax, refigured);
  return { credit: credit > 0 ? credit : undefined, missing: [] };
}

/*
 * Line 13d: "If you elected to pay your net 965 tax liability in installments,
 * report the deferred amount on line 13d" (irs-1040-inst-2025::sec::line-13d::b01).
 * A net 965 tax liability arises in an inclusion year, and section 965 reaches
 * only "the last taxable year of a deferred foreign income corporation which
 * begins before January 1, 2018" (usc-26-2025::sec::s965::a), so a 2025
 * return has none of its own: the line is blank by rule. The one 2025 case is a
 * triggering event of a deferred S corporation liability on Form 965-A, which
 * the engine does not figure: the gap.
 */
function deferredSection965Gap(inputs: ResolverInputs): string | undefined {
  const form = resolve965AInfo(inputs).form965A;
  if (form === undefined) return undefined;
  const triggered =
    form.lines.some((line) => line?.gap === TRIGGERED_THIS_YEAR) ||
    form.partIV.some((row) => row.gap === TRIGGERED_THIS_YEAR);
  return triggered ? DEFERRED_965_GAP : undefined;
}

/*
 * Line 13z, "1062NL": "If you made the election to defer net income tax
 * attributable to the gain on the sale or exchange of qualified farmland
 * property, use Form 1062 to figure the amount of your applicable net tax
 * liability. On line 13z, enter 75% of your applicable net tax liability from
 * Form 1062, line 14" (irs-1040-inst-2025::sec::virgin-islands-enter-form-8689-and::b01;
 * 26 U.S.C. 1062(a), (b)(1): the first of four installments is due with this
 * return). The answer states Form 1062 line 14, the one fact Forms 2210 and
 * 2210-F read too; undefined with none. A calculated line: nearest dollar.
 */
function farmlandTaxDeferred(inputs: ResolverInputs): number | undefined {
  const liability = num(inputs, FARMER_ESTIMATED_TAX_KEYS.section1062NetTaxLiability);
  return liability !== undefined && liability > 0
    ? roundDollars(SECTION_1062_SHARE * liability)
    : undefined;
}

export interface Schedule3PartTwo extends Schedule3PartTwoInfo {
  /* The answers line 13b waits for; the resolver lists them while the schedule files. */
  claimOfRightMissing: string[];
}

export function resolveSchedule3PartTwo(inputs: ResolverInputs): Schedule3PartTwo {
  const excess = excessSocialSecurity(inputs);
  const amount = "amount" in excess ? roundDollars(excess.amount) : 0;
  const repayment = claimOfRight(inputs);
  return {
    schedule3ExtensionPayment: extensionPayment(inputs),
    schedule3ExcessSocialSecurity: amount > 0 ? amount : undefined,
    schedule3ExcessSocialSecurityGap: "gap" in excess ? excess.gap : undefined,
    schedule3UndistributedGainsTax: undistributedGainsTax(inputs),
    schedule3ClaimOfRightCredit: repayment.credit,
    schedule3ClaimOfRightGap: repayment.gap,
    schedule3ClaimOfRightWaits: repayment.missing.length > 0 ? true : undefined,
    schedule3DeferredSection965Gap: deferredSection965Gap(inputs),
    schedule3FarmlandTaxDeferred: farmlandTaxDeferred(inputs),
    claimOfRightMissing: repayment.missing,
  };
}
