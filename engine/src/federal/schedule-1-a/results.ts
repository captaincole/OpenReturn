/*
 * What Schedule 1-A sends to other forms besides line 38: the part of one
 * business's qualified tips that line 13 deducts, which its QBI leaves out
 * (qbi/lines.ts, businessQbi).
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import { numberOrBlank } from "../../money.js";
import type { Schedule1AFilingInfo } from "./filingInfo.js";
import { businessTipsAllowed } from "./lines.js";

type ReturnAccessor = { readonly [fieldId: string]: unknown };

const LINE_6 = "schedule-1-a.0.line.6_total_qualified_tips";
const LINE_13 = "schedule-1-a.0.line.13_qualified_tips_deduction";

export type Schedule1AResultInfo = BaseFilingInfo & Pick<Schedule1AFilingInfo, "schedule1A">;

/*
 * DECISION (2026-12-01, by the author, schedule-1-a-3): the Form 8995-A
 * instructions say "Do not include in QBI amounts that were deducted under IRC
 * 224 for qualified tips" (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b02);
 * the Form 8995 instructions leave out "Tip income under section 224 that is
 * excluded from the net profit of the trade or business"
 * (irs-8995-inst-2025::sec::determining-your-qualified-business::b02). Neither
 * says which tips line 13 deducts when the $25,000 limit or the phase-out
 * (lines 7 to 12) cuts line 6, which holds employee and business tips together.
 * The engine takes the amount deducted, line 13, and gives each business the
 * share its column (j) holds in line 6, because line 13 limits all the tips
 * alike and the form names no order.
 *
 * The deducted tips of one business, unrounded: line 13 times the business's
 * column (j) over line 6. 0 when Schedule 1-A does not file or the business has
 * no qualified tips; undefined while a line it reads waits.
 */
export function tipsDeductedForBusiness(
  businessKey: string,
  form: ReturnAccessor,
  info: Schedule1AResultInfo,
): number | undefined {
  const files = info.mustFile?.["schedule-1-a"]?.value;
  if (files === false) return 0;
  const rows = info.schedule1A?.businessTips;
  if (rows === undefined) return files === true ? undefined : 0;
  const row = rows.find((each) => each.businessKey === businessKey);
  const allowed = row === undefined ? 0 : businessTipsAllowed(row);
  if (allowed <= 0) return 0;
  const line6 = numberOrBlank(form[LINE_6]);
  const line13 = numberOrBlank(form[LINE_13]);
  if (line6 === undefined || line13 === undefined) return undefined;
  return line6 > 0 ? (line13 * allowed) / line6 : 0;
}
