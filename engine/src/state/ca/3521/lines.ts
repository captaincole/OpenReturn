/*
 * FTB 3521, Low-Income Housing Credit: the arithmetic, pure. Written by hand
 * from ca-3521-face-2025 and ca-3521-inst-2025; neither publishes an example
 * with numbers (QUESTIONS.md). Amounts are whole dollars; a percentage is held
 * in ten-thousandths (900 is 9%, 8333 is 83.33%).
 */

import type { CaHousingAllocation, LowIncomeFractions } from "../../../facts/index.js";
import {
  lowIncomeFraction,
  TEN_THOUSANDTHS,
  tenThousandthsOf,
  timesDecimal,
} from "../../../federal/8609-a/lines.js";
import { atLeast, roundDollars, sum } from "../../../money.js";

/* "Use credit code 172 when you claim this credit" (ca-3521-inst-2025::sec::part-ii-carryover-computation::b01). */
export const LOW_INCOME_HOUSING_CREDIT_CODE = "172";
/* The Credit Table's name for code 172 (ca-540-sched-p-inst-2025::sec::credit-table::b02). */
export const LOW_INCOME_HOUSING_CREDIT_NAME = "Low-Income Housing";

/*
 * Line 10, "Corporations only ... If you are not a corporation, enter -0-",
 * and line 12b, "If you are not a corporation, enter -0-" (the face,
 * ca-3521-face-2025::sec::face-part-i::b02, ::face-part-ii::b01). The engine
 * figures individual returns only.
 */
export const ALLOCATED_OR_ASSIGNED_BY_AN_INDIVIDUAL = 0;

/* Part III has two building columns, (a) and (b); "Use additional sheets if necessary" (::face-part-iii::b01). */
export const PART_III_COLUMNS = 2;

/* "California uses a 4-year period instead of the 10-year period" (ca-3521-inst-2025::sec::b-ca-and-federal-differences::b06). */
export const CREDIT_PERIOD_YEARS = 4;
const FIRST_YEARS = 3;

/* A percentage in ten-thousandths: 30% is 3000. */
const percent = (whole: number) => whole * 100;

/*
 * General Information B, item 2 (ca-3521-inst-2025::sec::b-ca-and-federal-differences::b04
 * to ::b06): each allocation's percentage for the first three years ("treasury"
 * is the percentage prescribed by the Secretary of the Treasury), and for the
 * 4th year either a fixed percentage or the difference between a total and
 * the sum of the first three years.
 */
const APPLICABLE_PERCENTAGES: Record<
  CaHousingAllocation,
  { firstYears: number | "treasury"; fourthYear: { fixed: number } | { totalOfFour: number } }
> = {
  // "the difference between 30% and the sum of the applicable percentages for the first three years" (::b04).
  new_not_federally_subsidized: {
    firstYears: "treasury",
    fourthYear: { totalOfFour: percent(30) },
  },
  // "9% of the qualified basis ... For the 4th year, 3%" (::b04).
  federally_subsidized_2020: { firstYears: percent(9), fourthYear: { fixed: percent(3) } },
  // "the difference between 13% and the sum of the applicable percentages for the first three years" (::b04).
  federally_subsidized_or_at_risk: {
    firstYears: "treasury",
    fourthYear: { totalOfFour: percent(13) },
  },
  // "30% of the qualified basis ... For the 4th year, 5%" (::b05).
  substantial_rehabilitation_2001: { firstYears: percent(30), fourthYear: { fixed: percent(5) } },
  // "20% of the qualified basis ... For the 4th year, 15%" (::b06).
  farmworker_federally_subsidized: { firstYears: percent(20), fourthYear: { fixed: percent(15) } },
};

/* Whether the allocation's first three years use the Treasury percentage, so the fact must state it. */
export const usesTreasuryPercentage = (allocation: CaHousingAllocation) =>
  APPLICABLE_PERCENTAGES[allocation].firstYears === "treasury";

/*
 * Line 19, the applicable percentage for 2025's year of the credit period,
 * in ten-thousandths; undefined when a Treasury percentage is needed and not
 * given. The Treasury percentage is a decimal kept to 4 places.
 */
export function applicablePercentageOf(
  allocation: CaHousingAllocation,
  creditYear: number,
  treasuryPercentage?: number,
): number | undefined {
  const rule = APPLICABLE_PERCENTAGES[allocation];
  const treasury =
    treasuryPercentage === undefined ? undefined : tenThousandthsOf(treasuryPercentage);
  const firstYears = rule.firstYears === "treasury" ? treasury : rule.firstYears;
  if (firstYears === undefined) return undefined;
  if (creditYear <= FIRST_YEARS) return firstYears;
  if ("fixed" in rule.fourthYear) return rule.fourthYear.fixed;
  return atLeast(0, rule.fourthYear.totalOfFour - FIRST_YEARS * firstYears);
}

/*
 * Line 17: "This is the smaller of ... the 'unit percentage' ... the 'floor
 * space percentage'. Low-income units are units occupied by qualifying
 * tenants, while residential rental units are all units, whether or not
 * occupied" (ca-3521-inst-2025::sec::part-iii-basis-recomputations::b01), at
 * the close of the year, in ten-thousandths (the DECISION over
 * tenThousandthsOf in federal/8609-a/lines.ts: 4 places, rounded).
 */
export const lowIncomePortionOf = (yearEnd: LowIncomeFractions): number =>
  tenThousandthsOf(lowIncomeFraction(yearEnd));

