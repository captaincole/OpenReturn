/*
 * FTB 3526 mirrors Form 4952 with California amounts. The interest paid and
 * the other expenses are the Form 4952 answers unless California's differ; the
 * carryover and the income are California's own (no qualified-dividend split,
 * no U.S. obligation interest, last year's FTB 3526 line 7). The disposition
 * lines start from the federal Schedule D through the form accessor and add
 * California's differences (dispositions.ts).
 */

import type { Form4952FilingInfo } from "../../../federal/4952/filingInfo.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { CaliforniaCapitalDifference } from "./dispositions.js";

export interface Form3526FilingInfo
  extends
    BaseFilingInfo,
    Pick<Form4952FilingInfo, "investmentInterestPaid" | "investmentExpenses"> {
  /** Line 1 when California's amount is not the federal one (investment_interest.ca_expense_paid). */
  caInvestmentInterestPaid?: number;
  /** Line 2: last year's FTB 3526 line 7 (investment_interest.ca_disallowed_carryover). */
  caDisallowedInterestCarryover?: number;
  /** Line 4a in California amounts (income.ts); undefined while an answer waits. */
  caGrossInvestmentIncome?: number;
  /** Why line 4a cannot be figured (a K-1 the engine does not handle, a royalty's depreciation). */
  caGrossInvestmentIncomeGap?: string;
  /** Lines 4b and 4c: California's capital gain less the federal one, by holding period. */
  caCapitalDifference?: CaliforniaCapitalDifference;
  /**
   * Line 4e: the net capital gain the taxpayer elects to treat as investment
   * income for California. A separate election from the federal one (form FTB
   * 3526, A Purpose); undefined means none was stated, so the federal election stands.
   */
  caElectedNetCapitalGain?: number;
  /** Line 5: Schedule E expenses of portfolio royalties; undefined while they wait. */
  caRoyaltyExpenses?: number;
  /** Why the royalty expenses cannot be figured. */
  caRoyaltyExpensesGap?: string;
}
