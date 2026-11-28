/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8995AScheduleAInfo } from "./resolveInfo.js";

export const form8995AScheduleASpec = makeFormSpec({
  formId: "form-8995-a-schedule-a",
  shortId: "8995-a-schedule-a",
  displayName: "Schedule A (Form 8995-A)",
  relativeDir: "federal/8995-a-schedule-a",
  register,
  resolveInfo: resolve8995AScheduleAInfo,
});
