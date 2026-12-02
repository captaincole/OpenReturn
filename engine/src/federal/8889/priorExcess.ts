/*
 * Form 8889 line 13 also takes the prior-year excess that this year's room
 * absorbs: "Also include on your 2025 Form 8889, line 13, the smaller of:
 * Form 5329, line 43; or The excess, if any, of Form 5329, line 42, over Form
 * 5329, line 44" (irs-5329-inst-2025::sec::line-43::b01). Form 5329 figures
 * Part VII for the taxpayer's Form 8889 only (5329/accounts.ts), so the
 * taxpayer's copy takes it, and so does the total on Schedule 1 line 13.
 */

import type { Unsupported } from "../../types.js";
import { hsaAbsorbedPriorExcess } from "../5329/receivers.js";
import type { Form8889FilingInfo } from "./filingInfo.js";
import { holderOfCopy, linesOfCopy, sumOverCopies } from "./results.js";

type ReturnFields = { readonly [fieldId: string]: unknown };

const LINE_13 = "0.line.13_hsa_deduction";

/* Line 13 of the copy being evaluated, with the absorbed excess on the taxpayer's copy. */
export function line13OfCopy(
  form: ReturnFields,
  info: Form8889FilingInfo,
): number | Unsupported | undefined {
  const line13 = linesOfCopy(info)[LINE_13];
  if (typeof line13 !== "number" || holderOfCopy(info)?.owner !== "taxpayer") return line13;
  return line13 + hsaAbsorbedPriorExcess(form);
}

/* Schedule 1 line 13: line 13 of every Form 8889, with the absorbed excess. */
export function line13OverCopies(
  form: ReturnFields,
  info: Form8889FilingInfo,
): number | Unsupported {
  const total = sumOverCopies(info, LINE_13);
  return typeof total === "number" ? total + hsaAbsorbedPriorExcess(form) : total;
}
