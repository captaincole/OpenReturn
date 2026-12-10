/*
 * The exclusion of gain on the sale of a main home (26 U.S.C. 121; Pub. 523),
 * from the seller's answers (facts/kinds/realEstateSale.ts MainHomeExclusion).
 *
 * The simple rule: "Generally, if you meet the following two tests, you can
 * exclude up to $250,000 of gain. If both you and your spouse meet these tests
 * and you file a joint return, you can exclude up to $500,000 of gain (but
 * only one spouse needs to meet the ownership requirement in Test 1)"
 * (irs-1040sd-inst-2025::sec::sale-of-your-home::b01; test-1::b01, test-2::b01).
 * The gain from depreciation after May 6, 1997 is never excluded
 * (usc-26-2025::sec::s121::d-6). Every case the answers cannot settle is a
 * named gap, never a guess.
 */

import type { MainHomeExclusion } from "../../facts/index.js";
import { atLeast } from "../../money.js";

const MAXIMUM_EXCLUSION = 250000;

/* How much of the gain is excluded, or why the engine cannot say yet. */
export type HomeExclusion =
  { kind: "excluded"; amount: number } | { kind: "gap"; reason: string } | { kind: "waits" };

const excluded = (amount: number): HomeExclusion => ({ kind: "excluded", amount });
const gap = (reason: string): HomeExclusion => ({ kind: "gap", reason });
const WAITS: HomeExclusion = { kind: "waits" };

const GAPS = {
  separatePart:
    "A part of the property outside the living area was used for business or rental, so the gain and the basis split between the home and that part (Form 4797), which the engine does not figure.",
  sellerFinanced:
    "The seller financed the sale, so the gain that is not excluded is an installment sale on Form 6252, which the engine does not take from a home sale.",
  vacantLand:
    "The sale includes vacant land or a remainder interest, which have special rules for the exclusion (Pub. 523) that the engine does not figure.",
  likeKind:
    "The home came in a like-kind exchange in the 5 years before the sale, and the engine does not figure the basis and gain of such a home (Pub. 544).",
  expatriate:
    "The seller is subject to the expatriate tax, which takes away the exclusion and has its own rules (section 877A) that the engine does not figure.",
  partial:
    "The sale claims a partial exclusion (a move for work, health or an unforeseeable event), and the engine does not figure the reduced maximum exclusion of Pub. 523 Worksheet 3.",
  nonqualifiedUse:
    "The home had nonqualified use after 2008, and the engine does not figure the gain allocated to it (section 121(b)(5), Pub. 523 Worksheet 2).",
  survivingSpouse:
    "The seller is a surviving spouse who sold within 2 years of the death, and the engine does not figure the $500,000 maximum of section 121(b)(4).",
} as const;

/* $250,000 for one person who meets the ownership, residence and look-back requirements. */
const personLimit = (owned: boolean, lived: boolean, excludedBefore: boolean): number =>
  owned && lived && !excludedBefore ? MAXIMUM_EXCLUSION : 0;

/*
 * The maximum exclusion before a partial exclusion. On a joint return,
 * section 121(b)(2): $500,000 when either spouse meets the ownership
 * requirement and both meet the use and look-back requirements; otherwise "the
 * sum of the limitations ... to which each spouse would be entitled if such
 * spouses had not been married", each treated as owning the home while either
 * did (usc-26-2025::sec::s121::b-2). Both cases are the sum of the two
 * spouses' limits. Undefined while a spouse's answer is missing.
 */
export function maximumExclusion(answers: MainHomeExclusion, joint: boolean): number | undefined {
  const yours = personLimit(
    answers.ownershipTestMet,
    answers.useTestMet,
    answers.excludedGainOnAnotherHomeWithinTwoYears,
  );
  if (!joint) return yours;
  const spouseLived = answers.spouseUseTestMet;
  const spouseExcludedBefore = answers.spouseExcludedGainOnAnotherHomeWithinTwoYears;
  if (spouseLived === undefined || spouseExcludedBefore === undefined) return undefined;
  return yours + personLimit(answers.ownershipTestMet, spouseLived, spouseExcludedBefore);
}

/* The largest maximum the filing allows: $500,000 on a joint return. */
export const fullMaximum = (joint: boolean): number =>
  joint ? 2 * MAXIMUM_EXCLUSION : MAXIMUM_EXCLUSION;

/* The cases that end the exclusion's question before the tests: a gap, or no exclusion. */
function settledBeforeTests(answers: MainHomeExclusion): HomeExclusion | undefined {
  if (answers.sellerFinanced === true) return gap(GAPS.sellerFinanced);
  if (answers.vacantLandOrRemainderInterest === true) return gap(GAPS.vacantLand);
  // "This section shall not apply to any sale or exchange with respect to which the taxpayer elects not to have this section apply" (usc-26-2025::sec::s121::f).
  if (answers.electsToReportGain === true) return excluded(0);
  if (answers.acquiredInLikeKindExchangeWithinFiveYears === true) return gap(GAPS.likeKind);
  if (answers.subjectToExpatriateTax === true) return gap(GAPS.expatriate);
  return undefined;
}

/*
 * The excluded gain of a sale with this gain. "Any gain you can't exclude is
 * taxable" (sale-of-your-home::b01). A partial exclusion is asked only when a
 * test is not met (irs-pub-523-2025::sec::eligibility-step-6-final-determination-of::b01).
 */
export function homeExclusion(
  answers: MainHomeExclusion,
  gain: number,
  joint: boolean,
): HomeExclusion {
  if (answers.businessOrRentalPartOutsideLivingArea === true) return gap(GAPS.separatePart);
  if (gain <= 0) return excluded(0);
  const before = settledBeforeTests(answers);
  if (before !== undefined) return before;
  const maximum = maximumExclusion(answers, joint);
  if (maximum === undefined) return WAITS;
  if (maximum < fullMaximum(joint)) {
    if (answers.claimsPartialExclusion === undefined) return WAITS;
    if (answers.claimsPartialExclusion) return gap(GAPS.partial);
  }
  if (maximum === 0) return excluded(0);
  if (answers.nonqualifiedUseAfter2008) return gap(GAPS.nonqualifiedUse);
  // "gain shall be allocated ... without regard to any gain to which subsection (d)(6) applies" (usc-26-2025::sec::s121::b-5-D).
  const excludable = atLeast(0, gain - answers.depreciationAfterMay1997);
  if (!joint && answers.survivingSpouseWithinTwoYears === true && excludable > maximum) {
    return gap(GAPS.survivingSpouse);
  }
  return excluded(Math.min(excludable, maximum));
}

/*
 * California: "The two-year period in Section 121(a) ... shall be reduced by
 * the period of the taxpayer's service, not to exceed 18 months, in the Peace
 * Corps" (ca-rtc-2025::sec::s17152::a). A seller who served and did not meet a
 * federal test may exclude more on the California return; the engine does not
 * figure it. Otherwise California follows section 121 (ftb-pub-1001-2025::sec::capital-gains-or-losses::b03).
 */
export function californiaHomeGap(
  answers: MainHomeExclusion,
  gain: number,
  joint: boolean,
): string | undefined {
  if (answers.peaceCorpsServiceWithinFiveYears !== true || gain <= 0) return undefined;
  const maximum = maximumExclusion(answers, joint);
  if (maximum !== undefined && maximum >= fullMaximum(joint)) return undefined;
  return "The seller served in the Peace Corps in the 5 years before the home sale and did not meet a federal test; California shortens the 2-year period by up to 18 months of service (R&TC 17152(a)), and the engine does not figure the California exclusion.";
}
