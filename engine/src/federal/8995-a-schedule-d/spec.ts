/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8995AScheduleDInfo } from "./resolveInfo.js";

export const form8995AScheduleDSpec = makeFormSpec({
  formId: "form-8995-a-schedule-d",
  shortId: "8995-a-schedule-d",
  displayName: "Schedule D (Form 8995-A)",
  relativeDir: "federal/8995-a-schedule-d",
  register,
  resolveInfo: resolve8995AScheduleDInfo,
});
