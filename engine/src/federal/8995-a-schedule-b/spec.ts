/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8995AScheduleBInfo } from "./resolveInfo.js";

export const form8995AScheduleBSpec = makeFormSpec({
  formId: "form-8995-a-schedule-b",
  shortId: "8995-a-schedule-b",
  displayName: "Schedule B (Form 8995-A)",
  relativeDir: "federal/8995-a-schedule-b",
  register,
  resolveInfo: resolve8995AScheduleBInfo,
});
