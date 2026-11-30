import type { BaseFilingInfo } from "../../filingInfo.js";
import type { BusinessTipRow, EmployeeTipRow } from "./lines.js";

/* One applicable passenger vehicle loan for line 22, cents kept. */
export interface CarLoanInput {
  vin: string;
  interestPaid: number;
  deductedElsewhere?: number;
}

/*
 * The answers of Parts I to IV, for the people who may claim each deduction
 * (resolveInfo.ts). A list is undefined while one of its rows waits for an
 * answer, which missingInputs names; an empty list means none.
 */
export interface Schedule1AAnswers {
  /* Line 2a: undefined with none. */
  puertoRicoExcludedIncome?: number;
  employeeTips?: EmployeeTipRow[];
  businessTips?: BusinessTipRow[];
  /* Line 14a: one qualified overtime amount per employer. */
  w2Overtime?: number[];
  /* Line 14b: one per payor. */
  nonemployeeOvertime?: number[];
  carLoans?: CarLoanInput[];
}

export interface Schedule1AFilingInfo extends BaseFilingInfo {
  schedule1A?: Schedule1AAnswers;
}
