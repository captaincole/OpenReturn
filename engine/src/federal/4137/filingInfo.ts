import type { BaseFilingInfo } from "../../filingInfo.js";
import type { TipRow } from "./lines.js";

/* One person's Form 4137: "complete a separate Form 4137 for each spouse with unreported tips". */
export interface TipFiler {
  owner: "taxpayer" | "spouse";
  /* Line 1: one row per employer, in fact order. */
  rows: TipRow[];
  /* Line 8: the person's W-2 boxes 3 and 7 and RRTA compensation; undefined while a W-2 cannot be placed or read. */
  socialSecurityWagesAndTips?: number;
}

export interface Form4137FilingInfo extends BaseFilingInfo {
  /* One copy per person who must file, the taxpayer first; undefined while a tip row cannot be placed. */
  form4137Filers?: TipFiler[];
  /* Which person this copy is for (renderCopies sets it); absent means the first. */
  form4137CopyIndex?: number;
  /* Form 1040 line 1c: each person's unreported and noncash tips, added; blank with no tips. */
  tipIncomeNotOnLine1a?: number;
  /*
   * Schedule 1-A Part II: cash tips as an employee (W-2 box 7 or 8, or a tip
   * record) that may be qualified tips (irs-1040-inst-2025::sec::part-ii::b01).
   */
  employeeCashTips?: boolean;
  /* Form 8959's Who Must File: line 6 of each person's Form 4137, added. */
  tipsSubjectToMedicareTotal?: number;
}
