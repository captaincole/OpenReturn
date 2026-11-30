import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleBColumnTotals, ScheduleBCopy } from "./lines.js";

/* The schedules of the return, read once from the facts (resolveInfo.ts). */
export interface Form5713ScheduleBInfo {
  /* One for each boycott with a boycott operation, Israel first; empty when every operation is rebutted. */
  copies: ScheduleBCopy[];
  /* Line o of every schedule added: Schedule C (Form 5713) lines 2b, 3b, 4b and 5b (totals.ts). */
  totals: ScheduleBColumnTotals;
}

export interface Form5713ScheduleBFilingInfo extends BaseFilingInfo {
  /* Set when the schedule files and every answer it reads is in. */
  form5713ScheduleB?: Form5713ScheduleBInfo;
  /* Why no line can be filled: a fact is missing or malformed, or the method is the boycott factor. */
  form5713ScheduleBGap?: string;
  /* The schedule being rendered; 0 when absent. */
  form5713ScheduleBCopyIndex?: number;
}
