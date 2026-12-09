import type { CaEitcDueDiligenceFactValue, CaEitcPreparerFactValue } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { Form3514FilingInfo } from "../3514/filingInfo.js";

/*
 * FTB 3596 reads the paid preparer's statements here, and two things the
 * return itself settles: whether it reports self-employment income (line 8's
 * N/A) and how many qualifying children the EITC is claimed for (lines 9b
 * and 9c are skipped with none). A field of a stated fact that is not stated
 * or not well formed is undefined. whoFilesByLines reads FTB 3514's slots to
 * tell no-credit from waiting when FTB 3514 line 20 is blank.
 */
export interface Form3596FilingInfo
  extends BaseFilingInfo, Omit<Form3514FilingInfo, keyof BaseFilingInfo> {
  /* A California return (Form 540, 540 2EZ, or 540NR) with a paid preparer statement (whoFilesByLines.ts). */
  form3596MayFile?: boolean;
  /* Line 1, as stated; undefined while the fact is not stated. */
  caEitcPreparer?: Partial<CaEitcPreparerFactValue>;
  /* Lines 2 to 10, as stated; undefined while the fact is not stated. */
  caEitcDueDiligence?: Partial<CaEitcDueDiligenceFactValue>;
  /*
   * Line 8: the return reports self-employment income or net farm profit
   * (loss): a Schedule C business, a Schedule F farm, Schedule SE church
   * employee income ($108.28+, not exempt), or a Schedule K-1 (Form 1065)
   * box 14 code A amount (ca-3596-inst-2025::sec::line-8::b01).
   */
  caEitcSelfEmploymentReported?: boolean;
  /* FTB 3514's qualifying children; undefined while a child's test waits on an answer. */
  caEitcQualifyingChildren?: number;
}
