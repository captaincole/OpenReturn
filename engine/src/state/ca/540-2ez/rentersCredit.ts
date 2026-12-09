/*
 * Line 19, the nonrefundable renter's credit: the Nonrefundable Renter's
 * Credit Qualification Record, questions 1 to 11
 * (ca-540-2ez-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b02
 * to b05). The answers are in the record fact (facts/kinds/caRentersCredit.ts);
 * the engine answers questions 1, 2, 4 and 8.
 */

import type { CaRentersCreditFactValue } from "../../../facts/index.js";
import type { TwoEZFilingStatus } from "./lines.js";

/* Question 2: "$53,994 or less if single; or $107,988 or less if married/RDP filing jointly, head of household, or qualifying surviving spouse/RDP" (::b03). */
export const RENTERS_CREDIT_AGI_LIMIT_SINGLE = 53_994;
export const RENTERS_CREDIT_AGI_LIMIT_OTHER = 107_988;

/* Question 11: "Single, enter $60 ... Head of household or qualifying surviving spouse/RDP, enter $120 ... Married/RDP filing jointly, enter $120" (::b05). */
export const RENTERS_CREDIT_SINGLE = 60;
export const RENTERS_CREDIT_OTHER = 120;

export interface RentersCreditInputs {
  status: TwoEZFilingStatus;
  /* Question 1. */
  fullYearResident: boolean;
  /* Question 2: Form 540 2EZ line 16. */
  line16: number;
  /* Question 4: someone can claim the taxpayer (or the spouse) as a dependent. */
  claimable: boolean;
  record: CaRentersCreditFactValue | undefined;
}

export type RentersCreditOutcome = number | "none" | "waiting";

const agiLimit = (status: TwoEZFilingStatus) =>
  status === "single" ? RENTERS_CREDIT_AGI_LIMIT_SINGLE : RENTERS_CREDIT_AGI_LIMIT_OTHER;

/* Questions 1 to 6: "Stop here" on any answer that rules the credit out. */
function firstQuestions(inputs: RentersCreditInputs): RentersCreditOutcome | undefined {
  if (!inputs.fullYearResident || inputs.line16 > agiLimit(inputs.status)) return "none";
  const { record } = inputs;
  if (record === undefined) return "waiting";
  if (!record.paidRentHalfYear) return "none";
  if (inputs.claimable) {
    if (record.livedWithClaimerHalfYear === undefined) return "waiting";
    if (record.livedWithClaimerHalfYear) return "none";
  }
  if (record.exemptPropertyHalfYear === undefined) return "waiting";
  return record.exemptPropertyHalfYear ? "none" : undefined;
}

/*
 * Questions 7 to 10: the homeowner's property tax exemption. A non-joint filer
 * who claimed it stops at question 7. A joint return stops when both spouses
 * claimed it; when one spouse claimed it (or a non-joint filer's spouse claimed
 * it, e.g. married filing as Head of Household under the 6-month rule),
 * question 10 asks whether they kept separate residences all year (R&TC
 * § 17053.5(d)). A joint return with separate residences gets $60; a non-joint
 * filer with separate residences gets their full credit.
 */
function homeownersExemption(inputs: RentersCreditInputs): RentersCreditOutcome {
  const claimant = inputs.record?.homeownersExemption;
  if (claimant === undefined) return "waiting";
  const joint = inputs.status === "married_filing_jointly";
  const full = inputs.status === "single" ? RENTERS_CREDIT_SINGLE : RENTERS_CREDIT_OTHER;
  if (claimant === "none") return full;
  if (claimant === "both") return "none";
  if (!joint && claimant === "taxpayer") return "none";
  const separate = inputs.record?.separateResidencesAllYear;
  if (separate === undefined) return "waiting";
  if (!separate) return "none";
  return joint ? RENTERS_CREDIT_SINGLE : full;
}

/*
 * The record holds every answer its questions reach: Cade asks the record again
 * while one is missing. The income test is left out: the resolver does not know
 * line 16, so a record above the limit is asked in full.
 */
export function rentersRecordComplete(
  record: CaRentersCreditFactValue | undefined,
  joint: boolean,
  claimable: boolean,
): boolean {
  if (record === undefined) return false;
  if (!record.paidRentHalfYear) return true;
  if (claimable) {
    if (record.livedWithClaimerHalfYear === undefined) return false;
    if (record.livedWithClaimerHalfYear) return true;
  }
  if (record.exemptPropertyHalfYear === undefined) return false;
  if (record.exemptPropertyHalfYear) return true;
  if (record.homeownersExemption === undefined) return false;
  const needsSeparate =
    record.homeownersExemption === "spouse" || (joint && record.homeownersExemption === "taxpayer");
  return !(needsSeparate && record.separateResidencesAllYear === undefined);
}

/* The credit, "none", or "waiting" while an answer the record needs is missing. */
export function rentersCredit(inputs: RentersCreditInputs): RentersCreditOutcome {
  return firstQuestions(inputs) ?? homeownersExemption(inputs);
}
