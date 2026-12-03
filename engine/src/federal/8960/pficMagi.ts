/*
 * The PFIC parts of Form 8960 that Regulations section 1.1411-10 adds: a
 * QEF's distribution of earnings taxed before (line 6) and the MAGI
 * Worksheet line 3 (line 13). Each fund's amounts come from its Form 8621
 * (federal/8621/fund.ts); a fund's gap reaches the lines through line 6 and
 * line 13 alike.
 */

import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { section1291Amount, section1293Amount, type Form8621Fund } from "../8621/fund.js";
import { qefTotals } from "../8621/qef.js";
import type { Form8960FilingInfo } from "./filingInfo.js";

/* A QEF whose stock has no section 1.1411-10(g) election in effect. */
const qefWithoutElection = (fund: Form8621Fund): boolean =>
  fund.partIII !== undefined && fund.fact.qef?.section1411gElection !== true;

/* The QEF's distributions of the year in whole dollars (Form 8621 line 8b's amount). */
function distributionsOf(fund: Form8621Fund): number {
  const totals = qefTotals(fund.fact.qef ?? {});
  return typeof totals === "string" ? 0 : roundDollars(totals.distributions ?? 0);
}

/* The section 1293(a) inclusions of the year: Form 8621 lines 6c and 7c. */
const inclusionsOf = (fund: Form8621Fund): number => section1293Amount(fund.partIII) ?? 0;

/*
 * The part of a QEF's distributions that comes out of this year's
 * inclusions: "distributions of earnings and profits attributable to amounts
 * that are or have been included in gross income ... under ... section
 * 1293(a) are considered first attributable to those earnings and profits,
 * if any, derived from the current taxable year"
 * (cfr-26-2025::sec::s1.1411-10::c-1-i-A-1).
 */
const currentYearPart = (fund: Form8621Fund): number =>
  Math.min(distributionsOf(fund), inclusionsOf(fund));

/* Whether a QEF without the election distributed more than its inclusions of the year: Form 8960 then asks for the rest. */
export const qefDistributesEarlierEarnings = (funds: Form8621Fund[]): boolean =>
  funds.filter(qefWithoutElection).some((fund) => distributionsOf(fund) > inclusionsOf(fund));

/*
 * Line 6, the QEF part without the election: "a distribution of earnings and
 * profits that is not treated as a dividend for chapter 1 purposes under ...
 * section 1293(c) is a dividend for purposes of section 1411(c)(1)(A)(i) ...
 * if the distribution is attributable to amounts that are or have been
 * included in gross income ... under ... section 1293(a) in a taxable year
 * beginning after December 31, 2012" (::c-1-i-A-1;
 * irs-8960-inst-2025::sec::line-6-adjustments-to-investment-income-for::b04:
 * "you may need to include distributions from a CFC or QEF in NII"). The part
 * out of this year's inclusions, plus the stated part out of earlier ones;
 * undefined while that answer waits.
 */
export function qefEarningsDistributions(info: Form8960FilingInfo): number | undefined {
  const funds = info.form8621Totals?.funds ?? [];
  const current = sum(...funds.filter(qefWithoutElection).map(currentYearPart));
  if (!qefDistributesEarlierEarnings(funds)) return current;
  const earlier = info.qefEarlierInclusionDistributions;
  return earlier === undefined ? undefined : sum(current, roundDollars(earlier));
}

/*
 * One fund's change to AGI (::line-13-modified-adjusted-gross-income-magi::b02;
 * cfr-26-2025::sec::s1.1411-10::e-1-i, ::e-1-iii):
 * - a section 1291 fund: "Increase AGI by the amount of any excess
 *   distributions ... not included in gross income", and of any gain treated
 *   as one. Line 6 holds lines 15e(2) and 15f; only line 16b, the part for
 *   2025 and the years before the fund was a PFIC, is in gross income.
 * - a QEF without the election: "Decrease AGI by the amount of any ... 1293(a)
 *   inclusions", lines 6c and 7c.
 * A QEF with the election and a fund marked to market change nothing.
 */
function fundMagiChange(fund: Form8621Fund): number {
  const qef = qefWithoutElection(fund) ? 0 - inclusionsOf(fund) : 0;
  const partV = fund.partV;
  const excess =
    partV === undefined ? 0 : sum(section1291Amount(partV), -(partV.line16?.line16b ?? 0));
  return sum(qef, excess);
}

/*
 * The MAGI Worksheet line 3, the PFIC part: each fund's change, plus the
 * QEF distributions line 6 adds ("Increase AGI by the amount of any
 * distributions described in section 959(d) or 1293(c) included in your NII
 * as a dividend", ::b02). The gap of a fund; undefined while line 6 waits.
 */
export function pficMagiAdjustment(info: Form8960FilingInfo): number | Unsupported | undefined {
  const totals = info.form8621Totals;
  if (totals === undefined) return 0;
  if (totals.gap !== undefined) return unsupported(totals.gap);
  const distributions = qefEarningsDistributions(info);
  if (distributions === undefined) return undefined;
  return sum(...totals.funds.map(fundMagiChange), distributions);
}

/*
 * Who Must File's MAGI upper bound (mustFile.ts), the part Form 8621's own
 * bound leaves out: the whole of each section 1291 fund's excess
 * distributions and gains, and each QEF's distributions. Each adds at most
 * the amount the MAGI Worksheet adds.
 */
export const pficMagiUpperBound = (funds: Form8621Fund[]): number =>
  sum(
    ...funds.map((fund) =>
      sum(section1291Amount(fund.partV), fund.partIII === undefined ? 0 : distributionsOf(fund)),
    ),
  );
