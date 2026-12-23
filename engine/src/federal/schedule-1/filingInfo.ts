import type { OtherIncomeItem } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form172FilingInfo } from "../172/filingInfo.js";
import type { Form2106FilingInfo } from "../2106/filingInfo.js";
import type { Form3903FilingInfo } from "../3903/filingInfo.js";
import type { Form461FilingInfo } from "../461/filingInfo.js";
import type { Form4684FilingInfo } from "../4684/filingInfo.js";
import type { Form4797FilingInfo } from "../4797/filingInfo.js";
import type { Form5329FilingInfo } from "../5329/filingInfo.js";
import type { Form5471FilingInfo } from "../5471/filingInfo.js";
import type { Form7206FilingInfo } from "../7206/filingInfo.js";
import type { Form8621FilingInfo } from "../8621/filingInfo.js";
import type { Form8814FilingInfo } from "../8814/filingInfo.js";
import type { Form8992FilingInfo } from "../8992/filingInfo.js";
import type { Form982FilingInfo } from "../982/filingInfo.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import type { EducatorExpensesPaid } from "./adjustments.js";
import type { JointIra } from "./iraAnswers.js";

/*
 * Line 12 reads Form 2106's totals (federal/2106/resolveInfo.ts). Line 14 reads
 * Form 3903's totals (federal/3903/resolveInfo.ts). Line 8z also reads Form
 * 8814's totals (line 12), Form 8621's other income and Form 5471's copies
 * (with line 8n). Line 8o reads Form 8992's figures. Line 8p reads Form 461's gaps
 * (federal/461/resolveInfo.ts). Line 8a reads the NOL carryovers (federal/172/resolveInfo.ts).
 * Line 15 and the IRA deduction add each spouse's Schedule SE (federal/schedule-se/copies.ts),
 * and the IRA deduction reads each spouse's Form 5329 Part III (federal/5329/receivers.ts).
 */
