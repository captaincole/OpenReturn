import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form2441FilingInfo } from "../2441/filingInfo.js";
import type { Form8863FilingInfo } from "../8863/filingInfo.js";
import type { Form8978FilingInfo } from "../8978/filingInfo.js";
import type { ScheduleRFilingInfo } from "../schedule-r/filingInfo.js";
import type { ColumnInputs } from "./lines.js";

/*
 * One column of lines 1 through 6:
 * - counts: the person can take the credit and made a contribution;
 * - waits: an answer is missing (the form's missingInputs lists it);
 * - blank: the column is not completed (not a joint return, the person cannot
 *   take the credit, or made no contribution).
 */
export type Form8880Column =
  { kind: "counts"; inputs: ColumnInputs } | { kind: "waits" } | { kind: "blank" };

/*
 * Slots read by the Credit Limit Worksheet's upstream credit checks:
 * Schedule 3 lines 1 (Form 1116), 2 (Form 2441), 3 (Form 8863), 6d (Schedule R)
 * and 6l (Form 8978).
 */
export interface Form8880FilingInfo
  extends
    BaseFilingInfo,
    Form1116FilingInfo,
    Form2441FilingInfo,
    Form8863FilingInfo,
    ScheduleRFilingInfo,
    Pick<Form8978FilingInfo, "form8978"> {
  form8880Columns?: { you: Form8880Column; spouse: Form8880Column };
  /* True when a candidate contributor (or unplaced deferral W-2) is on the return (whoFilesByLines.ts). */
  form8880MayFile?: boolean;
  /*
   * Line 8 adds excluded income from Puerto Rico (section 933; Pub. 590-A):
   * the excludedIncome of the puerto_rico.residence fact; "waits" while it is
   * missing; undefined without the fact.
   */
  form8880PuertoRicoExcluded?: number | "waits";
}
