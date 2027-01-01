import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form4684FilingInfo } from "../4684/filingInfo.js";
import type { Form4952FilingInfo } from "../4952/filingInfo.js";
import type { Form4972FilingInfo } from "../4972/filingInfo.js";
import type { Form7206FilingInfo } from "../7206/filingInfo.js";
import type { Receipt } from "../passThrough/receipts.js";
import type { GiftLimitInputs } from "./giftCategories.js";

/*
 * Line 9 reads Form 4952 line 8 through the form accessor; the 4952 answer
 * covers the no-file exception. Line 16 figures the standard deduction (line
 * 12b's MFS answer) for the increased standard deduction, and line 18 reads
 * whether the federal return itemizes.
 */
export interface ScheduleAFilingInfo
  extends
    BaseFilingInfo,
    Pick<Form4952FilingInfo, "investmentInterestPaid" | "noFormException">,
    Pick<Form7206FilingInfo, "form7206Plans">,
    Pick<Form4684FilingInfo, "form4684SectionB">,
    Pick<Form4972FilingInfo, "form4972EstateTaxDeduction">,
    Pick<Form1040FilingInfo, "spouseItemizesSeparately" | "useItemizedDeductions">,
    Pick<Form1116FilingInfo, "foreignTax"> {
  /** Line 1. */
  medicalDentalExpenses?: number;

  /**
   * Line 5a, cash basis (stateIncomeTax.ts): state and local income tax
   * withheld (Forms W-2, W-2G and 1099), mandatory state disability fund
   * contributions, estimated payments made in 2025 and a prior year's tax paid
   * in 2025. A refund received is not subtracted.
   */
  stateLocalIncomeTaxPaid?: number;

  /** Line 5a checkbox. */
  generalSalesTaxElection?: boolean;

  /** Line 5a with the election: state and local general sales taxes paid. */
  generalSalesTaxPaid?: number;

  /** Line 5b. */
  realEstateTaxes?: number;

  /** Line 5c. */
  personalPropertyTaxes?: number;

  /**
   * Line 8a: the deductible part of Form 1098 boxes 1 and 6, less Form 8396
   * line 3. Only one 1098 is supported.
   */
  mortgageInterestForm1098?: number;
  /**
   * Pub. 936 Table 1 line 14, the part of lines 8a to 8c that is deductible
   * (homeMortgageLimit.ts): 1 within the debt limits with all proceeds used for
   * the home; undefined while an answer the limit needs is missing.
   */
  mortgageLimitShare?: number;
  /**
   * Interest is stated but its deductible part waits: an answer the limit needs
   * (the principal, box 3, the Table 1 balances) or the Form 8396 certificate is
   * missing. Lines 8e, 10 and 17 wait with it.
   */
  mortgageInterestWaits?: boolean;
  /**
   * Why line 8a cannot take off Form 8396 line 3 (an engine gap): line 3 is
   * unsupported, or more than the Form 1098 interest.
   */
  mortgageCreditGap?: string;

  /** Line 8's box: not all proceeds of a home mortgage went to buy, build or improve the home. */
  proceedsNotAllForHome?: boolean;

  /** Line 8b: the deductible part of the interest paid on loans with no Form 1098. */
  mortgageInterestNotForm1098?: number;
  /** Next to line 8b: the seller's name, identifying number and address. */
  sellerIdentification?: string;
  /** Why the line 8b identification cannot print: another borrower's Form 1098 needs a statement. */
  sharedForm1098Gap?: string;

  /** Line 8c: the deductible part of the points with no Form 1098. */
  pointsNotForm1098?: number;

  /** Line 11. */
  giftsCashCheck?: number;

  /** Line 11: the K-1 charitable contributions the basis limit allows (passThrough/receipts.ts). */
  passThroughCharitable?: Receipt;

  /** Line 12. */
  giftsOtherThanCash?: number;

  /** Line 12 waits for an answer on a listed gift's deduction; lines 11 to 14 wait with it. */
  giftsOtherThanCashWaits?: boolean;

  /** Line 13: the stated carryover, or after a farming loss carryback the carryover after its reduction (federal/172/charityCarryover.ts). */
  giftsCarryover?: number;

  /** Line 13 waits for the carryover after the reduction; lines 11 to 14 wait with it. */
  giftsCarryoverWaits?: boolean;

  /** Why line 13 cannot take the carryover after the reduction. */
  giftsCarryoverGap?: string;

  /** Lines 11 to 13 above 20% of AGI: the stated gifts sorted for Pub. 526 Worksheet 2, or why they cannot be. */
  giftLimits?: GiftLimitInputs;

  /** Line 16: Form 4684 line 15 when it is a net qualified disaster loss; 0 with none; undefined while its totals wait. */
  netQualifiedDisasterLoss?: number;

  /** Why Form 4684's totals cannot be figured (an engine gap); undefined when they can, or only wait. */
  disasterLossGap?: string;

  /**
   * Schedule A files only for the increased standard deduction: the return
   * takes the standard deduction with a net qualified disaster loss. Only line
   * 16 prints. Undefined while Form 4684's totals wait.
   */
  increasedStandardDeduction?: boolean;

  /** Line 16: gambling losses as stated; the binding limits them to Schedule 1 line 8b. */
  gamblingLosses?: number;
  /** Line 6: other taxes and their type (irs-1040sa-inst-2025::sec::line-6-2::b01). */
  otherTaxes?: number;
  otherTaxesDescription?: string;
  /** Line 16: impairment-related work expenses of a disabled person, stated and from Form 2106 line 10. */
  impairmentRelatedWorkExpenses?: number;
  /** Line 16: why a Form 2106 with impairment-related expenses cannot be figured. */
  impairmentGap?: string;
}
