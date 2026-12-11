/*
 * Bindings read federal values through the form accessor (f["form-1040.line.1a"]).
 * Add a slot here only when the accessor and BaseFilingInfo cannot reach a value.
 */

import type { Form2106FilingInfo } from "../../../federal/2106/filingInfo.js";
import type { Form2441FilingInfo } from "../../../federal/2441/filingInfo.js";
import type { Form4797FilingInfo } from "../../../federal/4797/filingInfo.js";
import type { Form8889FilingInfo } from "../../../federal/8889/filingInfo.js";
import type { Form982FilingInfo } from "../../../federal/982/filingInfo.js";
import type { Schedule1FilingInfo } from "../../../federal/schedule-1/filingInfo.js";
import type { ScheduleAFilingInfo } from "../../../federal/schedule-a/filingInfo.js";
import type { ScheduleDFilingInfo } from "../../../federal/schedule-d/filingInfo.js";
import type { ScheduleFFilingInfo } from "../../../federal/schedule-f/filingInfo.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { Form3461FilingInfo } from "../3461/filingInfo.js";
import type { Form3801FilingInfo } from "../3801/filingInfo.js";
import type { Form3803FilingInfo } from "../3803/filingInfo.js";
import type { Form3913FilingInfo } from "../3913/filingInfo.js";
import type { Form540FilingInfo } from "../540/filingInfo.js";
import type { Form540NRFilingInfo } from "../540nr/filingInfo.js";
import type { Form5870AFilingInfo } from "../5870a/filingInfo.js";
import type { ScheduleD1FilingInfo } from "../schedule-d-1/filingInfo.js";
import type { ScheduleDCaFilingInfo } from "../schedule-d-ca/filingInfo.js";
import type { ScheduleG1FilingInfo } from "../schedule-g-1/filingInfo.js";
import type { CaEmployeeAmounts, DepreciationAdjustment } from "./activities.js";
import type { HsaEarningsInfo } from "./hsaEarnings.js";
import type { ScheduleCaStatedInfo } from "./statedAdjustments.js";

/*
 * Part II waits while Schedule A prints the federal increased standard deduction.
 * Line 12 columns B and C read whether a Form 2106 claims depreciation.
 * Line 5 reads FTB 3801's figures when that form files.
 */
