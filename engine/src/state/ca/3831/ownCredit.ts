/*
 * FTB 3831 Question A, Worksheet 1 and line 1: the credit the taxpayer's own
 * business generates, from the stated business (pure). Lines 2 to 6 are in
 * creditUsed.ts.
 */

import type { CaHomelessHiringIndividual } from "../../../facts/index.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { HomelessHiringBusiness } from "./filingInfo.js";
import { creditForHours, MIN_QUALIFYING_HOURLY_WAGE, worksheetTotal } from "./lines.js";

/* One Worksheet 1 row: columns (a) to (c). */
export interface WorksheetRow {
  individual: string;
  hours: number;
  credit: number;
}

/* Question A, Worksheet 1 and line 1; `line1` is undefined when Question A stops the form or `gap` is set. */
export interface OwnCreditLines {
  lineA: "yes" | "no";
  rows: WorksheetRow[];
  line1?: number;
  gap?: Unsupported;
}

/*
 * HHTC certificates expire one year after issuance (R&TC 17053.80(c)(4);
 * ca-3831-form-2025::sec::d-hhtc-certificate::b01). For tax year 2025:
 * - Issued on or before 2024-01-01: expired on or before 2025-01-01 (no 2025 hours qualify).
 * - Issued 2024-01-02 through 2024-12-31: expires during 2025 (only pre-expiration hours qualify).
 * - Issued 2025-01-01 through 2025-12-31: unexpired throughout 2025.
 * - Issued after 2025-12-31: not certified during 2025.
 */
const CERT_EXPIRED_BEFORE_YEAR = "2024-01-01";
const CERT_EXPIRES_IN_YEAR_END = "2024-12-31";
const TAX_YEAR_END = "2025-12-31";

const CERTIFICATE_EXPIRED_MID_YEAR = unsupported(
  "An eligible individual's 2024 HHTC certificate expired one year after issuance during 2025 (R&TC 17053.80(b)(4)(B), (c)(4); ca-3831-form-2025::sec::d-hhtc-certificate::b01), and pre-expiration hours (hoursWorkedWhileCertified) are not stated; the engine cannot separate qualifying hours from post-expiration hours.",
);

const qualifiesAsIndividual = (each: CaHomelessHiringIndividual): boolean => {
  if (!each.tentativeCreditReservation) return false;
  if (each.hasHhtcCertificate === false) return false;
  if (each.wagesSubjectToUicWithholding === false) return false;
  if (each.hourlyWage !== undefined && each.hourlyWage < MIN_QUALIFYING_HOURLY_WAGE) return false;
  if (
    each.certificateIssuedDate !== undefined &&
    (each.certificateIssuedDate <= CERT_EXPIRED_BEFORE_YEAR ||
      each.certificateIssuedDate > TAX_YEAR_END)
  ) {
    return false;
  }
  if (
    each.hoursWorkedWhileCertified !== undefined &&
    Math.min(each.hoursWorked, each.hoursWorkedWhileCertified) <= 0
  ) {
    return false;
  }
  return true;
};

/*
 * The individuals claimed: "Only claim a credit for an eligible individual
 * for whom you obtained a tentative credit reservation"
 * (ca-3831-form-2025::sec::question-a::b01); "All eligible individuals listed
 * in this worksheet must have a tentative credit reservation" (Worksheet 1).
 * Also excludes individuals who fail the 120% California minimum wage floor
 * ($19.80/hr in 2025), Division 6 UIC withholding (R&TC 17053.80(b)(3), (b)(8)),
 * or HHTC certification / expiration rules (R&TC 17053.80(b)(4)(B), (c)(4)).
 */
export const claimedIndividuals = (
  individuals: readonly CaHomelessHiringIndividual[],
): CaHomelessHiringIndividual[] => individuals.filter(qualifiesAsIndividual);

/*
 * Question A: "Did the business receive a tentative credit reservation for
 * each claimed eligible individual? ... If no, stop" (the form). Each claimed
 * individual has one, so the answer is "Yes" with at least one, and "No"
 * when the business has none (or is not a qualified taxpayer under R&TC
 * 17053.80(b)(3), (b)(8)): the form stops and line 1 is blank. Worksheet 1
 * lists each claimed individual with the chart's credit for the qualifying
 * hours ("based on the actual hours worked in the taxable year", ::line-1::b01,
 * limited to pre-expiration hours when a 2024 certificate expired in 2025),
 * and line 1 is Worksheet 1 line 2.
 *
 * DECISION (2026-11-28, by the author, 3831-2): the $30,000 limit covers
 * line 1 only, not the K-1 credits of line 2.
 * - R&TC 17053.80(a)(1): a credit "not to exceed thirty thousand dollars
 *   ($30,000) per taxpayer per taxable year" (ca-rtc-2025::sec::s17053.80::a-1).
 * - The form: line 1 "is limited to $30,000", line 4 "Add line 1 through line
 *   3" (ca-3831-form-2025::sec::face-part-i::b01); the chart: "up to $30,000
 *   per qualified taxpayer" (::credit-amount::b01), the employer.
 * The form's arithmetic wins: a K-1 credit was limited at the entity that
 * employed the individuals, so line 2 adds in full.
 */
export function ownCreditLines(business: HomelessHiringBusiness): OwnCreditLines {
  if (
    business.paysAtLeast120PercentMinimumWage === false ||
    business.wagesSubjectToUicWithholding === false
  ) {
    return { lineA: "no", rows: [] };
  }
  const claimed = claimedIndividuals(business.eligibleIndividuals);
  if (claimed.length === 0) return { lineA: "no", rows: [] };
  const hasUnsplitMidYearExpiry = claimed.some(
    (each) =>
      each.certificateIssuedDate !== undefined &&
      each.certificateIssuedDate > CERT_EXPIRED_BEFORE_YEAR &&
      each.certificateIssuedDate <= CERT_EXPIRES_IN_YEAR_END &&
      each.hoursWorkedWhileCertified === undefined &&
      each.hoursWorked > 0,
  );
  if (hasUnsplitMidYearExpiry) {
    return { lineA: "yes", rows: [], gap: CERTIFICATE_EXPIRED_MID_YEAR };
  }
  const rows = claimed.map((each) => {
    const hours =
      each.hoursWorkedWhileCertified === undefined
        ? each.hoursWorked
        : Math.min(each.hoursWorked, each.hoursWorkedWhileCertified);
    return {
      individual: each.name,
      hours,
      credit: creditForHours(hours),
    };
  });
  return { lineA: "yes", rows, line1: worksheetTotal(rows.map((row) => row.credit)) };
}
