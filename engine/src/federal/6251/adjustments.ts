/*
 * Form 6251 Part I lines 2b, 2d, 2e, 2f, 2h, 2j to 2t and 3, and the gaps of
 * Part I. Each stated adjustment is the taxpayer's own AMT refiguring
 * (facts/kinds/alternativeMinimumTax.ts); a line prints only with an amount.
 * Gaps are found from the filing info alone, so a reader on another form
 * (amtGap, foreignTaxCredit.ts) finds them too.
 */

import type { FormAccessor } from "../../defineForm.js";
import { ISO_SOLD_IN_YEAR_UNSUPPORTED } from "../../isoSpread.js";
import { numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { standardDeductionOnReturn } from "../1040/deductions.js";
import { withForm8814 } from "../8814/totals.js";
import { amtSubtraction } from "../8864/receivers.js";
import { line8aHold, type Info as NolDeductionInfo } from "../schedule-1/nolDeduction.js";
import type { AmtStatedAdjustments, Form6251FilingInfo } from "./filingInfo.js";
import { atnoldAllowed, line2tPreference } from "./lines.js";
import type { Form6251 } from "./types.js";

/* The info the bindings read: the form's own, and Schedule 1 line 8a's hold (line 2e). */
export type AmtInfo = Form6251FilingInfo & NolDeductionInfo;
type Form = FormAccessor<Form6251>;
export type Value = number | Unsupported | undefined;

const TRUST_STATEMENT_GAP =
  "A Schedule K-1 (Form 1041) has box 12 code G, H or I: the amount goes on the line of Form 6251 that the trust's statement names (irs-1041k1-inst-2025::sec::box-12-alternative-minimum-tax-items::b01), and the engine does not read that statement.";

const adjustmentsOf = (info: AmtInfo): AmtStatedAdjustments => info.amtAdjustments ?? {};

/* A stated amount as the line prints it: whole dollars, blank when 0 or unstated. */
const asStated = (amount: number | undefined): number | undefined => {
  const rounded = roundDollars(amount);
  return rounded === undefined || rounded === 0 ? undefined : rounded;
};
/* A stated positive amount the line enters as a negative one. */
const asNegative = (amount: number | undefined): number | undefined => {
  const rounded = asStated(amount);
  return rounded === undefined ? undefined : -rounded;
};

/* Line 2e's gap: Schedule 1 line 8a is a gap (nolDeduction.ts). */
function line2eGap(info: AmtInfo): Unsupported | undefined {
  const hold = line8aHold(0, info);
  return typeof hold === "object" ? hold : undefined;
}

/* Line 2g's gap: Form 8814's totals are a gap. */
function line2gGap(info: AmtInfo): Unsupported | undefined {
  const childInterest = withForm8814(info.form8814Totals, 0, () => 0);
  return typeof childInterest === "object" ? childInterest : undefined;
}

/* Line 2j's gap: a trust K-1 stopped at a limit or holds an item with no route. */
const line2jGap = (info: AmtInfo): Unsupported | undefined =>
  info.trustAmtItems?.kind === "unsupported" ? unsupported(info.trustAmtItems.reason) : undefined;

/* Line 3's gaps: Form 8864's income, and a trust code G to I. */
function line3Gap(info: AmtInfo): Unsupported | undefined {
  const biodiesel = amtSubtraction(info);
  if (typeof biodiesel === "object") return biodiesel;
  const trust = info.trustAmtItems;
  return trust?.kind === "received" && trust.statementCodes.length > 0
    ? unsupported(TRUST_STATEMENT_GAP)
    : undefined;
}

/*
 * The first gap among lines 1b to 3, or undefined. Line 4 and the lines after
 * it show it: a line the engine cannot figure never counts as zero there.
 */
export function partIGap(info: AmtInfo): Unsupported | undefined {
  return (
    line2eGap(info) ??
    line2gGap(info) ??
    (info.isoSharesSoldInYear ? unsupported(ISO_SOLD_IN_YEAR_UNSUPPORTED) : undefined) ??
    line2jGap(info) ??
    line3Gap(info)
  );
}

/* A line of Part I waits on an answer (line 2c's carryovers are in bindings.ts). */
export function partIWaits(info: AmtInfo): boolean {
  const adjustments = adjustmentsOf(info);
  const wellsWait =
    adjustments.oilGasWells !== undefined && adjustments.independentProducer === undefined;
  return wellsWait || info.trustAmtItems?.kind === "waiting";
}

/*
 * Line 2b (irs-6251-inst-2025::sec::line-2b-refund-of-taxes::b01): "Include any
 * refund from Schedule 1 (Form 1040), line 1, that is attributable to state or
 * local income taxes", plus the stated refunds of the other listed taxes on
 * Schedule 1 line 8z, "as a negative amount". Schedule 1 line 1 holds only such
 * refunds. Line 2b takes out what line 1b took in: while Schedule 1 line 1 has
 * no rule it reads as blank, line 1b holds no refund, and its part here is blank too.
 */
export function line2b(form: Form, info: AmtInfo): Value {
  const scheduleOneLine1 = numberOrBlank(form["schedule-1.0.line.1"]);
  const refunds = sumOrBlank(
    scheduleOneLine1 !== undefined && scheduleOneLine1 > 0 ? scheduleOneLine1 : undefined,
    adjustmentsOf(info).taxRefundsOnLine8z,
  );
  return asNegative(refunds);
}

/* Line 2d (::line-2d-depletion::b01): the regular tax deduction less the AMT one. */
export const line2d = (info: AmtInfo): Value => asStated(adjustmentsOf(info).depletion);

/*
 * Line 2e (form face, irs-6251-face-2025::sec::face-part-i::b01): "Net operating
 * loss deduction from Schedule 1 (Form 1040), line 8a. Enter as a positive
 * amount." The engine keeps line 8a positive (schedule-1/nolDeduction.ts). Its
 * gap is a gap here; blank while it waits.
 */
export function line2e(form: Form, info: AmtInfo): Value {
  const value = form["schedule-1.0.line.8a"];
  const hold = line8aHold(value, info);
  if (hold === "waiting") return undefined;
  if (hold !== undefined) return hold;
  const deduction = numberOrBlank(value);
  return deduction !== undefined && deduction > 0 ? deduction : undefined;
}

/* Lines 1b through 3 as the form adds them, without the lines named. */
const PART_I_LINES = [
  "0.line.1b_taxable_income_start",
  "0.line.2a_taxes_or_standard_deduction",
  "0.line.2b_tax_refund",
  "0.line.2c_investment_interest_expense",
  "0.line.2d_depletion",
  "0.line.2e_net_operating_loss_deduction",
  "0.line.2f_alternative_tax_nol_deduction",
  "0.line.2g_private_activity_bond_interest",
  "0.line.2h_qualified_small_business_stock",
  "0.line.2i_incentive_stock_options",
  "0.line.2j_estates_and_trusts",
  "0.line.2k_disposition_of_property",
  "0.line.2l_post_1986_depreciation",
  "0.line.2m_passive_activities",
  "0.line.2n_loss_limitations",
  "0.line.2o_circulation_costs",
  "0.line.2p_long_term_contracts",
  "0.line.2q_mining_costs",
  "0.line.2r_research_experimental_costs",
  "0.line.2s_pre_1987_installment_sales",
  "0.line.2t_intangible_drilling_costs",
  "0.line.3_other_adjustments",
] as const satisfies ReadonlyArray<keyof Form6251>;

type PartILine = (typeof PART_I_LINES)[number];

export const partILines = (): ReadonlyArray<PartILine> => PART_I_LINES;

/* The total of lines 1b through 3 without the lines left out; undefined while line 1b is. */
function linesOneToThreeWithout(form: Form, leftOut: ReadonlyArray<PartILine>): number | undefined {
  if (numberOrBlank(form["0.line.1b_taxable_income_start"]) === undefined) return undefined;
  return sum(...PART_I_LINES.filter((line) => !leftOut.includes(line)).map((line) => form[line]));
}

/*
 * Line 2f (::line-2f-alternative-tax-net-operating-loss::b01–b03): the ATNOLD,
 * limited to 90% of lines 1b through 3 figured with line 2f as zero (lines.ts),
 * entered as a negative amount. Line 2d is stated after this limit, so its
 * tentative amount is the line itself.
 */
export function line2f(form: Form, info: AmtInfo): Value {
  const adjustments = adjustmentsOf(info);
  const carryover = asStated(adjustments.atnolCarryover);
  if (carryover === undefined) return undefined;
  const base = linesOneToThreeWithout(form, ["0.line.2f_alternative_tax_nol_deduction"]);
  if (base === undefined) return undefined;
  const allowed = atnoldAllowed(carryover, adjustments.atnolCarryoverOutsideLimit ?? 0, base);
  return allowed === 0 ? undefined : -allowed;
}

/*
 * Line 2h (::line-2h-qualified-small-business-stock::b01): 7% of the gain
 * excluded under section 1202 "as shown on Form 8949 in column (g)". The engine
 * claims no section 1202 exclusion (Form 8949 column (g) has no rule), so the
 * regular tax includes the whole gain and the line is blank by its own rule.
 */
export const line2h = (): Value => undefined;

/* Line 2j (form face: "amount from Schedule K-1 (Form 1041), box 12, code A"), every K-1 added. */
export function line2j(info: AmtInfo): Value {
  const trust = info.trustAmtItems;
  if (trust === undefined || trust.kind === "waiting") return undefined;
  if (trust.kind === "unsupported") return unsupported(trust.reason);
  return asStated(trust.codeA);
}

/* Lines 2k to 2r: the stated differences, each as its instructions sign it. */
export const line2k = (info: AmtInfo): Value => asStated(adjustmentsOf(info).dispositionOfProperty);
export const line2l = (info: AmtInfo): Value => asStated(adjustmentsOf(info).postDepreciation1986);
export const line2m = (info: AmtInfo): Value => asStated(adjustmentsOf(info).passiveActivities);
export const line2n = (info: AmtInfo): Value => asStated(adjustmentsOf(info).lossLimitations);
export const line2o = (info: AmtInfo): Value => asStated(adjustmentsOf(info).circulationCosts);
export const line2p = (info: AmtInfo): Value => asStated(adjustmentsOf(info).longTermContracts);
export const line2q = (info: AmtInfo): Value => asStated(adjustmentsOf(info).miningCosts);
export const line2r = (info: AmtInfo): Value => asStated(adjustmentsOf(info).researchCosts);

/* Line 2s (::line-2s-installment-sales::b01): "Enter the amount of installment sale income reported for the regular tax as a negative amount". */
export const line2s = (info: AmtInfo): Value =>
  asNegative(adjustmentsOf(info).pre1987InstallmentIncome);

/*
 * Line 2t (::line-2t-intangible-drilling-costs-idcs::b01–b03; lines.ts). An
 * independent producer's test reads lines 1b through 3 with line 2f as zero.
 * Blank with no wells stated, and while the producer answer waits.
 */
export function line2t(form: Form, info: AmtInfo): Value {
  const { oilGasWells, geothermalWells, independentProducer } = adjustmentsOf(info);
  if (oilGasWells === undefined && geothermalWells === undefined) return undefined;
  if (oilGasWells !== undefined && independentProducer === undefined) return undefined;
  const testsLimit = oilGasWells !== undefined && independentProducer === true;
  const others = linesOneToThreeWithout(form, [
    "0.line.2f_alternative_tax_nol_deduction",
    "0.line.2t_intangible_drilling_costs",
  ]);
  if (testsLimit && others === undefined) return undefined;
  const preference = line2tPreference({
    oilGas: oilGasWells,
    geothermal: geothermalWells,
    independentProducer,
    linesOneToThreeWithoutIdc: others ?? 0,
  });
  return preference === 0 ? undefined : preference;
}

/*
 * Line 3 (::line-3-other-adjustments::b01 and the items under it): the standard
 * deduction listed next to Schedule A line 16 with the increased standard
 * deduction (::net-qualified-disaster-loss::b01–b02), the negative of Form 8864
 * line 9 (federal/8864/receivers.ts), the mortgage interest of an itemizer on a
 * dwelling that is not a qualified dwelling (::mortgage-interest::b01), and the
 * other stated adjustments. Blank when none applies.
 */
export function line3(form: Form, info: AmtInfo): Value {
  const gap = line3Gap(info);
  if (gap) return gap;
  const adjustments = adjustmentsOf(info);
  const disaster =
    info.increasedStandardDeduction === true ? standardDeductionOnReturn(form, info) : undefined;
  const mortgage =
    info.itemizesDeductions === true
      ? asStated(adjustments.mortgageInterestNotQualified)
      : undefined;
  return sumOrBlank(
    disaster,
    amtSubtraction(info),
    mortgage,
    asStated(adjustments.otherAdjustments),
  );
}
