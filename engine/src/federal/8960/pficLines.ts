/*
 * MANUAL EDIT: the Form 8960 lines for a PFIC (Form 8621) and a CFC (Forms
 * 5471 and 8992). The election box is in elections.ts.
 */

import type { FormAccessor } from "../../defineForm.js";
import { sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { cfcLine6, election1411gBox } from "./elections.js";
import type { Form8960FilingInfo } from "./filingInfo.js";
import { qefEarningsDistributions } from "./pficMagi.js";
import type { Form8960 } from "./types.js";

const LINE_5B =
  "Gains/losses excluded from NII (non-section 1411 trade or business, NUA, capital loss carryforward adjustments) — no scenario or facts modeled yet.";

const isNonZero = (value: unknown) => typeof value === "number" && value !== 0;
const isAboveZero = (value: unknown) => typeof value === "number" && value > 0;

/*
 * Signs of the line 5b items the engine does not figure (the Lines 5a–5d
 * worksheet, irs-8960-inst-2025::sec::line-5b-net-gain-or-loss-from-disposition-of::b05–b07):
 * a trade or business on Schedule 1 lines 3, 5 or 6 (worksheet lines 2(a) to
 * 2(d)), a pension or annuity that may hold employer securities (2(e), NUA),
 * and a capital loss carried in or out (2(h) and 2(i)). With Form 4797 on the
 * return, line5b.ts figures lines 2(a) and 2(b) from its sales, so a trade or
 * business is not a sign then.
 */
function otherLine5bItems(form: FormAccessor<Form8960>, info: Form8960FilingInfo): boolean {
  const business =
    info.form4797Activities === undefined &&
    ["schedule-1.0.line.3", "schedule-1.0.line.5", "schedule-1.0.line.6"].some((fieldId) =>
      isNonZero(form[fieldId]),
    );
  const carryIn = [
    "schedule-d.0.line.6_short_term_loss_carryover",
    "schedule-d.0.line.14_long_term_loss_carryover",
  ].some((fieldId) => isAboveZero(form[fieldId]));
  const carryOut =
    typeof form["schedule-d.1.line.16_combined_gain_loss"] === "number" &&
    (form["schedule-d.1.line.16_combined_gain_loss"] as number) < 0;
  return business || carryIn || carryOut || isAboveZero(form["form-1040.line.5a"]);
}

/*
 * Line 5b: "Use line 5b to deduct inclusions under section 1293(a)(1)(B) that
 * are allowed on line 5a" (irs-8960-inst-2025::sec::line-6-adjustments-to-investment-income-for::b05):
 * a QEF's line 7c without a section 1.1411-10(g) election (worksheet line 2(f)),
 * which is in line 5a through Schedule D. With the election the gain stays on
 * line 5a, and 2(f) is 0. The worksheet's other items are not figured: on a
 * return with a fund fact the line is the 2(f) amount (blank when 0), unless
 * the return shows a sign of another item (otherLine5bItems). line5b.ts adds
 * the Form 4797 part.
 */
export function pficLine5b(
  form: FormAccessor<Form8960>,
  info: Form8960FilingInfo,
  totals: NonNullable<Form8960FilingInfo["form8621Totals"]>,
): number | Unsupported | undefined {
  if (totals.gap !== undefined) return unsupported(totals.gap);
  if (otherLine5bItems(form, info)) return unsupported(LINE_5B);
  const excluded = totals.amounts.netInvestmentIncomeGainExcluded;
  return excluded > 0 ? -excluded : undefined;
}

/*
 * Line 6 (::b02–b03): a section 1296 inclusion or deduction, every excess
 * distribution and gain of a section 1291 fund, and a QEF's line 6c with a
 * section 1.1411-10(g) election: PFIC income no other Form 8960 line holds.
 * Plus the CFC inclusions with the election (elections.ts), and a QEF's
 * distributions of earnings taxed before without it (::b04, pficMagi.ts;
 * waits while that answer is missing). "If you own stock ... in a CFC or PFIC
 * ..., use line 6 for adjustments" (::b01): with neither, or no adjustment,
 * the line is blank.
 */
function line6(_: unknown, info: Form8960FilingInfo): number | Unsupported | undefined {
  const totals = info.form8621Totals;
  if (totals?.gap !== undefined) return unsupported(totals.gap);
  const cfc = cfcLine6(info);
  if (typeof cfc === "object") return cfc;
  const qefDistributions = qefEarningsDistributions(info);
  if (qefDistributions === undefined) return undefined;
  const addition = sum(totals?.amounts.netInvestmentIncomeAddition, cfc, qefDistributions);
  return addition === 0 ? undefined : addition;
}

export const pficBindings = {
  "0.header.election_1411_10g": election1411gBox,
  "0.line.6": line6,
};
