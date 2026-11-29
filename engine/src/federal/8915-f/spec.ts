/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8915FInfo } from "./resolveInfo.js";

export const form8915FSpec = makeFormSpec({
  formId: "form-8915-f",
  shortId: "8915-f",
  displayName: "Form 8915-F",
  relativeDir: "federal/8915-f",
  register,
  resolveInfo: resolve8915FInfo,
  // One Form 8915-F for each person and item B year (8915-f/resolveInfo.ts).
  copies: {
    count: (info) => info?.form8915FCopies?.length ?? 1,
    select: (info, index) => info && { ...info, form8915FCopyIndex: index },
  },
});
