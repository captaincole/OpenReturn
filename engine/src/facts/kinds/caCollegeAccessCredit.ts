/*
 * FTB 3592, the College Access Tax Credit: "For taxable years beginning on and
 * after January 1, 2017, and before January 1, 2028", 50% of a contribution to
 * the College Access Tax Credit Fund, "allocated and certified by the CEFA"
 * (ca-3592-form-2025::sec::b-description::b01). The taxpayer "must have
 * received a certificate from the CEFA documenting the amount of the
 * contribution and the credit amount" (::c-qualifications::b01). The
 * certificate is a letter, not an FTB form, so its amounts are stated answers.
 *
 * Four inputs: the CEFA certificate (lines 1a and 1b), one fact per entity
 * that passed a credit through on a Schedule K-1 (100S, 541, 565 or 568) (line
 * 2), last year's carryover (line 4), and the part of the federal cash gifts
 * that is the contribution the credit is figured on (Schedule CA (540) line 11
 * column B). The California K-1 itself is not in the engine: the credit is
 * stated as the K-1 prints it.
 */

type FactRow = { key: string; value: unknown; category: string };

/* Lines 1a and 1b: the CEFA certificate for 2025 (ca-3592-form-2025::sec::line-1a-credit-amount-issued-by-california-educational-facilities-authority-cefa::b01). */
export interface CaCollegeAccessCertificateFactValue {
  /* "the credit amount for the current year as allocated by CEFA", as the certificate prints it. */
  credit: number;
  /* Line 1b, "Credit certificate number" (the form). */
  certificateNumber: string;
  /*
   * The contribution was made by a single member LLC that is disregarded for
   * tax purposes. The credit's use is then limited to the tax on that LLC's
   * income (ca-3592-form-2025::sec::d-limitations::b01), which the engine does
   * not figure. Absent: the taxpayer contributed directly.
   */
  throughDisregardedSmllc?: boolean;
}

/* The kind of number that identifies a pass-through entity on the form's credit owner line. */
export type CaCreditEntityIdType = "fein" | "ca_corporation_number" | "sos_file_number";

/* Line 2: one entity's pass-through credit (ca-3592-form-2025::sec::line-2-pass-through-college-access-tax-credit::b01). */
export interface CaCollegeAccessPassThroughFactValue {
  /* The entity's name, for the schedule the line asks for. */
  entityName: string;
  /* Which number entityId is: FEIN, California corporation number or Secretary of State file number. */
  entityIdType: CaCreditEntityIdType;
  /* The entity's identification number. */
  entityId: string;
  /* The credit as the Schedule K-1 (100S, 541, 565 or 568) reports it. */
  credit: number;
  /* The credit came through a disregarded single member LLC (the same limit as the certificate). */
  throughDisregardedSmllc?: boolean;
}

export interface CaCollegeAccessPassThroughFact {
  key: string;
  value: CaCollegeAccessPassThroughFactValue;
}

export const CA_COLLEGE_ACCESS_KEYS = {
  /* Lines 1a and 1b: a CaCollegeAccessCertificateFactValue. Absent: no certificate of the taxpayer's own. */
  certificate: "ca_college_access.certificate",
  /*
   * Line 4: "Credit carryover from prior year(s)" (the form), last year's FTB
   * 3592 line 7, the part still inside its carryover period ("up to six
   * years", ca-3592-form-2025::sec::f-carryover::b01). A number; 0 when none.
   */
  carryover: "prior_year.ca_college_access_credit_carryover",
  /*
   * Schedule CA (540) line 11 column B: the part of the federal cash gifts
   * (`charitable.cash`, Schedule A line 11) that is a contribution to the
   * College Access Tax Credit Fund on which this year's credit is figured
   * (ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01).
   * A number; 0 when none was deducted.
   */
  federalCashGiftDeducted: "ca_college_access.federal_cash_gift_deducted",
} as const;

const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_college_access_pass_through.";

export function makeCaCollegeAccessPassThroughFactKey(entitySlug: string): string {
  return `${PASS_THROUGH_PREFIX}${entitySlug}`;
}

export function isCaCollegeAccessPassThroughFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PASS_THROUGH_PREFIX && parts[1] !== "";
}

/* Every pass-through credit fact, in the order recorded. */
export function getCaCollegeAccessPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaCollegeAccessPassThroughFact[] {
  return facts
    .filter(
      (row) =>
        row.category === PASS_THROUGH_CATEGORY && isCaCollegeAccessPassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaCollegeAccessPassThroughFactValue }));
}