export interface Schedule1FilingInfo
  extends
    BaseFilingInfo,
    Pick<Form172FilingInfo, "nolCarryovers" | "nolCarryoverGap">,
    Pick<Form2106FilingInfo, "form2106Totals" | "form2106TotalsGap">,
    Pick<Form3903FilingInfo, "movingExpenseDeduction" | "movingTotalsGap">,
    Pick<Form8814FilingInfo, "form8814Totals">,
    Pick<Form8621FilingInfo, "form8621Totals">,
    Pick<Form5471FilingInfo, "form5471" | "form5471ScheduleILine6" | "form5471BoycottSubpartF">,
    Pick<Form8992FilingInfo, "form8992Figures" | "form8992Gap">,
    Pick<
      Form4797FilingInfo,
      "form4797" | "form4797Gap" | "form4797SummaryGap" | "form4797EmployeeRecapture"
    >,
    Pick<Form461FilingInfo, "form461">,
    Pick<Form4684FilingInfo, "form4684SectionB">,
    Pick<Form7206FilingInfo, "form7206Plans" | "form7206Line5" | "form2555Filers">,
    Pick<Form982FilingInfo, "canceledDebtIncome" | "canceledDebtGap" | "canceledDebtWaits">,
    Pick<Form5329FilingInfo, "form5329Filers">,
    Pick<ScheduleSEFilingInfo, "scheduleSEPeople"> {
  /** Line 14 with its box: Armed Forces storage fees claimed with no Form 3903, cents kept. */
  armedForcesStorageFees?: number;
  /** Line 3: Schedule C line 31 summed over every business; undefined when any line 31 is blank. */
  businessIncome?: number;
  /**
   * A business fact is on this return (spouse's and unreadable ones too). Line 10
   * tells a waiting line 3 (true) from no business (false).
   */
  hasBusiness?: boolean;
  /** Line 6: Schedule F line 34 summed over every farm; undefined while any line 34 waits or is a gap. */
  farmIncome?: number;
  /** Why line 6 is not known: a farm's line 34 is a case the engine does not handle. */
  farmIncomeGap?: string;
  /** A farm fact is on this return (unreadable ones too): line 10 waits while line 6 does. */
  hasFarm?: boolean;
  /** Line 7: 1099-G box 1 sum, cents kept. */
  unemploymentCompensation?: number;
  /** Line 8z: 1099-G box 5 (RTAA payments) sum; the engine does not add it to line 8z yet. */
  rtaaPayments?: number;
  /** Line 8b: W-2G box 1 sum, cents kept. */
  gamblingWinnings?: number;
  /** Line 8z: 1099-MISC box 3 sum, cents kept. */
  miscOtherIncome?: number;
  /** Line 8g: the Alaska Permanent Fund dividend the taxpayer states, cents kept. */
  alaskaPermanentFundDividends?: number;
  /** Line 2a: alimony received, and whether its agreement predates 2019 (undefined while the date is missing). */
  alimonyReceived?: number;
  alimonyReceivedTaxable?: boolean;
  /** Line 2b: YYYY-MM-DD. */
  alimonyReceivedAgreementDate?: string;
  /** Lines 8h, 8i, 8k. */
  juryDutyPay?: number;
  prizesAndAwards?: number;
  stockOptions?: number;
  /** Line 8z: other income the taxpayer lists. */
  otherIncomeItems?: OtherIncomeItem[];
  /** Line 16. */
  selfEmployedPlanDeduction?: number;
  /** Lines 19a–19c. */
  alimonyPaid?: number;
  alimonyPaidDeductible?: boolean;
  alimonyPaidAgreementDate?: string;
  alimonyRecipientSsn?: string;
  /** Lines 24a, 24d, 24e, 24f (W-2 box 12 code H), 24h, 24i. */
  juryDutyPayToEmployer?: number;
  reforestation?: number;
  tradeActBenefitRepayment?: number;
  section501c18dContributions?: number;
  discriminationClaimFees?: number;
  whistleblowerAwardFees?: number;
  /** Line 20: every traditional IRA contribution line 20 may deduct, on a joint return the spouse's too. */
  iraContributions?: number;
  /** Line 20 on a joint return: each spouse's column of the IRA Deduction Worksheet (iraAnswers.ts). */
  jointIra?: JointIra;
  /** The taxpayer's column. Form 8606 line 1 as stated: it must match what the worksheet leaves. */
  iraNondeductibleContributions?: number;
  /** Line 1a: a plan at work or a self-employed plan. */
  iraCoveredByPlan?: boolean;
  iraAge50OrOlder?: boolean;
  iraWages?: number;
  /** W-2 box 12 code T: excluded adoption benefits send a covered person to Pub. 590-A. */
  iraAdoptionBenefits?: boolean;
  livedApartAllYear?: boolean;
  /** Social Security with a traditional IRA contribution and a plan: Pub. 590-A figures line 20 (pub590a.ts). */
  pub590aWorksheets?: boolean;
  /** Line 11: the educator expense deduction, at most $300 per eligible educator, before Form 8815's exclusion. */
  educatorExpenses?: number;
  /** Line 11: each educator's stated expenses, which Form 8815 line 14 reduces (educatorExpenses.ts). */
  educatorExpensesPaid?: EducatorExpensesPaid;
  /** Line 18: 1099-INT box 2 sum, cents kept. */
  earlyWithdrawalPenalty?: number;
  /** Line 21: Form 1098-E box 1 summed, cents kept; undefined with no Form 1098-E. */
  studentLoanInterestPaid?: number;
  /** Line 21: a Form 1098-E has box 2 checked (Pub. 970 figures the deduction). */
  studentLoanBox2Checked?: boolean;
  /** Line 21: the taxpayer, or the spouse on a joint return, is claimed as another person's dependent. */
  studentLoanClaimedAsDependent?: boolean;
  /** The entry space at the top: Form 1099-K amounts in error or for personal items sold at a loss. */
  form1099KAmountInError?: number;
  /** Line 7 and its entry space: 2025 unemployment compensation repaid in 2025. */
  unemploymentRepaid?: number;
  /** Line 1: the taxable part of the Form 1099-G box 2 refunds, cents kept (stateRefund.ts). */
  stateRefundTaxable?: number;
  /** Line 1: why the engine cannot figure it. */
  stateRefundGap?: string;
  /** Line 1: a refund waits on an answer about the 2024 return. */
  stateRefundWaits?: boolean;
  /** Lines 8j, 8l, 8m, 8q, 8r, 8s and 8v as stated. */
  hobbyIncome?: number;
  personalPropertyRental?: number;
  olympicMedalsAndPrizes?: number;
  ableTaxableDistributions?: number;
  scholarshipsNotOnW2?: number;
  medicaidWaiverInW2Box1?: number;
  /** Line 8s waits: a W-2 has box 12 code II and the part in box 1 is not stated. */
  medicaidWaiverWaits?: boolean;
  digitalAssetIncome?: number;
  /** Lines 8t and 8u: both parts, in W-2 box 1 and not on a W-2. */
  nonqualifiedPension?: number;
  inmateWages?: number;
  /** Form 1040 line 1a: the W-2 box 1 amounts that lines 8t and 8u report instead (irs-1040-inst-2025::sec::line-1a::b01, b02). */
  w2WagesOnScheduleOne?: number;
  /** Lines 24b and 24g as stated. */
  personalPropertyRentalExpenses?: number;
  chaplain403bContributions?: number;
  /** Line 24k: Schedule K-1 (Form 1041) box 11 code A, cents kept; its gap; or a K-1 that waits. */
  section67eDeductions?: number;
  section67eGap?: string;
  section67eWaits?: boolean;
  /** Line 24c: Social Security benefits are on the return (Form 1040 line 6b reads line 25). */
  socialSecurityOnReturn?: boolean;
}
