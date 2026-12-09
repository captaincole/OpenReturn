/*
 * Form 8880's `filesWhenItsLines` (spec.ts; the mechanism is filesWhenItsLines.ts
 * at the engine's root). Form 8880 does not change Form 1040 line 11a (it is a
 * nonrefundable credit on Schedule 3 line 4). When agiFloor is undefined (an
 * open business, rental or HSA amount) or over the limit because of Schedule 1
 * deductions or losses (student loan interest, educator expenses, early
 * withdrawal penalty, NOL, Form 4797 loss, etc.), this test checks settled
 * Form 1040 line 11a against the filing-status AGI ceiling
 * (irs-8880-form-2025::sec::face-page-1::b01, ::who-can-take-this-credit::b01).
 */

import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import type { Form8880FilingInfo } from "./filingInfo.js";
import { agiLimit } from "./lines.js";

/*
 * Files when an eligible contributor (or unplaced deferral W-2) is on the
 * return and settled Form 1040 line 11a is at or below the filing-status AGI
 * limit. Waits while Form 1040 line 11a is blank or a gap.
 */
export function form8880LinesVerdict(lines: LineLookup, info: Form8880FilingInfo): LinesVerdict {
  if (info.form8880MayFile !== true) return "does_not_file";
  const line11a = lines("form-1040.line.11a");
  if (line11a === undefined || !line11a.ok || typeof line11a.value !== "number") return "waits";
  return line11a.value <= agiLimit(info.filingStatus ?? "married_filing_jointly")
    ? "files"
    : "does_not_file";
}
