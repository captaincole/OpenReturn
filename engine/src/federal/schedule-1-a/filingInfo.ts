import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1310FilingInfo } from "../1310/filingInfo.js";
import type { BusinessTipRow, EmployeeTipRow } from "./lines.js";

/* One business's worksheet row, with the Schedule C business fact it belongs to (its QBI reads it, results.ts). */
export interface BusinessTipInput extends BusinessTipRow {
  businessKey: string;
}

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
  /* Line 2a: the Puerto Rico residence fact's excluded income; undefined with none. */
  puertoRicoExcludedIncome?: number;
  /* Line 2a waits: the residence fact has no excluded income yet. */
  puertoRicoWaits?: boolean;
  employeeTips?: EmployeeTipRow[];
  businessTips?: BusinessTipInput[];
  /* Line 14a: one qualified overtime amount per employer. */
  w2Overtime?: number[];
  /* Line 14b: one per payor. */
  nonemployeeOvertime?: number[];
  carLoans?: CarLoanInput[];
}

/*
 * Part V: what each filer's number is, for a filer born before January 2, 1961
 * ("ssn", "itin", or "ask" for a number that starts with 9 with no answer;
 * undefined with no number), from filerNumberKind; "not_valid" for an SSN the
 * filer's answer marks not valid for employment or issued after the due date
 * (FILER_SSN_NOT_VALID_KEYS).
 */
export type SeniorNumberKind = "ssn" | "itin" | "ask" | "not_valid";

export interface SeniorFilerNumbers {
  taxpayer?: SeniorNumberKind;
  spouse?: SeniorNumberKind;
}

/* Part V reads the dates of death that Form 1310's resolver reads (age65Box). */
export interface Schedule1AFilingInfo
  extends BaseFilingInfo, Pick<Form1310FilingInfo, "datesOfDeath"> {
  schedule1A?: Schedule1AAnswers;
  seniorFilerNumbers?: SeniorFilerNumbers;
}
