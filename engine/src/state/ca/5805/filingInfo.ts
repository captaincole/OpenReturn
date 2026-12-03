import type { CaAnnualizedPeriodFactValue } from "../../../facts/index.js";
import type { DayNumber } from "../../../federal/2210/dates.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { FilingStatus } from "../../../values.js";
import type { CaPayment } from "./worksheetII.js";

/*
 * The answers FTB 5805 reads besides Form 540's lines (resolveInfo.ts). An
 * answer the form waits on is listed in missingInputs; a stated answer the
 * engine cannot read is a gap's reason.
 */
export interface Form5805Answers {
  /* False when the form files by its decision on a return with no Form 540. */
  files540: boolean;
  separateReturn: boolean;
  filingStatus?: FilingStatus;
  /* Line 5 is not completed: no 12-month 2024 return (part-ii-computing-the-required-annual-payment::b02). */
  noTwelveMonthReturn: boolean;
  /* The 2024 tax is $500 ($250) or more and the 2024 withholding is not stated: the 2024 exception waits on it. */
  priorYearWithholdingWaits: boolean;
  /* Line 8 and Worksheet II line 2: 2025 Form 540-ES payments on their days, and the applied 2024 overpayment. */
  estimatedPayments: CaPayment[];
  /* Line 8: the 540-ES total plus the applied overpayment; undefined with neither. */
  estimatedPaymentsTotal?: number;
  /* The dated 540-ES payments do not add up to the 540-ES total: the form waits for them. */
  datedPaymentsWait: boolean;
  waiver?: { amount: number; explanation: string };
  /* Part I line 3: the four amounts withheld, in due-date order. */
  unevenWithholding?: readonly [number, number, number, number];
  /* Part II line 12 and Worksheet II: the day the rest of the underpayment was paid. */
  underpaymentPaidOn?: DayNumber;
  /* General Information I: return filed and balance paid before February 1, 2026. */
  filedBeforeFebruary1: boolean;
  /* Part III columns (a) to (c), present only when all three are stated. */
  annualizedPeriods?: readonly CaAnnualizedPeriodFactValue[];
  /* Why the answers cannot be read (a date that is not a calendar date). */
  gap?: string;
}

export interface Form5805FilingInfo extends BaseFilingInfo {
  priorYearCaTax?: number;
  /** Line 5: 1.10 when the 2024 California AGI > $150,000 ($75,000 MFS), else 1.00; undefined while it waits. */
  priorYearSafeHarborRate?: number;
  form5805?: Form5805Answers;
}
