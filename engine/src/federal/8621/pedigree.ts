/*
 * Whether section 1291 reaches a fund that has a QEF or a mark-to-market
 * election. Section 1291 does not apply to a fund that "is a qualified
 * electing fund with respect to the taxpayer for each of its taxable years
 * ... for which such company is a passive foreign investment company, and ...
 * which includes any portion of the taxpayer's holding period"
 * (usc-26-2025::sec::s1291::d-1). A QEF that fails that test is an
 * unpedigreed QEF (cfr-26-2025::sec::s1.1291-9::j-2-iii) and a section 1291
 * fund (irs-8621-inst-2025::sec::section-1291-fund::b01); the same test
 * decides the first year of a mark-to-market election
 * (usc-26-2025::sec::s1296::j-1).
 */

import type { PficFundFactValue } from "../../facts/index.js";
import { TAX_YEAR } from "./line15.js";

/* The first PFIC year of the holding period: the stated year, never before the holding period. */
export function firstPficYearOf(fund: PficFundFactValue, holdingStart: Date): number {
  const start = holdingStart.getUTCFullYear();
  return Math.max(start, fund.section1291?.firstPficYear ?? start);
}

/* Whether the fund was a PFIC in a tax year of the holding period before 2025. */
export const pficBeforeThisYear = (fund: PficFundFactValue, holdingStart: Date): boolean =>
  firstPficYearOf(fund, holdingStart) < TAX_YEAR;

/* The first year a QEF election was in effect: stated, or 2025 with Election A this year. */
export const qefFirstYearOf = (fund: PficFundFactValue): number | undefined =>
  fund.qefFirstYear ?? (fund.elections?.qef === true ? TAX_YEAR : undefined);

/*
 * Whether the fund was a QEF for every PFIC year of the holding period:
 * true, false, or undefined when the first QEF year is not stated.
 */
export function qefForEveryPficYear(
  fund: PficFundFactValue,
  holdingStart: Date,
): boolean | undefined {
  if (!pficBeforeThisYear(fund, holdingStart)) return true;
  const qefFirst = qefFirstYearOf(fund);
  return qefFirst === undefined ? undefined : qefFirst <= firstPficYearOf(fund, holdingStart);
}

/*
 * Elections D and E purge the years before the QEF election: "After the
 * deemed sale, the PFIC becomes a pedigreed QEF"
 * (irs-8621-inst-2025::sec::special-rules-3::b01; cfr-26-2025::sec::s1.1291-9::j-2-iii, (C)).
 */
const purged = (fund: PficFundFactValue) =>
  fund.elections?.deemedSale === true || fund.elections?.deemedDividend === true;

/*
 * A sale or a distribution that section 1291 would tax (one not paid out of
 * earnings included under section 1293, qefDistributions.ts): the first QEF
 * year matters only then.
 */
const hasSection1291Event = (fund: PficFundFactValue, distributesUntaxed: boolean) =>
  distributesUntaxed ||
  fund.disposition !== undefined ||
  (fund.section1291?.distributions ?? []).length > 0;

const NO_QEF_FIRST_YEAR =
  "The fund is a QEF held before 2025, with a sale or a distribution, and the fact does not state the first tax year the QEF election was in effect (qefFirstYear): a QEF that was not a QEF for every PFIC year of the holding period is a section 1291 fund for its sales and distributions (Regulations section 1.1291-9(j)(2)(iii)).";

/* Whether a QEF is unpedigreed, or why that cannot be told. False for every other regime. */
export function unpedigreedQef(
  fund: PficFundFactValue,
  holdingStart: Date,
  distributesUntaxed: boolean,
): boolean | string {
  if (fund.regime !== "qef" || purged(fund)) return false;
  const every = qefForEveryPficYear(fund, holdingStart);
  if (every !== undefined) return !every;
  return hasSection1291Event(fund, distributesUntaxed) ? NO_QEF_FIRST_YEAR : false;
}
