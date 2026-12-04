/*
 * Form 7217 Part I (irs-7217-inst-2025::sec::line-3::b01 to ::line-10::b01)
 * and the order of the forms: one form for each date (::who-must-file::b01),
 * each date's basis after the distribution the next date's line 4. Pure
 * arithmetic in whole dollars; Part II column (e) is allocation.ts.
 */

import type { PropertyDistributionFactValue } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { allocateBasis, type AllocationOutcome } from "./allocation.js";

export interface Form7217Input {
  liquidating: boolean;
  /* Line 3: the partnership's aggregate basis in the distributed property (Part II line B, column (b)). */
  partnershipBasisTotal: number;
  /* Line 4: the partner's outside basis immediately before the distribution. */
  basisBefore: number;
  /* Line 5a. */
  money: number;
  /* Line 5b. */
  securitiesValue: number;
  /* Gain recognized under section 737 because of the distribution (line 9). */
  section737Gain: number;
}

export interface Form7217PartI {
  line3: number;
  line4: number;
  line5a: number;
  line5b: number;
  line5c: number;
  line6: number;
  line7: number;
  line9: number;
  line10: number;
}

/* Part I, lines 3 to 10. */
export function form7217PartI(input: Form7217Input): Form7217PartI {
  const line3 = roundDollars(input.partnershipBasisTotal);
  const line4 = roundDollars(input.basisBefore);
  const line5a = roundDollars(input.money);
  const line5b = roundDollars(input.securitiesValue);
  // Line 5c: "Add lines 5a and 5b".
  const line5c = line5a + line5b;
  // Line 6: "Enter the smaller of line 4 or line 5c".
  const line6 = Math.min(line4, line5c);
  // Line 7: "Subtract line 6 from line 5c. If zero, enter -0-".
  const line7 = line5c - line6;
  // Line 9: line 4 less line 5a, not below zero, plus any section 737 gain (::line-9::b01).
  const line9 = atLeast(0, line4 - line5a) + roundDollars(input.section737Gain);
  // Line 10: the smaller of line 3 or line 9; line 9 for a liquidating distribution (::line-10::b01).
  const line10 = input.liquidating ? line9 : Math.min(line3, line9);
  return { line3, line4, line5a, line5b, line5c, line6, line7, line9, line10 };
}

/*
 * The partner's outside basis right after the distribution: line 9 (the
 * basis less the money, with any section 737 gain) less the basis the
 * property takes (line 10); none is left after a complete liquidation
 * (section 733; irs-pub-541-2025::sec::partner-s-gain-or-loss::b02, the
 * example: $14,000 − ($8,000 + $2,000) = $4,000).
 */
export function basisAfterDistribution(lines: Form7217PartI, liquidating: boolean): number {
  return liquidating ? 0 : atLeast(0, lines.line9 - lines.line10);
}

/* One date's form: Part I, column (e), and why the computed lines cannot be figured (section 751(b)). */
export interface Form7217Figures {
  partI: Form7217PartI;
  allocation: AllocationOutcome;
  /* Set when part of the distribution is a sale or exchange under section 751(b): lines 6 to 10 and column (e) are a gap. */
  section751bGap?: string;
  /* Set when an earlier date's section 751(b) exchange decides this line 4: line 4 and every line after it are a gap. */
  basisGap?: string;
  /* Money stated before this date (moneyBefore) above the basis then: a gain at that time, as line 7 is. */
  earlierGain: number;
}

const SECTION_751B =
  "part of the distribution is a sale or exchange under section 751(b): the income, gain or loss and the bases come from the attached statement's calculation (irs-7217-inst-2025::sec::line-2::b01, Regulations section 1.751-1(b)(5)), which the engine does not make.";

/*
 * Line 5b: the value of the marketable securities treated as money: each one's
 * fair market value (Part II column (d)) less its section 731(c)(3)(B)
 * reduction, not below zero.
 *
 * DECISION (2026-11-28, by the author, 7217-1): revised the same day. line 5b is the
 * value less the reduction. The form: "Fair market value of marketable
 * securities (as defined in section 731(c)) received in the distribution", and
 * its line: "Enter the fair market value of the marketable securities ... The
 * partnership will report this information to you on your Schedule K-1 (Form
 * 1065), box 19, code A" (irs-7217-inst-2025::sec::line-5b::b01). The K-1
 * instructions: code A reports them "at their FMVs on the date of distribution
 * reduced (but not below zero) by the reduction amount in section 731(c)(3)(B)"
 * (irs-1065k1-inst-2025::sec::box-19-distributions::b01), and Pub. 541: "The
 * amount treated as money is the security's FMV when distributed, reduced"
 * (irs-pub-541-2025::sec::partner-s-gain-or-loss::b02). The engine takes the
 * reduced value, because line 5b's own instruction sends the amount to code A
 * and line 7 is the "Gain recognized", which the full value would overstate
 * (the form's arithmetic wins over a sentence that breaks it).
 */
export function securitiesValueOf(distribution: PropertyDistributionFactValue): number {
  return sum(
    ...distribution.properties
      .filter((property) => property.kind === "marketable_security")
      .map((property) =>
        atLeast(0, property.fairMarketValue - (property.section731cReduction ?? 0)),
      ),
  );
}

/* One date's form from the fact and the basis before it. */
export function form7217Figures(
  distribution: PropertyDistributionFactValue,
  basisBefore: number,
): Form7217Figures {
  const partI = form7217PartI({
    liquidating: distribution.completeLiquidation,
    partnershipBasisTotal: sum(
      ...distribution.properties.map((property) => roundDollars(property.partnershipBasis)),
    ),
    basisBefore,
    money: distribution.money ?? 0,
    securitiesValue: securitiesValueOf(distribution),
    section737Gain: distribution.section737Gain ?? 0,
  });
  return {
    partI,
    allocation: allocateBasis(partI.line10, distribution.properties),
    section751bGap: distribution.section751bSale ? SECTION_751B : undefined,
    earlierGain: 0,
  };
}

const afterSection751b = (date: string) =>
  `line 4 is the basis left by the distribution of ${date}, part of which was a sale or exchange under section 751(b): the basis after it comes from that statement's calculation (irs-7217-inst-2025::sec::line-2::b01; 26 U.S.C. 732(e), 26 CFR 1.751-1(b)), which the engine does not make.`;

/*
 * The forms of one partnership in date order: the first takes the basis
 * before any distribution, each later one the basis the one before it left,
 * less the money stated as paid between them (moneyBefore). After a date
 * with a section 751(b) exchange, the basis it left is that calculation's,
 * so every later date carries the gap.
 */
export function form7217Chain(
  basisBefore: number,
  distributions: ReadonlyArray<PropertyDistributionFactValue>,
): Form7217Figures[] {
  const figures: Form7217Figures[] = [];
  let basis = basisBefore;
  let basisGap: string | undefined;
  for (const distribution of distributions) {
    const moneyBefore = roundDollars(distribution.moneyBefore ?? 0);
    const form = form7217Figures(distribution, atLeast(0, basis - moneyBefore));
    figures.push({ ...form, basisGap, earlierGain: atLeast(0, moneyBefore - basis) });
    basis = basisAfterDistribution(form.partI, distribution.completeLiquidation);
    if (distribution.section751bSale) basisGap ??= afterSection751b(distribution.date);
  }
  return figures;
}
