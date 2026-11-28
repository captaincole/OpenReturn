/*
 * Form 8867, the paid preparer's due diligence checklist for the EIC, the
 * CTC/ACTC/ODC, the AOTC and head of household filing status. "Only paid tax
 * return preparers should complete this form"
 * (irs-8867-inst-2025::sec::general-instructions::b01), so every fact here is
 * the paid preparer's own statement: who the preparer is (the header) and the
 * preparer's answer to each question (lines 1 to 15). The engine never
 * guesses an answer. A self-prepared return has neither fact and files no
 * Form 8867. There is no official document behind them: they are stated
 * answers.
 */

export const FORM_8867_KEYS = {
  /*
   * The header: "the paid tax return preparer who determined the taxpayer's
   * eligibility ... even if the preparer is not the tax return preparer
   * signing the tax return" (irs-8867-inst-2025::sec::specific-instructions::b01).
   * A Form8867PreparerFactValue. When it is not stated, the header reads the
   * name and PTIN of FTB 3596's preparer (CA_EITC_DUE_DILIGENCE_KEYS.preparer),
   * so a preparer of both returns is stated once.
   */
  preparer: "form_8867.preparer",
  /* Lines 1 to 15: the preparer's answers. A Form8867AnswersFactValue. */
  answers: "form_8867.answers",
} as const;

export interface Form8867PreparerFactValue {
  /* "Preparer's name". */
  name: string;
  /* "Preparer tax identification number": the PTIN as issued ("P" and 8 digits). */
  ptin: string;
}

/*
 * The preparer's answers, true for "Yes" and false for "No". A question the
 * form skips for this return is left out: lines 2 and 7 for a return that
 * claims only head of household filing status, lines 4a and 4b when line 4 is
 * No, line 8 with no Schedule C, the part of each benefit the return does not
 * claim, lines 9b and 9c with no EIC qualifying child, and line 11 with no
 * child for the child tax credit. The return settles those skips, not this fact.
 */
export interface Form8867AnswersFactValue {
  /* Line 1: the return was completed from information for the tax year. */
  usedTaxYearInformation: boolean;
  /* Line 2: the credit worksheets, forms and schedules were completed. */
  completedCreditWorksheets?: boolean;
  /* Line 3: the knowledge requirement is met. */
  satisfiedKnowledge: boolean;
  /* Line 4: information appeared incorrect, incomplete or inconsistent. */
  informationAppearedIncorrect: boolean;
  /* Line 4a, only when line 4 is Yes: reasonable inquiries were made. */
  madeReasonableInquiries?: boolean;
  /* Line 4b, only when line 4 is Yes: the inquiries were documented at the time. */
  documentedInquiries?: boolean;
  /* Line 5: the record retention requirement is met. */
  satisfiedRecordRetention: boolean;
  /* Line 5's list: the taxpayer's documents the preparer relied on, if any (an empty list for none). */
  documentsReliedOn: string[];
  /* Line 6: the taxpayer was asked whether documents could be provided in an audit. */
  askedForSubstantiation: boolean;
  /* Line 7: the taxpayer was asked whether a credit was disallowed or reduced in an earlier year. */
  askedAboutEarlierDisallowance?: boolean;
  /* Line 8, only with a Schedule C: questions were asked for a complete and correct Schedule C. */
  askedScheduleCQuestions?: boolean;
  /* Line 9a, only with the EIC: the taxpayer is eligible for the number of children claimed (or none). */
  eicEligibilityDetermined?: boolean;
  /* Line 9b, only with an EIC qualifying child: the child's residency was asked. */
  askedChildResidency?: boolean;
  /*
   * Line 9c, only with an EIC qualifying child: the tiebreaker rules were
   * explained. "not_applicable" when no child claimed is the qualifying child
   * of more than one person
   * (irs-8867-inst-2025::sec::line-9c-tiebreaker-rules-these-rules-determine-if-a::b01).
   */
  explainedEicTiebreakerRules?: boolean | "not_applicable";
  /* Line 10, only with the CTC/ACTC/ODC: each qualifying person is a U.S. dependent. */
  qualifyingPersonsAreUsDependents?: boolean;
  /* Line 11, only with a child for the child tax credit: the half-year residency rule was explained. */
  explainedCtcResidencyRule?: boolean;
  /*
   * Line 12, only with the CTC/ACTC/ODC: the rules for a child of divorced or
   * separated parents were explained. "not_applicable" when no credit is
   * claimed for such a child (irs-8867-inst-2025::sec::line-12::b01).
   */
  explainedDivorcedParentsRules?: boolean | "not_applicable";
  /* Line 13, only with the AOTC: the taxpayer provided substantiation (Form 1098-T, receipts). */
  aotcSubstantiationProvided?: boolean;
  /* Line 14, only with head of household: unmarried and kept up a home for a qualifying person. */
  hohEligibilityDetermined?: boolean;
  /* Line 15: the preparer certifies the answers. */
  certifiesAnswers: boolean;
}
