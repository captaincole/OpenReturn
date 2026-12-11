/*
 * The research credit on a married/RDP filing separately California return:
 * "A taxpayer and spouse/RDP may claim only one credit. If separate tax
 * returns are filed, the credit may be taken by either or divided equally
 * between them" (ca-3523-inst-2025::sec::c-limitations::b01; R&TC 17039(e)(3),
 * ca-rtc-2025::sec::s17039::e). The taxpayer states which
 * (CA_RESEARCH_CREDIT_KEYS.separateReturnShare): this return takes all of the
 * year's credit, half of it, or none.
 *
 * DECISION (2026-12-11, by the author, 3523-1): the share applies to line 33,
 * the year's credit (lines 17a or 31a and 32), and to the deduction the
 * credit lowers; not to line 37, last year's carryover.
 * - The instructions: "the credit may be taken by either or divided equally"
 *   (::c-limitations::b01), with no line for the division.
 * - The form: line 33 "add line 17a or line 31a to line 32"
 *   (ca-3523-face-2025::sec::face-part-i::b04), and line 37 is the carryover
 *   "that should be reported" from last year's line 42
 *   (::line-42-credit-carryover::b01), a credit this return already took.
 * Line 33 holds this return's part, so a $10,000 credit divided equally puts
 * $5,000 on line 33 of each return, and each return's Schedule CA (540)
 * line 3 takes back $5,000: "deductions ... must be reduced by the amount of
 * your current year's research credit" (::line-17a::b01), the credit this
 * return takes. Lines 1 to 31 keep the whole figures.
 */

import {
  CA_RESEARCH_CREDIT_KEYS,
  CA_RESEARCH_SEPARATE_RETURN_SHARES,
  type CaResearchSeparateReturnShare,
} from "../../../facts/index.js";
import { roundDollars } from "../../../money.js";
import { californiaFilingStatusOf, type ResolverInputs } from "../../../resolverInputs.js";

const FACTOR: Readonly<Record<CaResearchSeparateReturnShare, number>> = {
  all: 1,
  half: 0.5,
  none: 0,
};

/*
 * "not_separate" on any other return; the stated share on a separate one;
 * undefined while it waits.
 */
export function separateReturnShareOf(
  inputs: ResolverInputs,
): CaResearchSeparateReturnShare | "not_separate" | undefined {
  if (californiaFilingStatusOf(inputs) !== "married_filing_separately") return "not_separate";
  const raw = inputs.factByKey.get(CA_RESEARCH_CREDIT_KEYS.separateReturnShare);
  return CA_RESEARCH_SEPARATE_RETURN_SHARES.find((share) => share === raw);
}

/* This return's part of a credit (or of the deduction it lowers), in whole dollars. */
export function shareOf(
  amount: number,
  share: CaResearchSeparateReturnShare | "not_separate",
): number {
  return share === "not_separate" ? amount : roundDollars(amount * FACTOR[share]);
}
