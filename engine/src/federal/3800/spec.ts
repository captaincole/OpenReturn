/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { form3800CopyCount, form3800SourceRows } from "./breakdown.js";
import { resolve3800Info } from "./resolveInfo.js";

export const form3800Spec = makeFormSpec({
  formId: "form-3800",
  shortId: "3800",
  displayName: "Form 3800",
  relativeDir: "federal/3800",
  register,
  resolveInfo: resolve3800Info,
  // More than 15 Part V or 35 Part VI rows: more copies of pages 8 and 9 (3800/breakdown.ts).
  copies: {
    count: (info) => form3800CopyCount(form3800SourceRows(info?.form3800Sources)),
    select: (info, index) => info && { ...info, form3800CopyIndex: index },
    laterCopyPages: [7, 8],
  },
});
