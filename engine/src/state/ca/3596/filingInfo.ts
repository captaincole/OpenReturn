import type { CaEitcDueDiligenceFactValue, CaEitcPreparerFactValue } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/*
 * FTB 3596 reads the paid preparer's statements here, and two things the
 * return itself settles: whether it reports self-employment income (line 8's
 * N/A) and how many qualifying children the EITC is claimed for (lines 9b
 * and 9c are skipped with none). A field of a stated fact that is not stated
 * or not well formed is undefined.
 */
export interface Form3596FilingInfo extends BaseFilingInfo {
  /* Line 1, as stated; undefined while the fact is not stated. */
  caEitcPreparer?: Partial<CaEitcPreparerFactValue>;
  /* Lines 2 to 10, as stated; undefined while the fact is not stated. */
  caEitcDueDiligence?: Partial<CaEitcDueDiligenceFactValue>;
  /*
   * Line 8: the return reports self-employment income or net farm profit
   * (loss): a Schedule C business, a Schedule F farm, or a Schedule K-1
   * (Form 1065) box 14 code A amount (ca-3596-inst-2025::sec::line-8::b01).
   */
  caEitcSelfEmploymentReported?: boolean;
  /* FTB 3514's qualifying children; undefined while a child's test waits on an answer. */
  caEitcQualifyingChildren?: number;
}
