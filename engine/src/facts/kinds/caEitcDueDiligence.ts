/*
 * FTB 3596, the paid preparer's due diligence checklist for the California
 * EITC. "Only paid preparers have to complete this form"
 * (ca-3596-inst-2025::sec::purpose::b01), so every fact here is the paid
 * preparer's own statement: who the preparer is (Part I line 1) and the
 * preparer's answer to each question (lines 2 to 10). The engine never
 * guesses an answer. A self-prepared return has neither fact and files no
 * FTB 3596. There is no official document behind them: they are stated answers.
 */

export const CA_EITC_DUE_DILIGENCE_KEYS = {
  /*
   * Line 1: the preparer "who determined the taxpayer's eligibility for and
   * the amount of the EITC, even if that preparer is not the signing preparer"
   * (ca-3596-inst-2025::sec::line-1a-and-line-1b::b01). A
   * CaEitcPreparerFactValue.
   */
  preparer: "ca_eitc_due_diligence.preparer",
  /* Lines 2 to 10: the preparer's answers. A CaEitcDueDiligenceFactValue. */
  answers: "ca_eitc_due_diligence.answers",
} as const;

/* Line 1c, "Check one box": the form's five boxes. */
export const CA_PREPARER_LICENSE_TYPES = ["cpa", "ea", "attorney", "ctec", "other"] as const;
export type CaPreparerLicenseType = (typeof CA_PREPARER_LICENSE_TYPES)[number];

export interface CaEitcPreparerFactValue {
  /* Line 1a. */
  name: string;
  /* Line 1b: the PTIN as issued ("P" and 8 digits). */
  ptin: string;
  /* Line 1c's box. */
  licenseType: CaPreparerLicenseType;
  /* Line 1c, "Other (specify)": only with licenseType "other". */
  licenseTypeOther?: string;
  /*
   * Line 1c: "If CPA, Attorney, or Other, enter license, registration, or
   * enrollment state" (ca-3596-inst-2025::sec::line-1c-and-line-1d::b01).
   * Not asked for an EA or a CTEC registrant.
   */
  licenseState?: string;
  /* Line 1d: the license, registration or enrollment number. */
  licenseNumber: string;
}

/*
 * The preparer's answers, true for "Yes" and false for "No". A question the
 * form skips for this return is left out: lines 5a and 5b when line 5 is No,
 * line 8 with no self-employment income, lines 9b and 9c with no qualifying
 * child. The return settles those skips, not this fact.
 */
export interface CaEitcDueDiligenceFactValue {
  /* Line 2: FTB 3514 completed from current information. */
  completedForm3514: boolean;
  /* Line 3: the FTB 3514 worksheet, or the preparer's own with the same information. */
  completedWorksheet: boolean;
  /* Line 4: the knowledge requirement is met. */
  satisfiedKnowledge: boolean;
  /* Line 5: information appeared incorrect, incomplete or inconsistent. */
  informationAppearedIncorrect: boolean;
  /* Line 5a, only when line 5 is Yes: reasonable inquiries were made. */
  madeReasonableInquiries?: boolean;
  /* Line 5b, only when line 5 is Yes: the inquiries were documented at the time. */
  documentedInquiries?: boolean;
  /* Line 6: the record retention requirement is met. */
  satisfiedRecordRetention: boolean;
  /* Line 6's list: the taxpayer's documents the preparer relied on, if any (an empty list for none). */
  documentsReliedOn: string[];
  /* Line 7: the taxpayer was asked whether the documents could be provided in an audit. */
  askedForSubstantiation: boolean;
  /* Line 8, only with self-employment income: questions were asked for a complete Schedule C, F or SE. */
  askedSelfEmploymentQuestions?: boolean;
  /* Line 9a: the taxpayer is eligible for the number of qualifying children claimed (or none). */
  eligibleForChildrenClaimed: boolean;
  /* Line 9b, only with a qualifying child: the child's residency was asked. */
  askedChildResidency?: boolean;
  /*
   * Line 9c, only with a qualifying child: the tiebreaker rules were explained.
   * "not_applicable" when no child claimed is the qualifying child of more
   * than one person (ca-3596-inst-2025::sec::line-9c::b01).
   */
  explainedTiebreakerRules?: boolean | "not_applicable";
  /* Line 10: the preparer certifies the answers. */
  certifiesAnswers: boolean;
}