export interface ScheduleCaFilingInfo
  extends
    BaseFilingInfo,
    Form3801FilingInfo,
    Pick<Form2106FilingInfo, "form2106Totals" | "form2106TotalsGap">,
    Pick<
      Form2441FilingInfo,
      | "dependentCareBenefits"
      | "dependentCareOwnBusinessBenefits"
      | "dependentCareGracePeriodCarryover"
    >,
    Pick<Form8889FilingInfo, "hsaEmployerContributions">,
    /*
     * Line 29: the Itemized Deductions Worksheet takes the gambling losses out of line 16.
     * Line 12 column B: the gifts by limit, for California's 30% limit on conservation contributions.
     * Line 8 column C: whether Pub. 936 Table 1 limited the federal mortgage interest.
     */
    Pick<
      ScheduleAFilingInfo,
      | "increasedStandardDeduction"
      | "disasterLossGap"
      | "gamblingLosses"
      | "giftLimits"
      | "mortgageLimitShare"
      | "giftsOtherThanCash"
    >,
    Pick<ScheduleDCaFilingInfo, "scheduleDCaFigures">,
    // Line 7a column B: a main home sale whose California exclusion the engine does not figure.
    Pick<ScheduleDFilingInfo, "scheduleDSaleDocuments">,
    Pick<Form3803FilingInfo, "childIncomeLine8z">,
    Pick<ScheduleFFilingInfo, "farms">,
    Pick<Form982FilingInfo, "form982Gap" | "principalResidenceExclusion">,
    Pick<
      Form3913FilingInfo,
      | "caMovingWaits"
      | "caMovingExpenseDeduction"
      | "caMovingReimbursementExcess"
      | "caMovingTotalsGap"
    >,
    Pick<ScheduleG1FilingInfo, "scheduleG1CaSubtraction">,
    // Lines 10 and 27 wait while FTB 3461 waits for an answer (partIWaits.ts).
    Pick<Form3461FilingInfo, "form3461">,
    // Line 4 reads Form 4797 line 18b and Schedule D-1 line 21; line 3 the Part IV difference.
    Pick<
      Form4797FilingInfo,
      "form4797" | "form4797Gap" | "form4797SummaryGap" | "form4797PassiveLimit"
    >,
    Pick<
      ScheduleD1FilingInfo,
      "scheduleD1" | "scheduleD1Gap" | "scheduleD1SummaryGap" | "scheduleD1Recapture"
    >,
    // Line 8z column C takes FTB 5870A Part II line 2 or 4, or an untaxed trust distribution.
    Pick<Form5870AFilingInfo, "form5870AScheduleCaAddition">,
    // Lines 2a and 19a column C: alimony the federal return leaves out (alimony.ts).
    Pick<
      Schedule1FilingInfo,
      | "alimonyReceived"
      | "alimonyReceivedTaxable"
      | "alimonyReceivedAgreementDate"
      | "alimonyPaid"
      | "alimonyPaidDeductible"
      | "alimonyPaidAgreementDate"
      | "alimonyRecipientSsn"
      // Line 8z: a treaty exemption waits for its California answer (treatyAnswers.ts).
      | "otherIncomeItems"
    >,
    // Line 30: the answers that change the standard deduction (standardDeduction.ts).
    Pick<Form540FilingInfo, "form540Answers">,
    Pick<Form540NRFilingInfo, "form540NRAnswers">,
    // The columns B and C the taxpayer states, and lines 19, 20 and 27 of Part II.
    ScheduleCaStatedInfo,
    // Lines 2b and 3b column C: the HSA's interest and dividends (hsaEarnings.ts).
    HsaEarningsInfo {
  /** Part II line 21: investment fees (misc_deductions.investment_fees), a California-only deduction. */
  caInvestmentFees?: number;
  /** Lines 1a, 3, 15 and 17: a contractor who is an employee for California; undefined when not one. */
  caEmployeeAmounts?: CaEmployeeAmounts;
  /** Line 3 column B: the Schedule C expenses the federal Forms 5884, 8844, 8932, 8994, 8826, 8820 and 8941 credits took off, in total; undefined with none. */
  caBusinessCreditAddBack?: number;
  /** Line 3 columns B and C: the federal research credit (Form 6765 line 28) that reduced the Schedule C research expenses; undefined with none. */
  caFederalResearchReduction?: number;
  /** Line 3 column C: FTB 3523 line 17a or 31a, the California credit that lowers the research deduction (0 with the reduced credit election); undefined with no California research fact. */
  caResearchCreditReduction?: number | { gap: string } | { waits: true };
  /** Lines 3 and 5: the federal Form 7205 deduction is on a Schedule C business or a Schedule E rental; undefined with none. */
  caSection179d?: { business: boolean; rental: boolean };
  /** Line 3 column C: FTB 3548 line 4, the California credit that lowers the deduction for the same expenditures; undefined with none. */
  caDisabledAccessCredit?: number | { gap: string } | { waits: true };
  /** Line 6 column B: the farms' Forms 5884 and 8844 credits and the labor hired they took off Schedule F line 22; undefined with none. */
  caFarmLaborCredits?: { credit: number; reduction: number };
  /** Line 6 column B: what the federal Form 8881 credit took off the farms' expenses (farmPlanCredit.ts); undefined with none. */
  caFarmPlanCredit?: number;
  /** Line 3 (businesses) and line 5 (rentals) columns B and C: the FTB 3885A differences. */
  businessDepreciationAdjustment?: DepreciationAdjustment;
  rentalDepreciationAdjustment?: DepreciationAdjustment;
  /** Line 3 column B: the expenses IRC 280E took off each licensed cannabis business's Schedule C (section280E.ts); undefined with none. */
  caSection280EAddBack?: number | { gap: string } | { waits: true };
  /** Line 3: a Schedule C business the owner does not materially participate in (a passive activity). */
  caPassiveBusiness?: boolean;
  /** Line 5 columns B and C: the K-1s' California adjustments (column (c)) in total, signed; "waits" while one is not stated; undefined with no K-1. */
  caK1ScheduleEAdjustment?: number | "waits";
  /** Line 6 columns B and C: each farm's stated depreciation against its californiaDepreciation. */
  farmDepreciationAdjustment?: DepreciationAdjustment;
}
