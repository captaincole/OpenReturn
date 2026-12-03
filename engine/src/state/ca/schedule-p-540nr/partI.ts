/*
 * Schedule P (540NR) Part I lines whose Schedule P (540) rule reads an amount
 * that differs on this return. Each runs Schedule P (540)'s rule
 * (runScheduleP540, fromScheduleP.ts) with this return's amount, so the rule
 * has one source:
 * - line 2 subtracts a servicemember's military pay from federal AGI (law
 *   audit schedule-p-540nr-F1), and line 15 waits on that pay;
 * - line 7 takes the gap of investment interest on federal Schedule E (F4);
 * - line 19 combines a blank line 14 as nothing for an itemizer (F6), and
 *   waits on the AMTI exclusion of an owner of a trade or business (F19);
 * - lines 21, 22 and 24 read the California filing status.
 */

import { readPastGap, valueOrGap } from "../../../defineForm.js";
import { numberOrBlank, roundDollars } from "../../../money.js";
import { unsupported } from "../../../types.js";
import { itemizesForCalifornia } from "../schedule-p/bindings.js";
import { isGap } from "../schedule-p/gaps.js";
import type { ScheduleP } from "../schedule-p/types.js";
import type { ScheduleP540NRFilingInfo } from "./filingInfo.js";
import { asScheduleP, runScheduleP540, type Bind } from "./fromScheduleP.js";
import { investmentInterestGap } from "./partII.js";

type Info = ScheduleP540NRFilingInfo;

/* The military pay of a servicemember domiciled outside California, when this return has one. */
const militaryPayOf = (info: Info): number | "waits" | undefined => {
  if (info.caServicememberOutsideCa !== true) return undefined;
  return info.caMilitaryPay === undefined ? "waits" : roundDollars(info.caMilitaryPay);
};

/*
 * Line 2: "If you are a military servicemember domiciled outside of
 * California, subtract your military pay from your federal AGI"
 * (ca-540nr-sched-p-inst-2025::sec::part-i-alternative-minimum-taxable-income::b01),
 * as R&TC 17140.5(d) defines AGI for a servicemember not domiciled in
 * California (ca-rtc-2025::sec::s17140.5::d). The 2.5% of Schedule P (540)
 * line 2 is taken of that AGI. It waits while the pay is not stated.
 */
const line2: Bind = (form, info) => {
  const pay = militaryPayOf(info);
  if (pay === "waits") return undefined;
  const agi = numberOrBlank(form["form-540nr.1.line.13_federal_agi"]);
  const replaced =
    pay === undefined || agi === undefined ? {} : { "form-540.line.13_federal_agi": agi - pay };
  return runScheduleP540("0.line.2_medical_dental_expenses", form, info, replaced);
};

const MILITARY_PAY_IN_TAXABLE_INCOME =
  "Form 540NR line 19 still includes the military pay of a servicemember domiciled outside California: Schedule CA (540NR) line 1a column B does not subtract that pay (the MPA) yet, and Part I line 15 takes Form 540NR line 19.";

/*
 * Line 15: Form 540NR line 19 (ca-540nr-sched-p-inst-2025::sec::line-15-taxable-income::b01).
 * The military pay of a servicemember domiciled outside California "is
 * excluded from AGI from all sources" through Schedule CA (540NR) line 1a
 * column B (ca-540nr-sched-ca-inst-2025::sec::a-total-amount-from-federal-form-s-w-2-box-1::b01).
 * While that column holds less than the stated pay, Form 540NR line 19 still
 * holds it, and this line is a gap. It waits while the pay is not stated.
 */
const line15: Bind = (form, info) => {
  const pay = militaryPayOf(info);
  if (pay === "waits") return undefined;
  if (pay !== undefined && pay > 0) {
    const subtracted = readPastGap(
      form,
      "schedule-ca-540nr.0.line.1a_subtractions",
      "its gap is a column B with nothing in it; the comparison with the stated pay decides",
    );
    if ((numberOrBlank(subtracted) ?? 0) < pay) return unsupported(MILITARY_PAY_IN_TAXABLE_INCOME);
  }
  return runScheduleP540("0.line.15_taxable_income", form, info);
};

/* Line 7: the gap of an investment interest the engine does not refigure, else Schedule P (540)'s rule. */
const line7: Bind = (form, info) =>
  investmentInterestGap(form, info) ??
  runScheduleP540("0.line.7_investment_interest_adjustment", form, info);

const LINE_14 = "0.line.14_total_adjustments_preferences";

/*
 * Line 19: "Combine line 14 through line 18" (the form). Line 14 of an
 * itemizer with no entry on lines 1 to 13 (gifts and mortgage interest only)
 * is blank: there is nothing to combine, so line 19 takes it as 0 (law audit
 * schedule-p-540nr-F6; Schedule P (540)'s rule reads a blank line 14 of an
 * itemizer as one that waits on FTB 3526, which this return never figures).
 * Line 19 waits while line 15 waits, and while the AMTI exclusion of an owner
 * of a trade or business is not stated: "Qualified taxpayers must exclude
 * income from any trade or business when figuring AMTI"
 * (ca-540nr-sched-p-inst-2025::sec::line-17-amti-exclusion::b01), so a blank
 * line 17 is not known to be none.
 */
const line19: Bind = (form, info) => {
  if (info.caAmtiExclusionWaits === true || militaryPayOf(info) === "waits") return undefined;
  const line14 = valueOrGap(form, LINE_14);
  const nothingOnLines1To13 =
    !isGap(line14) &&
    numberOrBlank(line14) === undefined &&
    itemizesForCalifornia(asScheduleP(form), info) === true;
  const replaced = nothingOnLines1To13 ? { [LINE_14]: 0 } : {};
  return runScheduleP540("1.line.19_combine_lines_14_through_18", form, info, replaced);
};

/*
 * Lines 21, 22 and 24 read the filing status (the married/RDP filing
 * separately addition, the exemption): on this return, the California one.
 */
const withCaliforniaStatus =
  (field540: keyof ScheduleP): Bind =>
  (form, info) =>
    runScheduleP540(field540, form, {
      ...info,
      filingStatus: info.californiaFilingStatus ?? info.filingStatus,
    });

export const PART_I_BINDINGS: Readonly<Record<string, Bind>> = {
  "0.line.2_medical_dental_expenses": line2,
  "0.line.7_investment_interest_adjustment": line7,
  "0.line.15_taxable_income": line15,
  "0.line.19_combine_lines_14_through_18": line19,
  "0.line.21_alternative_minimum_taxable_income": withCaliforniaStatus(
    "1.line.21_alternative_minimum_taxable_income",
  ),
  "1.line.22_exemption_amount": withCaliforniaStatus("1.line.22_exemption_amount"),
  "1.line.24_total_tentative_minimum_tax": withCaliforniaStatus("1.line.24_tentative_minimum_tax"),
};
