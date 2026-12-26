/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { nolAttachments } from "../172/requiredAttachments.js";
import { register } from "./bindings.js";
import { resolveSchedule1Info } from "./resolveInfo.js";

export const schedule1Spec = makeFormSpec({
  formId: "schedule-1",
  shortId: "schedule-1",
  displayName: "Schedule 1",
  relativeDir: "federal/schedule-1",
  register,
  resolveInfo: resolveSchedule1Info,
  attachments: nolAttachments,
});
