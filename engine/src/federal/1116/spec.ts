/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1116Info } from "./resolveInfo.js";

/* One Form 1116 for each category, the summary copy (Part IV) first (federal/1116/copies.ts). */
export const form1116Spec = makeFormSpec({
  formId: "form-1116",
  shortId: "1116",
  displayName: "Form 1116",
  relativeDir: "federal/1116",
  register,
  resolveInfo: resolve1116Info,
  copies: {
    count: (info) => Math.max(1, info?.foreignTax?.categories.length ?? 1),
    select: (info, index) => info && { ...info, form1116CopyIndex: index },
  },
});
