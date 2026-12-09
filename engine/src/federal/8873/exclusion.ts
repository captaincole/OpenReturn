/*
 * Form 8873 Part IV, the exclusion (irs-8873-face-2025::sec::face-part-iv::b01,
 * b02; irs-8873-inst-2025::sec::line-45::b01, line-50::b01, line-52::b01).
 * Every amount is whole dollars; line 46 is in thousandths (lines.ts).
 */

import type { EtiAlternativeLine } from "../../facts/kinds/extraterritorialIncome.js";
import { roundDollars, sum } from "../../money.js";
import {
  FOREIGN_SALE_AND_LEASING_RATE,
  FOREIGN_TRADE_INCOME_RATE,
  RECEIPTS_METHOD_CAP_FACTOR,
  RECEIPTS_METHOD_RATE,
  thousandthsOf,
  timesThousandths,
  type PartIIILines,
  type PartIILines,
} from "./lines.js";

export interface PartIVLines {
  line37: number;
  line38: number;
  line39: number;
  line40: number;
  line41: number;
  line42: number;
  /* Lines 43 and 44: blank with no foreign sale and leasing income (line 21 blank). */
  line43?: number;
  line44?: number;
  line45: number;
  /* Lines 46–51: "If you do not have a reduction ... skip lines 46 through 51". Line 46 in thousandths. */
  line46?: number;
  line47?: number;
  line48?: number;
  line49?: number;
  line50?: number;
  line51?: number;
  /* Blank when line 51 is 0 or less: "stop here. You do not qualify for the exclusion". */
  line52?: number;
  /* Line 44 equals line 45: the foreign sale and leasing income method (lines 5b, 5c(1), 46 and 47). */
  leasingMethod: boolean;
}

/* The five method lines of line 45, each undefined when its part is not figured. */
export type MethodLines = Partial<Record<EtiAlternativeLine, number>>;

export interface PartIVAmounts {
  alternativeLine?: EtiAlternativeLine;
  reduction?: number;
  /* Combined Schedule A (Form 5713) international boycott factor when the return has a boycott agreement. */
  boycottFactor?: number;
}

const AMBIGUOUS_BOYCOTT_REDUCTION = (boycott: number, stated: number) =>
  `Form 8873 states a line 50 boycott/bribes reduction of $${stated} alongside a Schedule A/C (Form 5713) international boycott reduction of $${boycott} (irs-5713-schc-form-2025::sec::face-page-2::b01); the engine cannot tell whether the stated amount already includes the boycott reduction or represents only illegal bribes or kickbacks.`;

/* Lines 37–44 (face-part-iv::b01). */
function methodBase(part2: PartIILines) {
  const line37 = part2.line20;
  const line38 = roundDollars(line37 * FOREIGN_TRADE_INCOME_RATE);
  const line39 = part2.line15;
  const line40 = roundDollars(line39 * RECEIPTS_METHOD_RATE);
  const line41 = line38 * RECEIPTS_METHOD_CAP_FACTOR;
  const line42 = Math.min(line40, line41);
  const line43 = part2.line21;
  const line44 =
    line43 === undefined ? undefined : roundDollars(line43 * FOREIGN_SALE_AND_LEASING_RATE);
  return { line37, line38, line39, line40, line41, line42, line43, line44 };
}

/*
 * Line 45: "Enter the greatest of lines 33, 36, 38, 42, or 44". "Under the
 * alternative computation, however, you may instead choose to enter on line 45
 * the amount from any of those five lines" (line-45::b01). Part III's lines 33
 * and 36 count only when Part III reached them. A chosen line that is not
 * figured returns a reason.
 */
export function line45Of(methods: MethodLines, alternative?: EtiAlternativeLine): number | string {
  if (alternative !== undefined) {
    const chosen = methods[alternative];
    return (
      chosen ??
      `The alternative computation enters line ${alternative} on line 45 (irs-8873-inst-2025::sec::line-45::b01), and this Form 8873 does not figure line ${alternative}.`
    );
  }
  const figured = Object.values(methods).filter((value) => value !== undefined);
  return Math.max(...figured);
}

/*
 * Lines 46–52 with a line 50 reduction (face-part-iv::b01, b02). Line 46
 * divides line 45 by line 43 when line 44 equals line 45, otherwise by line
 * 37; line 47 takes line 19 of the same column. Line 52 is line 51 less line 48.
 */
function withReduction(
  base: ReturnType<typeof methodBase>,
  part2: PartIILines,
  line45: number,
  reduction: number,
) {
  const leasingMethod = base.line44 === line45;
  const line46 = thousandthsOf(line45, leasingMethod ? sum(base.line43) : base.line37);
  const line47 = sum(leasingMethod ? part2.line19b : part2.line19a);
  const line48 = timesThousandths(line47, line46);
  const line49 = line45 + line48;
  const line50 = roundDollars(reduction);
  const line51 = line49 - line50;
  const line52 = line51 > 0 ? line51 - line48 : undefined;
  return { line46, line47, line48, line49, line50, line51, line52 };
}

/* Part IV, or why line 45 cannot be figured. Line 20 above 0 is the caller's test. */
export function partIVLines(
  part2: PartIILines,
  part3: PartIIILines | undefined,
  amounts: PartIVAmounts,
): PartIVLines | string {
  const base = methodBase(part2);
  const methods: MethodLines = {
    33: part3?.line33,
    36: part3?.line36,
    38: base.line38,
    42: base.line42,
    44: base.line44,
  };
  const line45 = line45Of(methods, amounts.alternativeLine);
  if (typeof line45 === "string") return line45;
  const leasingMethod = base.line44 === line45;
  const statedReduction = roundDollars(amounts.reduction) ?? 0;
  if (amounts.boycottFactor === undefined) {
    if (statedReduction <= 0) return { ...base, line45, line52: line45, leasingMethod };
    return {
      ...base,
      line45,
      leasingMethod,
      ...withReduction(base, part2, line45, statedReduction),
    };
  }
  const line46 = thousandthsOf(line45, leasingMethod ? sum(base.line43) : base.line37);
  const line47 = sum(leasingMethod ? part2.line19b : part2.line19a);
  const line48 = timesThousandths(line47, line46);
  const line49 = line45 + line48;
  const boycottReduction = roundDollars(line49 * amounts.boycottFactor);
  if (boycottReduction > 0 && statedReduction > 0) {
    return AMBIGUOUS_BOYCOTT_REDUCTION(boycottReduction, statedReduction);
  }
  const line50 = boycottReduction > 0 ? boycottReduction : statedReduction;
  const line51 = line49 - line50;
  const line52 = line51 > 0 ? line51 - line48 : undefined;
  return { ...base, line45, leasingMethod, line46, line47, line48, line49, line50, line51, line52 };
}

/* What line 52 puts on the schedule: the exclusion above 0 (QUESTIONS.md, a line 52 below 0). */
export function exclusionAmount(part4: PartIVLines | undefined): number {
  const line52 = part4?.line52;
  return line52 !== undefined && line52 > 0 ? line52 : 0;
}
