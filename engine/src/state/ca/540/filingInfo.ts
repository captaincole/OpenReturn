/*
 * Federal 1040 values reach the 540 through the form accessor `f`, not
 * through FilingInfo.
 */

import type {
  CaContributionCode,
  CaRentersCreditFactValue,
  CaThirdPartyDesigneeFactValue,
  ForeignAddressFactValue,
  PrincipalResidenceFactValue,
  RefundDepositAccountFactValue,
  ReturnPreparerFactValue,
} from "../../../facts/index.js";
import type { Form8958FilingInfo } from "../../../federal/8958/filingInfo.js";
import type { Schedule8812FilingInfo } from "../../../federal/schedule-8812/filingInfo.js";
import type { ScheduleAFilingInfo } from "../../../federal/schedule-a/filingInfo.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { Money } from "../../../money.js";
import type { Form3514FilingInfo } from "../3514/filingInfo.js";
import type { Form3568FilingInfo } from "../3568/filingInfo.js";
import type { Form3800CaFilingInfo } from "../3800-ca/filingInfo.js";
import type { Form3803FilingInfo } from "../3803/filingInfo.js";
import type { Form3853FilingInfo } from "../3853/filingInfo.js";
import type { Form5870AFilingInfo } from "../5870a/filingInfo.js";
import type { ScheduleRdpFilingInfo } from "../schedule-rdp/filingInfo.js";
import type { ScheduleSFilingInfo } from "../schedule-s/filingInfo.js";
import type { Form540OtherTaxInputs } from "./otherTaxAnswers.js";

/**
 * Line 10's Dependents table reads Schedule 8812's `dependents` slot, and
 * FTB 3568's lists of dependents with no SSN or ITIN. Line 18
 * follows Schedule CA line 30 under the federal increased standard deduction.
 * Lines 75–77 read FTB 3514's credits, which need its slots. Line 31 adds
 * FTB 3803's line 9, and takes FTB 3800's line 18 for a child. Line 43
 * totals every Schedule S. Line 92 is FTB 3853's penalty, figured from its
 * household. Line 13 takes Schedule RDP's line 27 on an RDP filing, which
 * reads that form's slots. Line 71 is a gap when Form 8958 divides the pay.
 */
export interface Form540FilingInfo
  extends
    BaseFilingInfo,
    Pick<Schedule8812FilingInfo, "dependents">,
    Pick<
      Form3568FilingInfo,
      "form3568NoIdDependentKeys" | "form3568IneligibleDependentKeys" | "form3568DocumentGaps"
    >,
    Pick<ScheduleAFilingInfo, "increasedStandardDeduction" | "disasterLossGap">,
    Pick<Form8958FilingInfo, "form8958Shares">,
    Omit<Form3514FilingInfo, keyof BaseFilingInfo>,
    Pick<Form3803FilingInfo, "form3803Totals">,
    Omit<Form3800CaFilingInfo, keyof BaseFilingInfo>,
    Pick<
      Form3853FilingInfo,
      "ca3853" | "form3803Children" | "caTreasuryInterest" | "passThroughTaxExemptInterest"
    >,
    Pick<ScheduleSFilingInfo, "otherStateCredits">,
    Pick<Form5870AFilingInfo, "form5870ATax" | "form5870ABehavioralHealthTax">,
    Omit<ScheduleRdpFilingInfo, keyof BaseFilingInfo> {
  /** "full_year" | "part_year" | "non_resident". */
  caResidencyStatus?: string;

  /** W-2 Box 16 sum. */
  w2StateWages?: Money;
  /** W-2 box 17 sum of the W-2s whose box 15 is California or blank (withholding.ts). */
  w2StateWithholding?: Money;
  /** Line 71: California tax withheld on the W-2G and the 1099s (withholding.ts), cents kept. */
  caWithholdingOtherForms?: number;
  /** W-2 Box 14 CA SDI sum. */
  w2CaSdiTotal?: Money;

  useTaxOwed?: Money;
  noUseTaxOwed?: boolean;
  /** Line 5: the year a qualifying surviving spouse/RDP's spouse died. */
  spouseYearOfDeath?: string;
  /** Line 91 radio group: "no_use_tax_owed" | "paid_directly_to_cdtfa". */
  useTaxZeroReason?: string;
  mailingSameAsResidence?: boolean;
  /** Line 72: the California payments the taxpayer states, summed; undefined when none is recorded. */
  caEstimatedAndOtherPayments?: Money;
  /** Separate from the federal refund decision: the two can differ. */
  refundFullOverpaymentCA?: boolean;
  /** The stated answers the rest of the form reads (answers.ts); undefined when Form 540 does not file. */
  form540Answers?: Form540Answers;
  /** Line 63's NQDC tax and section 453A interest inputs (otherTaxAnswers.ts); undefined when Form 540 does not file. */
  form540OtherTaxes?: Form540OtherTaxInputs;
}

/* The yes/no choices on Sides 5 and 6 (facts/kinds/caReturnElections.ts). */
export interface Form540Elections {
  voterInformation?: boolean;
  healthCoverageInformation?: boolean;
  organDonorTaxpayer?: boolean;
  organDonorSpouse?: boolean;
  thirdPartyDesignee?: CaThirdPartyDesigneeFactValue;
}

/* The header answers (facts/kinds/returnHeader.ts). */
export interface Form540HeaderAnswers {
  suffix?: string;
  spouseSuffix?: string;
  priorLastName?: string;
  spousePriorLastName?: string;
  additionalAddressInformation?: string;
  privateMailbox?: string;
  foreignAddress?: ForeignAddressFactValue;
  principalResidence?: PrincipalResidenceFactValue;
  qualifyingSurvivingSpouseChildName?: string;
  /* The county and residence section is completed only after a 2024 resident return (principalResidence.ts). */
  filedPriorYearResidentReturn?: boolean;
}

export interface Form540Answers {
  header: Form540HeaderAnswers;
  /* Line 6: the shared answer (claimable/claimableAsDependent.ts); undefined when not stated. */
  claimableTaxpayer?: boolean;
  claimableSpouse?: boolean;
  /* A sign that someone could claim a person on the return, and no answer: lines 7 to 9 and 18 wait. */
  claimableWaits?: boolean;
  /* The keys asked while the answer waits (missingInputs). */
  claimableQuestion?: Record<string, undefined>;
  /* A separate return: the spouse/RDP itemizes (line 18), has no gross income (line 8) (facts/kinds/caSeparateReturnSpouse.ts). */
  spouseItemizes?: boolean;
  spouseNoGrossIncome?: boolean;
  /* Line 46: the Nonrefundable Renter's Credit Qualification Record. */
  rentersRecord?: CaRentersCreditFactValue;
  /* Line 73: Forms 592-B and 593, cents kept (facts/kinds/caReturnAmounts.ts). */
  withholding592B?: number;
  withholding593?: number;
  /* Line 91: the Estimated Use Tax Lookup Table is used for the small purchases. */
  useTaxLookupTable?: boolean;
  /* Line 98. */
  appliedTo2026EstimatedTax?: number;
  /* Line 112. */
  interestAndPenalties?: number;
  /* Codes 400 to 449 (facts/kinds/caContributions.ts). */
  contributions: Partial<Record<CaContributionCode, number>>;
  /* Lines 116 and 117 (facts/kinds/caRefundDeposit.ts). */
  depositAccount1?: RefundDepositAccountFactValue;
  depositAccount2?: RefundDepositAccountFactValue;
  elections: Form540Elections;
  /* The paid preparer block (facts/kinds/returnPreparer.ts). */
  preparer?: ReturnPreparerFactValue;
}
