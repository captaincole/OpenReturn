/*
 * The answers that make Form 8283 go with the gifts the return deducts, asked
 * by Schedule A, which deducts them (lines 12 and 13). Pure functions.
 */

import {
  CARRYOVER_FROM_FORM_8283_GIFT,
  CARRYOVER_GIFT_FACTS_NEEDED,
  getNoncashGiftFacts,
  NONCASH_GIFT_FACTS_NEEDED,
} from "../../facts/index.js";
import { num, type ResolverInputs } from "../../resolverInputs.js";
import { giftsOfTheYear, isCarryoverGift, MUST_FILE_OVER } from "./lines.js";

const NONCASH = "charitable.noncash";
const CARRYOVER = "charitable.carryover";

/*
 * Line 12: "If the amount of your deduction is more than $500, you must
 * complete and attach Form 8283" (irs-1040sa-inst-2025::sec::line-12::b01);
 * "No deduction is allowed ... unless the donor completes Form 8283"
 * (cfr-26-2025::sec::s1.170a-16::c-2). A single total over $500 lists no
 * gift, so the return waits for each gift as its own fact.
 */
function yearGiftsAnswers(inputs: ResolverInputs): Record<string, unknown> {
  const listed = giftsOfTheYear(getNoncashGiftFacts(inputs.facts)).length > 0;
  const single = num(inputs, NONCASH) ?? 0;
  return !listed && single > MUST_FILE_OVER ? { [NONCASH_GIFT_FACTS_NEEDED]: undefined } : {};
}

/*
 * Line 13: "Also file Form 8283 for any carryover year described in section
 * 170(d)" (irs-8283-inst-2025::sec::when-to-file::b01); the substantiation
 * rules "also apply to the return for any carryover year" (cfr-26-2025::sec::s1.170a-16::f-3).
 * A carryover asks whether a gift listed on an earlier Form 8283 is in it,
 * and when it is, waits for that gift's fact.
 */
function carryoverAnswers(inputs: ResolverInputs): Record<string, unknown> {
  if ((num(inputs, CARRYOVER) ?? 0) <= 0) return {};
  if (getNoncashGiftFacts(inputs.facts).some(isCarryoverGift)) return {};
  const answer = inputs.factByKey.get(CARRYOVER_FROM_FORM_8283_GIFT);
  if (typeof answer !== "boolean") return { [CARRYOVER_FROM_FORM_8283_GIFT]: undefined };
  return answer ? { [CARRYOVER_GIFT_FACTS_NEEDED]: undefined } : {};
}

/* Schedule A's answers for Form 8283: each key waits. */
export const form8283Answers = (inputs: ResolverInputs): Record<string, unknown> => ({
  ...yearGiftsAnswers(inputs),
  ...carryoverAnswers(inputs),
});