/* Part III lines 16 to 20 of one building. */
export interface PartIIIColumn {
  line16: number;
  /* Ten-thousandths. */
  line17: number;
  line18: number;
  /* Ten-thousandths. */
  line19: number;
  line20: number;
}

/*
 * Line 18: "Multiply line 16 by line 17"; line 20: "Multiply line 18 by line
 * 19" (ca-3521-face-2025::sec::face-part-iii::b01). Each multiplies by the
 * printed percentage and rounds to the nearest dollar.
 */
export function partIIIColumnOf(
  eligibleBasis: number,
  lowIncomePortion: number,
  applicablePercentage: number,
): PartIIIColumn {
  const line16 = roundDollars(atLeast(0, eligibleBasis));
  const line18 = timesDecimal(line16, lowIncomePortion);
  return {
    line16,
    line17: lowIncomePortion,
    line18,
    line19: applicablePercentage,
    line20: timesDecimal(line18, applicablePercentage),
  };
}

/*
 * One building's share of line 2: "The available credit is the smaller of:
 * The amount designated on form CTCAC 3521A. The amount computed in Part III,
 * line 20. For taxable years beginning on or after January 1, 2023, the
 * amount stated in the taxpayer certification"
 * (ca-3521-inst-2025::sec::part-i-available-credit::b01), each building
 * figured on its own ("For housing projects consisting of two or more
 * buildings, figure the credit separately for each building",
 * ca-3521-inst-2025::sec::c-basis::b01). Part III's line 20 counts only for a
 * building whose basis decreased ("Use Part III only if the eligible basis
 * decreased", ::part-iii-basis-recomputations::b01), and never stands alone
 * without a CTCAC 3521A certificate or taxpayer certification
 * (ca-rtc-2025::sec::s17058::b-2-A, ::b-2-C-i). Claiming via taxpayer
 * certification without a CTCAC 3521A certificate requires and is capped by
 * the preliminary-reservation limit (::b-2-C-i;
 * ca-3521-inst-2025::sec::b-ca-and-federal-differences::b02).
 */
export function buildingCreditOf(amounts: {
  certificate?: number;
  taxpayerCertification?: number;
  preliminaryReservationCap?: number;
  line20?: number;
}): number | undefined {
  if (amounts.certificate === undefined && amounts.taxpayerCertification === undefined) {
    return undefined;
  }
  if (
    amounts.certificate === undefined &&
    amounts.taxpayerCertification !== undefined &&
    amounts.preliminaryReservationCap === undefined
  ) {
    return undefined;
  }
  const certified =
    amounts.taxpayerCertification === undefined
      ? undefined
      : amounts.preliminaryReservationCap === undefined
        ? amounts.taxpayerCertification
        : Math.min(amounts.taxpayerCertification, amounts.preliminaryReservationCap);
  const stated = [amounts.certificate, certified, amounts.line20].filter(
    (amount): amount is number => amount !== undefined,
  );
  return roundDollars(atLeast(0, Math.min(...stated)));
}

/* Line 2: the buildings' credits added; blank with no building. */
export const line2Of = (credits: readonly number[]): number | undefined =>
  credits.length === 0 ? undefined : sum(...credits);

/* Line 3 column (d) of one row: its entities' credits, each already whole dollars, added. */
export const columnDOf = (credits: readonly number[]): number | undefined =>
  credits.length === 0 ? undefined : sum(...credits);

/* Line 3: "Add the amounts in column (d)" (the face); blank with no pass-through credit. */
export const line3Of = (columnD: ReadonlyArray<number | undefined>): number | undefined =>
  columnD.every((amount) => amount === undefined) ? undefined : sum(...columnD);

/* Line 4: "Add line 2 and line 3" (the face); a blank line counts 0. */
export const line4Of = (line2: number | undefined, line3: number | undefined): number =>
  sum(line2, line3);

/* Line 6: "Subtract line 5 from line 4" (the face). Line 5 is part of line 4. */
export const line6Of = (line4: number, line5: number): number => atLeast(0, line4 - line5);

/* Line 9: "Add line 6 through line 8" (the face). */
export const line9Of = (line6: number, line7: number, line8: number): number =>
  sum(line6, line7, line8);

/* Line 11: "Subtract line 10 from line 9" (the face). */
export const line11Of = (line9: number, line10: number): number => atLeast(0, line9 - line10);

/*
 * Line 13: "Add line 12a and line 12b, subtract the result from line 11" (the
 * face). The unused credit carries over "until exhausted"
 * (ca-3521-inst-2025::sec::f-carryover::b01).
 */
export const line13Of = (line11: number, line12a: number, line12b: number): number =>
  atLeast(0, line11 - sum(line12a, line12b));

/* A percentage in ten-thousandths as the form prints it: 8333 is "83.33%". */
export const percentText = (tenThousandths: number): string =>
  `${(tenThousandths * 100) / TEN_THOUSANDTHS}%`;

/* The month a building was placed in service, YYYY-MM, as line 14's month/year: "03/2022". */
export function monthYearText(placedInService: string): string {
  const [year, month] = placedInService.split("-");
  return `${month}/${year}`;
}

/* The year of a YYYY-MM month; undefined when it is not one. */
export function yearOfMonth(placedInService: string): number | undefined {
  const [year, month] = placedInService.split("-");
  const yearNumber = Number(year);
  const monthNumber = Number(month);
  const valid =
    year?.length === 4 &&
    month?.length === 2 &&
    Number.isInteger(yearNumber) &&
    Number.isInteger(monthNumber) &&
    monthNumber >= 1 &&
    monthNumber <= 12;
  return valid ? yearNumber : undefined;
}
