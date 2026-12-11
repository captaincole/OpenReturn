import type { BaseFilingInfo } from "../../filingInfo.js";
import type { CfcForm8990 } from "./cfc.js";
import type { BusinessInterestFigures } from "./figures.js";

/* K-1 amounts as they reach the return, for lines 12 and 19 (resolveInfo.ts). */
export interface PassThroughOnReturn {
  /* Line 19: income and gain items, positive. */
  incomeItems: number;
  /* Line 12: loss items, positive. */
  lossItems: number;
  /* The capital losses among them (Schedule D items), positive. */
  capitalLossItems?: number;
  /* The capital gains among the income items, positive (passThroughInTti.ts). */
  capitalGainItems?: number;
  /* Why the K-1 amounts on the return are not known: a deduction item, a K-1 that waits or a gap. */
  gap?: string;
}

export interface Form8990FilingInfo extends BaseFilingInfo {
  /* Every figure of the form from the facts (figures.ts); Schedule C lines 16a and 16b read it too. */
  form8990?: BusinessInterestFigures;
  form8990PassThrough?: PassThroughOnReturn;
  /* The applicable CFCs, each with its own copy of the form (cfc.ts, cfcCopy.ts; 8990-F4). */
  form8990Cfcs?: CfcForm8990[];
  /* False when the form files only for the CFCs: no copy is the taxpayer's own. */
  form8990OwnFiles?: boolean;
  /* The CFC whose copy this is (cfcCopy.ts selectCopy); undefined on the taxpayer's own. */
  form8990CfcCopy?: CfcForm8990;
  /* The return has a capital loss carryover (line 13). */
  form8990CapitalLossCarryover?: boolean;
}
