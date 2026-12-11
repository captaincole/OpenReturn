/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { scheduleCAttachments } from "./requiredAttachments.js";
import { resolveScheduleCInfo } from "./resolveInfo.js";

export const scheduleCSpec = makeFormSpec({
  formId: "schedule-c",
  shortId: "schedule-c",
  displayName: "Schedule C",
  relativeDir: "federal/schedule-c",
  register,
  resolveInfo: resolveScheduleCInfo,
  attachments: scheduleCAttachments,
  copies: {
    count: (info) => info?.businesses?.length ?? 1,
    select: (info, index) => info && { ...info, scheduleCCopyIndex: index },
  },
});
