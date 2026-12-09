/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import type { Schedule3FilingInfo } from "./filingInfo.js";
import { NET_PTC_ID } from "./partTwo.js";
import { resolveSchedule3Info } from "./resolveInfo.js";

/*
 * Form 8962 line 26 (net PTC > 0) goes on Schedule 3 line 9
 * (irs-8962-face-2025::sec::face-part-ii::b02). The resolver cannot see line 26,
 * so Schedule 3 files by its settled lines whenever Form 8962 figures a positive net PTC.
 */
function schedule3LinesVerdict(lines: LineLookup, info: Schedule3FilingInfo): LinesVerdict {
  if (info.mustFile?.["form-8962"]?.value !== true) return "does_not_file";
  const netPtc = lines(NET_PTC_ID);
  return netPtc?.ok && typeof netPtc.value === "number" && netPtc.value > 0
    ? "files"
    : "does_not_file";
}

export const schedule3Spec = makeFormSpec({
  formId: "schedule-3",
  shortId: "schedule-3",
  displayName: "Schedule 3",
  relativeDir: "federal/schedule-3",
  register,
  resolveInfo: resolveSchedule3Info,
  filesWhenItsLines: schedule3LinesVerdict,
});
