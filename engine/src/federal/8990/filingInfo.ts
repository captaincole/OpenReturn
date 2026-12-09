import type { BaseFilingInfo } from "../../filingInfo.js";
import type { BusinessInterestFigures } from "./figures.js";

/* K-1 amounts as they reach the return, for lines 12 and 19 (resolveInfo.ts). */
export interface PassThroughOnReturn {
  /* Line 19: income and gain items, positive. */
  incomeItems: number;
  /* Line 12: loss items, positive. */
  lossItems: number;
  /* The capital losses among them (Schedule D items), positive. */
  capitalLossItems?: number;
  /* Why the K-1 amounts on the return are not known: a deduction item, a K-1 that waits or a gap. */
  gap?: string;
}

export interface Form8990FilingInfo extends BaseFilingInfo {
  /* Every figure of the form from the facts (figures.ts); Schedule C lines 16a and 16b read it too. */
  form8990?: BusinessInterestFigures;
  form8990PassThrough?: PassThroughOnReturn;
  /* The applicable CFCs whose own Form 8990 the engine does not figure (cfc.ts, line A). */
  form8990Cfcs?: string[];
  /* The return has a capital loss carryover (line 13). */
  form8990CapitalLossCarryover?: boolean;
}
