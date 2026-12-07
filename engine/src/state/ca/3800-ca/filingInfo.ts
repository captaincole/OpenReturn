import type { ParentCaliforniaReturnFactValue, ParentFilingStatus } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { DeductionAnswers } from "../schedule-ca/standardDeduction.js";

/* What the form reads beyond the child's own return, once every answer is in. */
export interface Form3800CaAnswers {
  /* The header: the parent named on the California fact, else on the federal Form 8615 fact. */
  parentName: string;
  parentSsn: string;
  /* The header and line 9: the California filing status, else the federal one. */
  parentFilingStatus: ParentFilingStatus;
  parent: ParentCaliforniaReturnFactValue;
  /* Line 2 for a child who itemizes on Form 540; undefined when not stated. */
  itemizedForUnearnedIncome?: number;
}

export interface Form3800CaFilingInfo extends BaseFilingInfo {
  /* Undefined while an answer is missing (the form's missingInputs lists it). */
  form3800CaAnswers?: Form3800CaAnswers;
  /* A case the engine does not handle for the whole form: every line is unsupported. */
  form3800CaGap?: string;
  /*
   * Who files conditions other than California unearned income over $2,700 do
   * not rule the child out (an age answer may still be missing): line 1 over
   * $2,700 then files the form (whoFilesByLines.ts).
   */
  form3800CaMayFile?: boolean;
  /*
   * Partnership guaranteed payments for services (Schedule K-1 (Form 1065),
   * box 4a), rounded to whole dollars: earned income on line 1 (form.ts,
   * whoFilesByLines.ts).
   */
  form3800CaGuaranteedPayments?: number;
  /*
   * Dependent and MFS spouse-itemizes answers that determine Form 540 line 18's
   * California standard deduction and forced itemizing (form.ts).
   */
  form3800CaDeductionAnswers?: DeductionAnswers;
}
