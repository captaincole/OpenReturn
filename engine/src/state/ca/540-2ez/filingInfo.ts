/*
 * Form 540 2EZ reads the same answers as Form 540 for the header, the W-2
 * wages and withholding, the use tax and the dependents (Form 540's and
 * Schedule 8812's slots), FTB 3514's slots for lines 23a to 23c, and its own
 * slot `ca2EZ` for the rest (resolveInfo.ts). Federal lines reach it through
 * the form accessor.
 */

import type {
  CaContributionCode,
  CaRentersCreditFactValue,
  CaThirdPartyDesigneeFactValue,
  RefundDepositAccountFactValue,
  ReturnPreparerFactValue,
} from "../../../facts/index.js";
import type { Form1040FilingInfo } from "../../../federal/1040/filingInfo.js";
import type { Form1310FilingInfo } from "../../../federal/1310/filingInfo.js";
import type { Schedule8812FilingInfo } from "../../../federal/schedule-8812/filingInfo.js";
import type { ScheduleBFilingInfo } from "../../../federal/schedule-b/filingInfo.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { Form3514FilingInfo } from "../3514/filingInfo.js";
import type { Form3568FilingInfo } from "../3568/filingInfo.js";
import type { Form540FilingInfo, Form540HeaderAnswers } from "../540/filingInfo.js";

/* The yes/no choices on Sides 4 and 5 (facts/kinds/caReturnElections.ts). */
export interface Ca2EZElections {
  voterInformation?: boolean;
  healthCoverageInformation?: boolean;
  organDonorTaxpayer?: boolean;
  organDonorSpouse?: boolean;
  thirdPartyDesignee?: CaThirdPartyDesigneeFactValue;
}

export interface Ca2EZInputs {
  /* Line 10: 1099-INT box 1, summed with cents. */
  interestIncome?: number;
  /* 1099-INT box 1 + box 3, summed with cents, for checking Form 1040 line 2b. */
  federalInterestIncome?: number;
  /* Line 11: 1099-DIV box 1a, summed with cents. */
  dividendIncome?: number;
  /* Line 13: 1099-DIV box 2a, summed with cents. */
  capitalGainDistributions?: number;
  /* Line 12, the first box: 1099-R box 1, summed with cents. */
  pensionGross?: number;
  /* Line 22: the California tax withheld on the 1099-Rs (box 14), cents kept. */
  retirementCaWithholding?: number;
  /* Line 26: the Estimated Use Tax Lookup Table is used for small purchases. */
  useTaxLookupTable?: boolean;
  /* Line 6: someone can claim the person as a dependent (caDependentOfAnother.ts). */
  claimableTaxpayer?: boolean;
  claimableSpouse?: boolean;
  /* Line 19: the Renter's Credit Qualification Record. */
  rentersRecord?: CaRentersCreditFactValue;
  /* Codes 400 to 449. */
  contributions: Partial<Record<CaContributionCode, number>>;
  /* Lines 37 and 38. */
  depositAccount1?: RefundDepositAccountFactValue;
  depositAccount2?: RefundDepositAccountFactValue;
  elections: Ca2EZElections;
  /* The header answers, Form 540's facts (headerAnswers.ts). */
  header: Form540HeaderAnswers;
  /* The paid preparer block (facts/kinds/returnPreparer.ts); none on a self-prepared return. */
  preparer?: ReturnPreparerFactValue;
  /*
   * Why the return cannot use Form 540 2EZ, from the facts and the other
   * forms' resolvers (qualification.ts); empty when nothing rules it out.
   * The federal lines are tested when the lines are figured.
   */
  notQualified: string[];
  /* An answer the qualification needs is missing: the lines wait. */
  qualificationWaits: boolean;
}

export interface Form540TwoEZFilingInfo
  extends
    BaseFilingInfo,
    Pick<Schedule8812FilingInfo, "dependents">,
    Pick<
      Form3568FilingInfo,
      "form3568NoIdDependentKeys" | "form3568IneligibleDependentKeys" | "form3568DocumentGaps"
    >,
    Pick<Form1310FilingInfo, "datesOfDeath">,
    Pick<
      Form1040FilingInfo,
      | "line1aWaits"
      | "line1hWaits"
      | "taxableInterestWaits"
      | "ordinaryDividendsWaits"
      | "passThroughInterest"
      | "passThroughOrdinaryDividends"
      | "form8814Totals"
      | "form2106Totals"
      | "form2106TotalsGap"
      | "form8621Totals"
      | "iraDistributions"
      | "pensionDistributions"
    >,
    Pick<
      ScheduleBFilingInfo,
      "interestPayers" | "savingsBondExclusionGap" | "savingsBondExclusion"
    >,
    Omit<Form3514FilingInfo, keyof BaseFilingInfo>,
    Pick<
      Form540FilingInfo,
      | "w2StateWages"
      | "w2StateWithholding"
      | "form8958Shares"
      | "useTaxOwed"
      | "useTaxZeroReason"
      | "mailingSameAsResidence"
      | "spouseYearOfDeath"
    > {
  ca2EZ?: Ca2EZInputs;
}
