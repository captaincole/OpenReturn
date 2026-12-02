/*
 * What Form 5695 sends to other forms. Line 15: "Also include this amount on
 * Schedule 3 (Form 1040), line 5a". A gap on line 14 is a gap there too, with
 * the same reason; the form's accessor would read it as blank.
 */

import type { FormAccessor } from "../../defineForm.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { numberOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { partILimitOf, type LimitInfo } from "./limits.js";

type Lines = FormAccessor<object>;

const LINE_13 = "form-5695.0.line.13";
const LINE_15 = "form-5695.0.line.15";

/* The evaluator passes every form the merged FilingInfo, which holds this form's slots. */
const asInfo = (info: BaseFilingInfo) => info as LimitInfo;

/* Schedule 3 line 5a: Form 5695 line 15, its gap, or blank when the form does not file or has no Part I. */
export function line5aFrom5695(
  form: Lines,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  if (info.mustFile?.["form-5695"]?.value !== true) return undefined;
  if (numberOrBlank(form[LINE_13]) !== undefined) {
    const limit = partILimitOf(form, asInfo(info));
    if (typeof limit === "object") return unsupported(limit.reason);
  }
  return numberOrBlank(form[LINE_15]);
}
