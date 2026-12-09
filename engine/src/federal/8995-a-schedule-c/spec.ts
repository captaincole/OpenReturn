/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { copyCountForBusinesses } from "../8995-a/lines.js";
import { register } from "./bindings.js";
import { resolve8995AScheduleCInfo } from "./resolveInfo.js";
import { scheduleCLinesVerdict } from "./whoFilesByLines.js";

export const form8995AScheduleCSpec = makeFormSpec({
  formId: "form-8995-a-schedule-c",
  shortId: "8995-a-schedule-c",
  displayName: "Schedule C (Form 8995-A)",
  relativeDir: "federal/8995-a-schedule-c",
  register,
  resolveInfo: resolve8995AScheduleCInfo,
  // A business with a profit can have a QBI loss: line 3 above 0 (whoFilesByLines.ts).
  filesWhenItsLines: scheduleCLinesVerdict,
  /*
   * "If you have more than three trades, businesses, or aggregations, complete
   * and attach as many Schedules C as needed"
   * (irs-8995a-schc-face-2025::sec::face-page-1::b01). Copy 0 holds rows 1–3
   * and summary lines 2–6; each later copy holds the next three rows.
   */
  copies: {
    count: (info) => copyCountForBusinesses(info?.qbiBusinesses?.length ?? 0),
    select: (info, index) => info && { ...info, form8995AScheduleCCopyIndex: index },
    laterCopyPages: [0],
  },
});
