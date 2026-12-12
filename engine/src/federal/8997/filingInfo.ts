import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8997Lines } from "./lines.js";

export interface Form8997FilingInfo extends BaseFilingInfo {
  /* The printed form; undefined when it does not file or with a gap. */
  form8997?: Form8997Lines;
  /* Why every line of the form is unsupported (a fact that cannot fill its rows). */
  form8997Gap?: string;
  /*
   * Schedule D's question, "Did you dispose of any investment(s) in a qualified
   * opportunity fund during the tax year?" Undefined when nothing answers it.
   */
  qofDisposal?: boolean;
  /*
   * Schedule D line 3 (short-term) and line 10 (long-term), column (g): the
   * code Y inclusions less the code Z deferrals of the year, from the same
   * amounts as Form 8997 Parts II and III. Absent in a column with no such row.
   */
  qofColumnG?: { shortTerm?: number; longTerm?: number };
  /*
   * The 28% Rate Gain Worksheet's line 1 part from the code D (collectibles)
   * rows: the long-term inclusion less the deferral. Absent with no such row.
   */
  qofCollectiblesGain?: number;
  /* Why Schedule D line 3 or line 10 cannot be figured: a QOF fact the form cannot read. */
  qofScheduleDGaps?: { shortTerm?: string; longTerm?: string };
  /* Why Form 8949 Part I or Part II column (g) misses rows: the code Z, Y and O rows it does not print. */
  qofForm8949Gaps?: { shortTerm?: string; longTerm?: string };
  /* Why Form 4797 line 7 and on and Schedule D line 11 cannot be figured: a section 1231 deferral or inclusion. */
  qofSection1231Gap?: string;
  /*
   * Section 1256 gain is deferred into a QOF this year (code A): Form 6781 lines
   * 8 and 9 go on Form 8949, not Schedule D lines 4 and 11 (schedule-d/form6781Rows.ts).
   */
  qofSection1256Deferred?: boolean;
}
