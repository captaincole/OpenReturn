/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormAccessor, type FormSpec } from "../../defineForm.js";
import { atLeast, formatDollars, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { standardDeduction } from "../1040/deductions.js";
import { files2555 } from "../2555/results.js";
import { scheduleAGap } from "../4563/receivers.js";
import { scheduleALine16FromForm4684 } from "../4684/receivers.js";
import type { ScheduleAFilingInfo } from "./filingInfo.js";
import { giftBindings, giftGap } from "./giftLines.js";
import { MEDICAL_FLOOR_RATE } from "./rates.js";
import { saltCap } from "./saltCap.js";
import type { ScheduleA } from "./types.js";

/* Line 16's descriptions (irs-1040sa-inst-2025::sec::other-itemized-deductions::b01). */
const NET_QUALIFIED_DISASTER_LOSS = "Net Qualified Disaster Loss";
const STANDARD_WITH_DISASTER_LOSS = "Standard Deduction Claimed With Qualified Disaster Loss";
const GAMBLING_LOSSES = "Gambling Losses";
const IMPAIRMENT_RELATED = "Impairment-Related Work Expenses";
const FORM_4684_INCOME_PRODUCING = "Form 4684, lines 32 and 38b";
const FORM_4797_LINE_18A = "Form 4797, line 18a";
const ESTATE_TAX_ON_IRD = "Federal Estate Tax on Income in Respect of a Decedent";
const SALT_MAGI_WITH_FORM_2555 =
  "State and local taxes with Form 2555: the 2025 SALT worksheet's modified AGI adds back the excluded foreign income, and the engine does not model that worksheet line.";
const BOYCOTT_FOREIGN_TAX_DEDUCTION_GAP =
  "Foreign income taxes denied credit under IRC § 908(a) (Form 5713, Schedule C) may be deductible on Schedule A, line 6 under IRC §§ 164(a)(3) and 908(b) (26 CFR § 1.901-1(c)(2)); the engine does not compute or carry that deduction automatically (avoiding circularity with Form 1116 line 20 and potential double-counting with stated other taxes).";

/*
 * Line 6 guard (5713-schedule-c-F7): returns unsupported() when the return
 * claims a foreign tax credit with a nonzero or undetermined § 908(a) boycott
 * reduction, without reading Form 1116 line 20 (which depends on Schedule A).
 */
function boycottForeignTaxDeductionGap(info: ScheduleAFilingInfo): Unsupported | undefined {
  const foreignTax = info.foreignTax;
  if (foreignTax === undefined) return undefined;
  const claimsCredit = foreignTax.election === true || info.mustFile?.["form-1116"]?.value === true;
  if (!claimsCredit) return undefined;
  if (foreignTax.boycottGap !== undefined) return unsupported(BOYCOTT_FOREIGN_TAX_DEDUCTION_GAP);
  const reduction = foreignTax.boycottReduction;
  if (reduction === undefined) return undefined;
  if (reduction.method === "boycott_factor") {
    const hasTaxes =
      foreignTax.sources.some((source) => source.foreignTaxPaid > 0) ||
      foreignTax.categories.some((category) =>
        typeof category.carryover === "number"
          ? category.carryover > 0
          : category.carryover !== undefined,
      );
    return reduction.factor > 0 && hasTaxes
      ? unsupported(BOYCOTT_FOREIGN_TAX_DEDUCTION_GAP)
      : undefined;
  }
  const attributed = roundDollars(reduction.taxes.passive + reduction.taxes.general);
  return attributed > 0 ? unsupported(BOYCOTT_FOREIGN_TAX_DEDUCTION_GAP) : undefined;
}

type Bindings = FormSpec<ScheduleA, ScheduleAFilingInfo>["bindings"];

interface Line16Item {
  description: string;
  amount: number;
}

/*
 * MANUAL EDIT: line 16's entries; undefined while one waits. The net qualified
 * disaster loss (Form 4684 line 15), then the standard deduction with it
 * (other-itemized-deductions::b01) or, when itemizing, gambling losses up to
 * Schedule 1 line 8b (other-itemized-deductions-2::b01), and impairment-related
 * work expenses (::b03), casualty losses of income-producing property, and the
 * federal estate tax of a Form 4972 Part II alone. The list's other expenses have no fact.
 */
function line16Items(
  form: FormAccessor<ScheduleA>,
  info: ScheduleAFilingInfo,
): Line16Item[] | undefined {
  const loss = info.netQualifiedDisasterLoss;
  if (loss === undefined) return undefined;
  const disaster = loss > 0 ? [{ description: NET_QUALIFIED_DISASTER_LOSS, amount: loss }] : [];
  if (info.increasedStandardDeduction === true) {
    const standard = standardDeduction(info);
    if (standard === undefined) return undefined;
    return [...disaster, { description: STANDARD_WITH_DISASTER_LOSS, amount: standard }];
  }
  const winnings = numberOrBlank(form["schedule-1.0.line.8b"]) ?? 0;
  const gambling = Math.min(info.gamblingLosses ?? 0, winnings);
  const impairment = info.impairmentRelatedWorkExpenses ?? 0;
  const casualty = incomeProducingCasualty(form, info);
  if (casualty === undefined) return undefined;
  // MANUAL EDIT: "Federal estate tax on income in respect of a decedent" (::b01), from Form 4972 Part II alone.
  const estateTax = info.form4972EstateTaxDeduction ?? 0;
  return [
    ...disaster,
    ...(impairment > 0 ? [{ description: IMPAIRMENT_RELATED, amount: impairment }] : []),
    ...(gambling > 0 ? [{ description: GAMBLING_LOSSES, amount: gambling }] : []),
    ...casualty,
    ...(estateTax > 0 ? [{ description: ESTATE_TAX_ON_IRD, amount: estateTax }] : []),
  ];
}

/*
 * MANUAL EDIT: "Casualty and theft losses of income-producing property
 * (including losses from financial scams) from Form 4684, lines 32 and 38b, or
 * Form 4797, line 18a" (other-itemized-deductions-2::b01). Undefined while Form
 * 4684's Part II waits.
 */
function incomeProducingCasualty(
  form: FormAccessor<ScheduleA>,
  info: ScheduleAFilingInfo,
): Line16Item[] | undefined {
  const line18a = numberOrBlank(form["form-4797.0.line.18a_loss_form_4684_income_producing"]);
  const sent = scheduleALine16FromForm4684(info, line18a);
  if (sent.waits) return undefined;
  return [
    ...((sent.form4684 ?? 0) > 0
      ? [{ description: FORM_4684_INCOME_PRODUCING, amount: sent.form4684 ?? 0 }]
      : []),
    ...((sent.form4797 ?? 0) > 0
      ? [{ description: FORM_4797_LINE_18A, amount: sent.form4797 ?? 0 }]
      : []),
  ];
}

/*
 * MANUAL EDIT: with the increased standard deduction, "Do not enter an amount
 * on any other line of Schedule A" (other-itemized-deductions::b01): only the
 * header and line 16 print. Undefined (Form 4684 waits) blanks them too.
 */
function onlyWhenItemizing(bindings: Bindings): Bindings {
  const kept = (key: string) => key.startsWith("0.header.") || key.startsWith("0.line.16_");
  return Object.fromEntries(
    Object.entries(bindings).map(([key, bind]) => [
      key,
      kept(key) || !bind
        ? bind
        : (form: FormAccessor<ScheduleA>, info: ScheduleAFilingInfo) =>
            info.increasedStandardDeduction === false ? bind(form, info) : undefined,
    ]),
  ) as Bindings;
}

/*
 * Why line 8a cannot print the Form 1098 interest: the box is checked for that
 * loan (Pub. 936, line8.ts), or Form 8396 line 3 cannot come off it. Lines 8e,
 * 10 and 17 add line 8a, so they carry the same gap rather than print without it.
 */
function line8aGap(info: ScheduleAFilingInfo): string | undefined {
  return info.mixedUseGap ?? info.mortgageCreditGap;
}

/*
 * Line 1: the stated medical and dental bills, plus "any medical insurance
 * payments not deductible on Schedule 1 (Form 1040), line 17"
 * (irs-7206-inst-2025::sec::general-instructions::b09): every plan's Form 7206
 * line 3 (the premiums, long-term care within its age limit) less line 17.
 * Read only with a plan, so another return reads nothing new; a line 17 that
 * waits or is a gap leaves line 1 blank (behind the gap).
 */
function medicalLine1(
  form: FormAccessor<ScheduleA>,
  info: ScheduleAFilingInfo,
): number | undefined {
  const stated = info.medicalDentalExpenses;
  const plans = info.form7206Plans ?? [];
  if (stated === undefined || plans.length === 0) return stated;
  const line17 = numberOrBlank(form["schedule-1.1.line.17"]);
  if (line17 === undefined) return undefined;
  const premiums = sum(...plans.map((plan) => sum(plan.premiums.line1, plan.premiums.line2)));
  return sum(stated, atLeast(0, premiums - line17));
}

export function register(): void {
  defineForm<ScheduleA, ScheduleAFilingInfo>("schedule-a", {
    bindings: onlyWhenItemizing({
      // MANUAL EDIT: no combined-name fact; concatenate first + last.
      "0.header.taxpayer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      // MANUAL EDIT: the stated bills, plus the self-employed premiums Schedule 1 line 17 does not take (medicalLine1).
      "0.line.1_medical_dental_expenses": (form, info) => medicalLine1(form, info),
      // MANUAL EDIT: Schedule A inst.: "if line 1 is blank, skip lines 2 through 4."
      "0.line.2_agi_from_1040": (form) => {
        if (form["0.line.1_medical_dental_expenses"] === undefined) return undefined;
        const agi = form["form-1040.line.11b"];
        return typeof agi === "number" ? agi : undefined;
      },
      "0.line.3_agi_multiplied": (form) => {
        if (form["0.line.1_medical_dental_expenses"] === undefined) return undefined;
        const line2 = form["0.line.2_agi_from_1040"];
        if (typeof line2 !== "number") return undefined;
        return roundDollars(line2 * MEDICAL_FLOOR_RATE);
      },
      "0.line.4_net_medical_dental": (form) => {
        if (form["0.line.1_medical_dental_expenses"] === undefined) return undefined;
        return atLeast(
          0,
          sum(
            form["0.line.1_medical_dental_expenses"],
            form["0.line.3_agi_multiplied"] === undefined ? 0 : -form["0.line.3_agi_multiplied"],
          ),
        );
      },
      // MANUAL EDIT: routed to FilingInfo.
      "0.line.5a_general_sales_tax_election": (_, info) => info.generalSalesTaxElection,
      /*
       * MANUAL EDIT: income taxes, or general sales taxes when the taxpayer elects
       * them (irs-1040sa-inst-2025::sec::state-and-local-general-sales-taxes::b01).
       */
      "0.line.5a_state_local_income_or_sales_tax": (_, info) =>
        info.generalSalesTaxElection === true
          ? info.generalSalesTaxPaid
          : info.stateLocalIncomeTaxPaid,
      // MANUAL EDIT: routed to FilingInfo slot.
      "0.line.5b_real_estate_taxes": (_, info) => info.realEstateTaxes,
      // MANUAL EDIT: routed to FilingInfo slot.
      "0.line.5c_personal_property_taxes": (_, info) => info.personalPropertyTaxes,
      /*
       * MANUAL EDIT: a subtotal stays blank, not "0", when every addend is
       * blank. Plain sum() returns 0 in that case.
       */
      "0.line.5d_total_state_local_taxes": (form) => {
        const line5a = form["0.line.5a_state_local_income_or_sales_tax"];
        const line5b = form["0.line.5b_real_estate_taxes"];
        const line5c = form["0.line.5c_personal_property_taxes"];
        if (line5a === undefined && line5b === undefined && line5c === undefined) return undefined;
        return sum(line5a, line5b, line5c);
      },
      // MANUAL EDIT: the 2025 SALT worksheet. MAGI = AGI (no FEIE or territory exclusions are modeled).
      "0.line.5e_salt_cap": (form, info) => {
        const line5d = form["0.line.5d_total_state_local_taxes"];
        if (typeof line5d !== "number") return undefined;
        // MANUAL EDIT: the worksheet's MAGI adds back the section 911 exclusions (Form 2555), not modeled.
        if (files2555(info)) return unsupported(SALT_MAGI_WITH_FORM_2555);
        /*
         * MANUAL EDIT: with Form 4563 lines 5a–5c take only their share (federal/4563/receivers.ts),
         * a gap; the worksheet's line 3d then adds Form 4563 line 15 (QUESTIONS.md of Form 4563).
         */
        const shared = scheduleAGap(info);
        if (shared) return shared;
        const magi = numberOrBlank(form["form-1040.line.11b"]);
        return Math.min(line5d, saltCap(magi, info.filingStatus));
      },
      // MANUAL EDIT: line 6, one total with its type (irs-1040sa-inst-2025::sec::line-6-2::b01); guarded when § 908(a) reduces foreign tax credit (5713-schedule-c-F7).
      "0.line.6_other_taxes_amount": (_, info) =>
        boycottForeignTaxDeductionGap(info) ?? roundDollars(info.otherTaxes),
      "0.line.6_other_taxes_description": (_, info) =>
        info.otherTaxes ? info.otherTaxesDescription : undefined,
      "0.line.7_total_taxes": (form) => {
        const line5e = form["0.line.5e_salt_cap"];
        const six = form["0.line.6_other_taxes_amount"];
        if (line5e === undefined && six === undefined) return undefined;
        return sum(line5e, six);
      },
      /*
       * The box: "Check the box on line 8 if you had one or more home mortgages in 2025
       * with an outstanding balance and you didn't use all of your home mortgage proceeds
       * from those loans to buy, build, or substantially improve your home"
       * (irs-1040sa-inst-2025::sec::line-8::b01). A stated answer for each loan (line8.ts).
       */
      "0.line.8_home_mortgage_partial_use_checkbox": (_, info) =>
        info.proceedsNotAllForHome === true,
      // MANUAL EDIT: routed to a FilingInfo slot (less Form 8396 line 3). Only one 1098 is supported.
      "0.line.8a_mortgage_interest_form1098": (_, info) => {
        const gap = line8aGap(info);
        return gap ? unsupported(gap) : info.mortgageInterestForm1098;
      },
      // MANUAL EDIT: routed to FilingInfo slot.
      "0.line.8b_mortgage_interest_not_form1098": (_, info) => info.mortgageInterestNotForm1098,
      /*
       * "If you paid home mortgage interest to the person from whom you bought the home
       * and that person didn't provide you a Form 1098, write that person's name,
       * identifying number, and address on the dotted lines next to line 8b"
       * (irs-1040sa-inst-2025::sec::line-8b::b02). Blank by rule for any other recipient.
       * Interest on another borrower's Form 1098 needs an attached statement: a gap.
       */
      "0.line.8b_seller_name_address": (_, info) =>
        info.sharedForm1098Gap ? unsupported(info.sharedForm1098Gap) : info.sellerIdentification,
      // MANUAL EDIT: routed to FilingInfo slot.
      "0.line.8c_points_not_form1098": (_, info) => info.pointsNotForm1098,
      /*
       * MANUAL EDIT: a Form 1098 whose interest cannot print yet (over the
       * acquisition-debt limit, which Pub. 936 figures, or an open question on
       * the principal or date) makes lines 8e, 10 and 17 wait with line 8a
       * rather than add the other terms as if the interest were 0.
       */
      "0.line.8e_total_mortgage_interest_points": (form, info) => {
        const gap = line8aGap(info);
        if (gap) return unsupported(gap);
        if (info.mortgageInterestWaits) return undefined;
        const line8a = form["0.line.8a_mortgage_interest_form1098"];
        const line8b = form["0.line.8b_mortgage_interest_not_form1098"];
        const line8c = form["0.line.8c_points_not_form1098"];
        if (line8a === undefined && line8b === undefined && line8c === undefined) return undefined;
        return sum(line8a, line8b, line8c);
      },
      /*
       * MANUAL EDIT: Form 4952 line 8 (irs-4952-form-2025::sec::part-iii-investment-interest-expense::b01).
       * The no-file exception (irs-1040sa-inst-2025::sec::line-9::b01) deducts the
       * interest paid without the form. Waits for line 8 while the form is filed.
       */
      "0.line.9_investment_interest": (form, info) => {
        if (info.mustFile?.["form-4952"]?.value === true) {
          const line8 = form["form-4952.0.line.8_investment_interest_deduction"];
          return typeof line8 === "number" ? line8 : undefined;
        }
        // Without the form, only the exception allows the deduction (an opt-out decision does not).
        return info.noFormException === true ? info.investmentInterestPaid : undefined;
      },
      "0.line.10_total_interest": (form, info) => {
        const gap = line8aGap(info);
        if (gap) return unsupported(gap);
        if (info.mortgageInterestWaits) return undefined;
        const line8e = form["0.line.8e_total_mortgage_interest_points"];
        const nine = form["0.line.9_investment_interest"];
        if (line8e === undefined && nine === undefined) return undefined;
        return sum(line8e, nine);
      },
      // MANUAL EDIT: lines 11 to 14 with the limits by percentage of AGI (giftLines.ts).
      ...giftBindings,
      // MANUAL EDIT: Form 4684 line 18 only (irs-1040sa-inst-2025::sec::casualty-and-theft-losses::b01).
      "0.line.15_casualty_theft_loss": (form) =>
        numberOrBlank(form["form-4684.0.line.18_deductible_loss"]),
      "0.line.16_other_itemized_deductions_description": (form, info) => {
        if (info.disasterLossGap) return unsupported(info.disasterLossGap);
        if (info.impairmentGap) return unsupported(info.impairmentGap);
        const items = line16Items(form, info);
        if (!items?.length) return undefined;
        return items.map((item) => `${item.description} ${formatDollars(item.amount)}`).join("; ");
      },
      "0.line.16_other_itemized_deductions_amount": (form, info) => {
        if (info.disasterLossGap) return unsupported(info.disasterLossGap);
        if (info.impairmentGap) return unsupported(info.impairmentGap);
        const items = line16Items(form, info);
        if (!items?.length) return undefined;
        return roundDollars(sum(...items.map((item) => item.amount)));
      },
      // MANUAL EDIT: waits with Form 4684's totals, which lines 15 and 16 read; unsupported with their gap.
      "0.line.17_total_itemized_deductions": (form, info) => {
        if (info.disasterLossGap) return unsupported(info.disasterLossGap);
        if (info.impairmentGap) return unsupported(info.impairmentGap);
        // MANUAL EDIT: with Form 4563 only a share of each deduction goes on Schedule A (federal/4563/receivers.ts).
        const shared = scheduleAGap(info);
        if (shared) return shared;
        const mortgageGap = line8aGap(info);
        if (mortgageGap) return unsupported(mortgageGap);
        // MANUAL EDIT: the limits on gifts (giftLines.ts); line 14's gap would count as 0.
        const gifts = giftGap(form, info);
        if (gifts) return gifts;
        if (info.mortgageInterestWaits || info.netQualifiedDisasterLoss === undefined) {
          return undefined;
        }
        // MANUAL EDIT: line 16 waits while Form 4684's Part II does.
        if (scheduleALine16FromForm4684(info, undefined).waits) return undefined;
        return sum(
          form["0.line.4_net_medical_dental"],
          form["0.line.7_total_taxes"],
          form["0.line.10_total_interest"],
          form["0.line.14_total_gifts"],
          form["0.line.15_casualty_theft_loss"],
          form["0.line.16_other_itemized_deductions_amount"],
        );
      },
      /*
       * MANUAL EDIT: the federal return itemizes (1040 line 12e takes line 17)
       * although line 17 is less than the standard deduction
       * (irs-1040sa-inst-2025::sec::total-itemized-deductions::b01). A Schedule A
       * filed only for California leaves it blank.
       */
      "0.line.18_elect_itemize_below_standard": (form, info) => {
        if (info.useItemizedDeductions !== true) return false;
        const line17 = form["0.line.17_total_itemized_deductions"];
        const standard = standardDeduction(info);
        if (typeof line17 !== "number" || standard === undefined) return undefined;
        return line17 < standard;
      },
    }),

    // This SSN widget keeps the dashes; the 1040 comb widget strips them.
    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },

    unsupported: {},
  });
}
