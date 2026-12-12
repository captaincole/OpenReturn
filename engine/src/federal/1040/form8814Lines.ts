/*
 * MANUAL EDIT: the Form 1040 lines that take Form 8814 amounts. With no Form
 * 8814 each line is what it was (federal/8814/totals.ts withForm8814).
 */

import type { FormAccessor } from "../../defineForm.js";
import { sumOfSentParts, type LineAmount, type PartAmount } from "../../lineAmount.js";
import { numberOrBlank, roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { form5471DividendGap } from "../5471/receivers.js";
import type { BoycottIncome } from "../5713-schedule-c/income.js";
import { withForm8621 } from "../8621/totals.js";
import { figuredForm8814, withForm8814 } from "../8814/totals.js";
import { roundedWithReceived, withReceived } from "../passThrough/receipts.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import type { Form1040 } from "./types.js";

type Form = FormAccessor<Form1040>;

/*
 * Line 3a: qualified dividends, a K-1's qualified dividends
 * (irs-1041k1-inst-2025::sec::box-2b-qualified-dividends::b01), plus each Form
 * 8814 line 9, not its line 2b (irs-8814-inst-2025::sec::line-2b::b01,
 * ::line-9::b01, ::line-3::b06; irs-1040-inst-2025::sec::line-3a::b01). Line
 * 16's worksheet line 2 reads it.
 */
export function line3a(info: Form1040FilingInfo) {
  const own = roundedWithReceived(info.qualifiedDividends, info.passThroughQualifiedDividends);
  if (typeof own === "object") return own;
  return withForm8814(info.form8814Totals, own, (figured) => figured.line9);
}

/*
 * Line 3b: Schedule B line 6 when Schedule B files, whose line 5 lists each
 * K-1's dividends and each Form 8814 line 9 (::line-9::b01); otherwise the
 * ordinary dividends, a K-1's (irs-1041k1-inst-2025::sec::box-2a-ordinary-dividends::b01),
 * plus line 9 (irs-1040-inst-2025::sec::line-3b::b01). Without Schedule B it
 * adds each PFIC's nonexcess distributions, a dividend "on Form 1040, line 3b"
 * (irs-8621-inst-2025::sec::line-15c::b01), cents kept until the total.
 * MANUAL EDIT: a Form 5471 Schedule I with dividends on lines 5a to 5e makes
 * the line a gap (federal/5471/receivers.ts); with none it is what it was.
 * MANUAL EDIT: without Schedule B the line adds an IC-DISC's boycott income as
 * its own part (icDiscBoycottPart); Schedule B lists it on line 5 instead.
 */
export function line3b(form: Form, info: Form1040FilingInfo) {
  const foreignCorporationDividends = form5471DividendGap(info.form5471, info);
  if (foreignCorporationDividends) return foreignCorporationDividends;
  const scheduleB = numberOrBlank(form["schedule-b.0.line.6_total_ordinary_dividends"]);
  if (scheduleB !== undefined) return withForm8814(info.form8814Totals, scheduleB, () => 0);
  if (info.ordinaryDividendsGap !== undefined) {
    return info.mustFile?.["schedule-b"]?.value === true
      ? undefined
      : unsupported(info.ordinaryDividendsGap);
  }
  if (info.ordinaryDividendsWaits === true) return undefined;
  const own = withReceived(info.ordinaryDividends, info.passThroughOrdinaryDividends);
  if (typeof own === "object") return own;
  const withFunds = withForm8621(info.form8621Totals, own, (amounts) => amounts.dividendsUsd);
  if (typeof withFunds === "object") return withFunds;
  const ownAndChildren = withForm8814(
    info.form8814Totals,
    roundDollars(withFunds),
    (figured) => figured.line9,
  );
  // A blank that is not a wait is no dividend: the IC-DISC's part can stand alone.
  const dividends: PartAmount =
    ownAndChildren === undefined && info.form8814Totals?.kind !== "waits" ? "none" : ownAndChildren;
  return sumOfSentParts(dividends, icDiscBoycottPart(info.icDiscBoycottDividend));
}

/*
 * Line 3b's part from an IC-DISC: the boycott income of Schedule C (Form
 * 5713) line 4a(3) or 4b that the shareholder reports, a deemed distribution
 * "taxable as a dividend" (usc-26-2025::sec::s995::b-1;
 * irs-5713-schc-form-2025::sec::other-requirements::b01;
 * federal/5713-schedule-c/income.ts). "none" with no amount.
 */
export function icDiscBoycottPart(income: BoycottIncome | undefined): PartAmount {
  if (income === undefined) return "none";
  if (income === "waits") return undefined;
  if ("gap" in income) return unsupported(income.gap);
  return income.amount === 0 ? "none" : income.amount;
}

/* Line 3c boxes 1 and 2: the child's qualified dividends (line 9) are in lines 3a and 3b. */
export const childDividendsIncluded = (_: unknown, info: Form1040FilingInfo) =>
  (figuredForm8814(info.form8814Totals)?.line9 ?? 0) > 0 ? true : undefined;

/*
 * Form 8814 line 10 on line 7a: only without Schedule D, which otherwise takes
 * it on line 13 (::line-10::b01, ::line-3::b01). Undefined when none.
 */
function childGainOnLine7a(info: Form1040FilingInfo): number | undefined {
  if (info.mustFile?.["schedule-d"]?.value !== false) return undefined;
  return childGainInLine7a(info);
}

/*
 * The child's capital gain in line 7a's total, on either path: directly, or
 * through Schedule D line 13 (irs-1040-inst-2025::sec::line-7b::b01: "If you
 * are including your child's capital gain or (loss) in the total on line 7a").
 */
function childGainInLine7a(info: Form1040FilingInfo): number | undefined {
  const line10 = figuredForm8814(info.form8814Totals)?.line10 ?? 0;
  return line10 > 0 ? line10 : undefined;
}

/* Line 7a without Schedule D: Exception 1's capital gain distributions, plus Form 8814 line 10. */
export function line7aWithoutScheduleD(info: Form1040FilingInfo) {
  const own = roundDollars(info.capitalGainDistributionsNoScheduleD);
  if (info.mustFile?.["schedule-d"]?.value !== false) return own;
  return withForm8814(info.form8814Totals, own, (figured) => figured.line10);
}

export const line7bBindings = {
  // irs-1040-inst-2025::sec::line-7b::b01: Exception 1 applies; the child's distributions count as capital gain distributions.
  "line.7b_schedule_d_not_required": (_: unknown, info: Form1040FilingInfo) =>
    info.capitalGainDistributionsNoScheduleD !== undefined || childGainOnLine7a(info) !== undefined
      ? true
      : undefined,
  // ::line-7b::b01: the child's capital gain is in line 7a: check the box and enter Form 8814 line 10.
  "line.7b_includes_childs_capital_gain": (_: unknown, info: Form1040FilingInfo) =>
    childGainInLine7a(info) === undefined ? undefined : true,
  "line.7b_childs_capital_gain_amount": (_: unknown, info: Form1040FilingInfo) =>
    childGainInLine7a(info),
};

/*
 * Line 16's part from Form 8814: each form's line 15 once, added to the tax
 * on taxable income (irs-1040-inst-2025::sec::line-16::b01,
 * irs-8814-inst-2025::sec::line-15::b01), with box 1 checked. Blank while a
 * child's answer is missing.
 */
export function form8814Tax(info: Form1040FilingInfo): LineAmount {
  const totals = info.form8814Totals;
  if (totals === undefined) return 0;
  if (totals.kind === "unsupported") return unsupported(totals.reason);
  if (totals.kind === "waits") return undefined;
  return totals.line15;
}

export const line16FromForm8814 = (_: unknown, info: Form1040FilingInfo) =>
  (figuredForm8814(info.form8814Totals)?.line15 ?? 0) > 0 ? true : undefined;
