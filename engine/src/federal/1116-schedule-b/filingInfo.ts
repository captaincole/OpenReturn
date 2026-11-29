import type { ForeignTaxCarryoverCategory } from "../../facts/index.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { PriorYearLines } from "./lines.js";

/* One Schedule B: a category of a filed Form 1116. */
export interface ScheduleBCategoryInfo {
  category: ForeignTaxCarryoverCategory;
  /* Lines 1 to 3 from the stated answer; undefined while it is missing. */
  priorYear: PriorYearLines | undefined;
  /* Why lines 1 to 3 cannot be figured (an answer that is not well formed, a negative year). */
  priorYearGap?: string;
  /* Line 7: the stated carryback to 2024; undefined while the answer is missing. */
  carryback: number | undefined;
}

export interface Form1116ScheduleBInfo {
  /* One for each category that files, passive first; empty when Form 1116 files none. */
  copies: ScheduleBCategoryInfo[];
}

/* Lines 4 to 8 read Form 1116's lines, so the schedule reads Form 1116's slots too. */
export interface Form1116ScheduleBFilingInfo extends Form1116FilingInfo {
  form1116ScheduleB?: Form1116ScheduleBInfo;
  /* The copy being rendered; 0 when absent. */
  form1116ScheduleBCopyIndex?: number;
}
