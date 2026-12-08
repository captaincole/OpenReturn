import type { DependentCareProviderFactValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form2555FilingInfo } from "../2555/filingInfo.js";
import type { QbiFilingInfo } from "../qbi/filingInfo.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import type { CombatPay } from "./household.js";
import type { StatutoryEmployeeIncome } from "./statutoryEmployees.js";

/*
 * Line 2: one qualifying person, with the name and SSN from the dependent fact
 * when it names one. The resolver leaves out a person who does not qualify.
 */
export interface DependentCarePersonRow {
  factKey: string;
  firstName?: string;
  lastName?: string;
  ssn?: string;
  /* Age on December 31; undefined with no date of birth. */
  ageAtYearEnd?: number;
  unableToCareForSelf?: boolean;
  expensesPaid: number;
}

/*
 * Form 2441 reads the answers below; lines 4, 5, 7 and 10 read Form 1040,
 * Schedule SE, Schedule 1 and Schedule 3 through the form accessor.
 * MANUAL EDIT: lines 4 and 5 read Schedule 1 line 3 when a business files no
 * Schedule SE (hasBusiness, and qbiScheduleSEFiled from the QBI resolver).
 */
export interface Form2441FilingInfo
  extends
    BaseFilingInfo,
    Pick<Schedule1FilingInfo, "hasBusiness" | "hasFarm">,
    Pick<QbiFilingInfo, "qbiScheduleSEFiled">,
    Pick<Form2555FilingInfo, "form2555Filers">,
    Pick<ScheduleSEFilingInfo, "scheduleSEPeople"> {
  /** Line 1, in the order recorded. */
  dependentCareProviders?: DependentCareProviderFactValue[];
  /** Line 2, in the order recorded. */
  dependentCarePersons?: DependentCarePersonRow[];
  /** Line 12: W-2 box 10 and partnership K-1 (1065) box 13 code O, every source on the return. */
  dependentCareBenefits?: number;
  /** Line 12: each W-2's box 10 above zero, one plan each. */
  dependentCareBenefitsByW2?: number[];
  /** Line 22 (FTB 3506 line 23): benefits from a sole proprietorship or partnership (K-1 1065 box 13 code O). */
  dependentCareOwnBusinessBenefits?: number;
  /** Lines 4 and 5 on a joint return: each spouse's W-2 box 1; undefined while a W-2 cannot be placed. */
  dependentCareTaxpayerW2Wages?: number;
  dependentCareSpouseW2Wages?: number;
  /** Lines 4 and 5 on a joint return: each spouse's disability pensions on Form 1040 line 1h; undefined while an answer is missing. */
  dependentCareTaxpayerDisabilityWages?: number;
  dependentCareSpouseDisabilityWages?: number;
  /** Lines 4, 5, 18 and 19 on a joint return: a business on the return is the spouse's. */
  dependentCareSpouseHasBusiness?: boolean;
  /** Lines 4 and 5: a statutory employee's Schedule C (statutoryEmployees.ts); undefined with none. */
  dependentCareStatutoryEmployee?: StatutoryEmployeeIncome;
  /** Line 9b. */
  dependentCarePriorYearExpensesPaid?: number;
  /* Each person's nontaxable combat pay, W-2 box 12 code Q (household.ts); undefined with none. */
  dependentCareCombatPay?: CombatPay;
  /* A barred provider's payments cannot be taken off one person's column (d) (household.ts). */
  dependentCareBarredSplitGap?: boolean;
  /** Line A (MFS). */
  dependentCareMfsTreatedAsUnmarried?: boolean;
  /** Line B (MFJ): a spouse was a full-time student or unable to care for themselves. */
  dependentCareStudentOrDisabledSpouse?: boolean;
  /** Lines 13, 14, 16 and 21. */
  dependentCareGracePeriodCarryover?: number;
  dependentCareBenefitsForfeited?: number;
  dependentCareExpensesIncurred?: number;
  dependentCarePlanExclusionLimit?: number;
}
