/* Form 1040 Income: lines 1a to 9. */

import type { FormAccessor } from "../../defineForm.js";
import { sumWhenAllKnown, type LineAmount } from "../../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import { socialSecurityTaxable } from "../../worksheets/socialSecurityBenefits.js";
import { files2555 } from "../2555/results.js";
import { files4563, form4563Line15Total, incomeNotExcludedGap } from "../4563/results.js";
import type { Form8606FilingInfo } from "../8606/filingInfo.js";
import { offLine7TaxableOfPartIFilers } from "../8606/lines.js";
import { line1fFrom8839, socialSecurityGapFrom8839 } from "../8839/receivers.js";
import { expatriationIncomeGap } from "../8854/gaps.js";
import { scheduleHGainWaits } from "../8865-schedule-h/gainLink.js";
import { scheduleOGainWaits, scheduleORecognizedGainGap } from "../8865-schedule-o/gaps.js";
import { line4bWithFundingDistribution } from "../8889/receivers.js";
import { line4bWithForm8915F, line5bWithForm8915F } from "../8915-f/receivers.js";
import { withLaterForm8919Copies } from "../8919/laterCopies.js";
import { roundedWithReceived } from "../passThrough/receipts.js";
import { educatorExpensesBeforeExclusion } from "../schedule-1/adjustments.js";
import { PUB_590A_GAP } from "../schedule-1/pub590a.js";
import {
  savingsBondExclusionWaits,
  taxableInterestGap,
  taxableInterestWaits,
} from "../schedule-b/interestLines.js";
import { form1040Line7a } from "../schedule-d/lines.js";
import type { Form1040FilingInfo, IraLine } from "./filingInfo.js";
import { line3a, line7aWithoutScheduleD } from "./form8814Lines.js";
import { LUMP_SUM_ELECTION_GAP, line4bLessQcd, line5bLessPso } from "./incomeAnswers.js";
import type { Form1040 } from "./types.js";

type Form = FormAccessor<Form1040>;

const PUB_915_WITH_FORM_2555 =
  "Social security benefits with Form 2555: the Pub. 915 worksheet adds back the exclusions (irs-1040-inst-2025::sec::use-the-social-security-benefits::b01), and it is not modeled.";

/*
 * MANUAL EDIT: document sums (1a, 2a–3b, 25a) round to the nearest dollar. Line
 * 1a adds Form 2106's excess reimbursement: "if line 7 is greater than line 6 in
 * Column A, report the excess as income on Form 1040 ... line 1a" (Form 2106
 * line 8; irs-2106-inst-2025::sec::general-instructions::b01).
 */
export function line1a(_: unknown, info: Form1040FilingInfo) {
  // MANUAL EDIT: a W-2 with box 11 waits for its nonqualified plan answer (wageLines.ts).
  if (info.line1aWaits) return undefined;
  /*
   * MANUAL EDIT: wages earned as an inmate and a nonqualified plan's pension in
   * W-2 box 1 go on Schedule 1 lines 8u and 8t instead: "Do not report these
   * wages on line 1a" (irs-1040-inst-2025::sec::line-1a::b01, b02). A
   * statutory employee's W-2 is not in w2WagesTotal: it is a Schedule C
   * (wageLines.ts).
   */
  const wages =
    info.w2WagesTotal === undefined
      ? undefined
      : info.w2WagesTotal - (info.w2WagesOnScheduleOne ?? 0);
  const excess = info.form2106Totals?.excessReimbursement;
  if (!excess) {
    if (info.form2106TotalsGap) return unsupported(info.form2106TotalsGap);
    // MANUAL EDIT: a Form 2106 that waits for an answer (its missing inputs) may hold an excess.
    if ((info.missingInputs?.["form-2106"]?.length ?? 0) > 0) return undefined;
    return roundDollars(wages);
  }
  return roundDollars(sum(wages, excess));
}

/*
 * MANUAL EDIT: irs-1040-inst-2025::sec::line-1c::b01: tips not reported to the
 * employer, with W-2 box 8 allocated tips, and noncash tips (4137/lines.ts).
 * With one Form 4137 it equals that form's line 4 plus noncash tips.
 */
export const line1c = (_: unknown, info: Form1040FilingInfo) => info.tipIncomeNotOnLine1a;

/*
 * MANUAL EDIT: "Enter the total of your wages from Form 8919, line 6"
 * (irs-1040-inst-2025::sec::line-1g::b01): each spouse's form on a joint
 * return. Blank when no Form 8919 files.
 */
export const line1g = (form: Form, info: Form1040FilingInfo) =>
  withLaterForm8919Copies(form["form-8919.0.line.6_total_wages"], info, (lines) => lines.line6);

/*
 * MANUAL EDIT: "If line 26 is more than zero, you have taxable dependent
 * care benefits. Enter this amount on Form 1040 ... line 1e"
 * (irs-2441-inst-2025::sec::line-26::b01).
 */
export function line1e(form: Form) {
  const line26 = numberOrBlank(form["form-2441.1.line.26_taxable_benefits"]);
  return line26 !== undefined && line26 > 0 ? line26 : undefined;
}

/*
 * MANUAL EDIT: Form 8839 line 31 (irs-1040-inst-2025::sec::line-1f::b01); negative on its Yes box.
 * Blank when Form 8839 does not file: "Employer-provided adoption benefits from
 * Form 8839, line 31" (irs-1040-face-2025::sec::face-page-1::b01), and a return
 * with no Form 8839 has none (its resolver files it for any adoption fact).
 */
export function line1f(form: Form, info: Form1040FilingInfo) {
  return line1fFrom8839(form, info)?.value;
}

/*
 * MANUAL EDIT: line 1h holds the taxable amount of the disability pensions
 * received before the minimum retirement age (irs-1040-inst-2025::sec::line-1h::b02)
 * and of corrective distributions (code 8, ::line-1h::b03), and excess elective
 * deferrals (::line-1h::b01, excessDeferrals.ts). Code P or B makes it
 * unsupported (line1hGaps.ts). Strike benefits have
 * no fact, and a retired public safety officer's premium exclusion ("PSO",
 * irs-1040-inst-2025::sec::insurance-premiums-for-retired::b03) has no answer.
 * It also holds Form 3903 line 4 − line 3 when more than 0 (irs-3903-inst-2025::sec::line-5::b01).
 */
export function line1hAmount(_: unknown, info: Form1040FilingInfo) {
  if (info.line1hGap) return unsupported(info.line1hGap);
  if (info.movingTotalsGap) return unsupported(info.movingTotalsGap);
  if (info.line1hWaits) return undefined;
  return roundDollars(
    sumOrBlank(
      info.disabilityPensionWages,
      info.correctiveDistributionWages,
      info.excessDeferralWages,
      info.movingReimbursementExcess,
    ),
  );
}

export const line1z = (form: Form) =>
  sum(
    form["line.1a"],
    form["line.1b"],
    form["line.1c"],
    form["line.1d"],
    form["line.1e"],
    form["line.1f"],
    form["line.1g"],
    form["line.1h_amount"],
  );

/*
 * MANUAL EDIT: 1099-INT box 8 less box 13, 1099-DIV box 12 (taxExemptInterest.ts),
 * and a K-1's tax-exempt interest (box 16 code A).
 */
export const line2a = (_: unknown, info: Form1040FilingInfo) =>
  roundedWithReceived(info.taxExemptInterestTotal, info.passThroughTaxExemptInterest);

/*
 * MANUAL EDIT: with Schedule B filed, lines 2b and 3b copy its lines 4
 * and 6, so its rounding choice carries through. Without it, line 2b adds a
 * K-1's interest (irs-1041k1-inst-2025::sec::box-1-interest-income::b01).
 * Schedule B line 4 is "Enter the result here and on Form 1040 or 1040-SR,
 * line 2b" (irs-1040sb-face-2025::sec::face-part-i::b01): its gap is line
 * 2b's gap, and line 2b waits while it waits, never the 1099-INT total instead.
 */
export const line2b = (form: Form, info: Form1040FilingInfo) => {
  const scheduleB = numberOrBlank(form["schedule-b.0.line.4_taxable_interest"]);
  if (scheduleB !== undefined) return scheduleB;
  if (info.mustFile?.["schedule-b"]?.value === true) {
    const gap = taxableInterestGap(info);
    if (gap !== undefined) return unsupported(gap);
    if (taxableInterestWaits(info) || savingsBondExclusionWaits(form, info)) return undefined;
  }
  if (info.taxableInterestGap !== undefined) return unsupported(info.taxableInterestGap);
  if (info.taxableInterestWaits === true) return undefined;
  return roundedWithReceived(info.taxableInterestTotal, info.passThroughInterest);
};

// MANUAL EDIT: lines 3a–3c, 7a, 7b and 16 take Form 8814 amounts (form8814Lines.ts).
export const line3aQualifiedDividends = (_: unknown, info: Form1040FilingInfo) => line3a(info);

// MANUAL EDIT: lines 4a–5c from 1099-R facts.
export const line4a = (_: unknown, info: Form1040FilingInfo) =>
  roundDollars(info.iraDistributions?.gross);

/*
 * MANUAL EDIT: line 4b adds the Form 8606 filer's line 18, and line 15c when
 * Part I applies (Part III's line 25c is in `taxable`). Two filers: both
 * forms' lines, figured from the answers (8606 lines.ts). With a Form 8915-F,
 * its line 26 and the IRA part of line 32 replace the 1099-R amounts it
 * reports (federal/8915-f/receivers.ts). A qualified HSA funding distribution
 * (Form 8889 line 10) makes it a gap (federal/8889/receivers.ts).
 */
export function line4b(form: Form, info: Form1040FilingInfo) {
  const rows = line4bWithFundingDistribution(line4bFromRows(form, info), info);
  const disaster = info.form8915FReturn;
  // MANUAL EDIT: a stated QCD comes off line 4b, Exception 3 (incomeAnswers.ts).
  if (!disaster) return line4bLessQcd(rows, info);
  return line4bLessQcd(
    line4bWithForm8915F(rows, info.iraDistributions !== undefined, form, disaster),
    info,
  );
}

/*
 * A Part I filer's returned 2025 contributions and inherited IRA distributions
 * are not on Form 8606 line 7; their taxable part goes on line 4b (8606
 * lines.ts). The full filing info carries Form 8606's filers.
 */
const offForm8606 = (info: Form1040FilingInfo) =>
  offLine7TaxableOfPartIFilers((info as Form1040FilingInfo & Form8606FilingInfo).form8606Filers);

function line4bFromRows(form: Form, info: Form1040FilingInfo) {
  const ira = info.iraDistributions;
  if (ira?.taxable === undefined) return undefined;
  if (ira.form8606Filers === 0) return roundDollars(ira.taxable);
  const taxable = ira.taxable + offForm8606(info);
  // Only the first Form 8606 copy is evaluated, so two filers read both forms' figures.
  if (ira.form8606Filers > 1) return line4bOfTwoFilers(taxable, ira.form8606BothFilers);
  if (ira.form8606PartI && ira.form8606Line1Gap) return unsupported(ira.form8606Line1Gap);
  const line15c = form["form-8606.1.line.15c_taxable_traditional_distributions"];
  const line16 = form["form-8606.1.line.16_net_amount_converted"];
  const line18 = form["form-8606.1.line.18_taxable_conversion_amount"];
  if (ira.form8606PartI && typeof line15c !== "number") return undefined;
  if (typeof line16 === "number" && typeof line18 !== "number") return undefined;
  // 8606 inst. line 18: zero or less is not included on line 4b.
  const fromPartI = ira.form8606PartI ? line15c : 0;
  return roundDollars(sum(taxable, fromPartI, atLeast(0, line18 ?? 0)));
}

function line4bOfTwoFilers(taxable: number, both: IraLine["form8606BothFilers"]) {
  if (both === undefined) return undefined;
  if ("gap" in both) return unsupported(both.gap);
  return roundDollars(sum(taxable, both.amount));
}

export const line4cRollover = (_: unknown, info: Form1040FilingInfo) =>
  info.iraDistributions?.rollover ? true : undefined;

// MANUAL EDIT: a Form 4972 takes its distribution off lines 5a and 5b (federal/4972/line5.ts).
export const line5a = (_: unknown, info: Form1040FilingInfo) =>
  info.pensionDistributionsGap
    ? unsupported(info.pensionDistributionsGap)
    : roundDollars(info.pensionDistributions?.gross);

// MANUAL EDIT: with a Form 8915-F, its line 15 and the plan part of line 32 (federal/8915-f/receivers.ts).
export function line5b(_: unknown, info: Form1040FilingInfo) {
  if (info.pensionDistributionsGap) return unsupported(info.pensionDistributionsGap);
  // MANUAL EDIT: a pension the Simplified Method does not cover takes the General Rule (federal/1040/pensionRows.ts).
  const gap = info.pensionDistributions?.taxableGap;
  const rows = gap ? unsupported(gap) : roundDollars(info.pensionDistributions?.taxable);
  const disaster = info.form8915FReturn;
  // MANUAL EDIT: a retired public safety officer's premium exclusion comes off line 5b (incomeAnswers.ts).
  if (!disaster) return line5bLessPso(rows, info);
  const waits = info.pensionDistributions !== undefined || info.line1hWaits === true;
  return line5bLessPso(line5bWithForm8915F(rows, waits, disaster), info);
}

export const line5cRollover = (_: unknown, info: Form1040FilingInfo) =>
  info.pensionDistributions?.rollover ? true : undefined;

// MANUAL EDIT: for MFS, line 6b waits for the lived-apart answer; it picks the worksheet base.
export const line6a = (_: unknown, info: Form1040FilingInfo) =>
  roundDollars(info.socialSecurityBenefits);

export function line6b(form: Form, info: Form1040FilingInfo) {
  // MANUAL EDIT: Pub. 590-A's worksheets figure 6b with an IRA contribution (schedule-1/pub590a.ts).
  if (info.socialSecurityBenefits !== undefined && info.pub590aWorksheets)
    return unsupported(PUB_590A_GAP);
  // MANUAL EDIT: an adoption benefit exclusion takes the Pub. 915 worksheet (use-the-social-security-benefits::b01).
  const adoptionGap = socialSecurityGapFrom8839(info);
  if (adoptionGap) return adoptionGap;
  // MANUAL EDIT: so does a Form 2555 ("You file Form 2555, 4563, or 8815 ... use the worksheet in Pub. 915", same block).
  if (info.socialSecurityBenefits !== undefined && files2555(info))
    return unsupported(PUB_915_WITH_FORM_2555);
  const benefits = info.socialSecurityBenefits;
  if (benefits === undefined || !info.filingStatus) return undefined;
  // MANUAL EDIT: the line 6c election takes Pub. 915's lump-sum worksheets (incomeAnswers.ts).
  if (info.form1040Answers?.lumpSumElection === true) return LUMP_SUM_ELECTION_GAP;
  const mfs = info.filingStatus === "married_filing_separately";
  if (mfs && info.livedApartFromSpouseAllYear === undefined) return undefined;
  /*
   * MANUAL EDIT: with Form 4563, Pub. 915 Worksheet 1 line 5 adds its line 15
   * (irs-pub-915-2025::sec::filled-in-worksheet-1-figuring-your-taxable-benefits::b02);
   * the worksheet is otherwise the one below.
   */
  const americanSamoaExcluded = form4563Line15Total(info);
  if (files4563(info) && americanSamoaExcluded === undefined) return undefined;
  return socialSecurityTaxable({
    benefits,
    otherIncome: sum(
      form["line.1z"],
      /*
       * MANUAL EDIT: with Form 8815, Pub. 915 Worksheet 1 line 3 takes Schedule B
       * line 2, not line 2b (irs-pub-915-2025::sec::repayments-more-than-gross::b04).
       */
      info.mustFile?.["form-8815"]?.value === true
        ? form["schedule-b.0.line.2_total_interest"]
        : form["line.2b"],
      form["line.3b"],
      form["line.4b"],
      form["line.5b"],
      form["line.7a"],
      form["line.8"],
      americanSamoaExcluded,
    ),
    taxExemptInterest: sum(form["line.2a"]),
    // Line 11 before Form 8815's exclusion: section 86(b)(2) figures this "without regard to" section 135.
    adjustments: sum(
      educatorExpensesBeforeExclusion(info),
      form["schedule-1.1.line.12"],
      form["schedule-1.1.line.13"],
      form["schedule-1.1.line.14"],
      form["schedule-1.1.line.15"],
      form["schedule-1.1.line.16"],
      form["schedule-1.1.line.17"],
      form["schedule-1.1.line.18"],
      form["schedule-1.1.line.19a"],
      form["schedule-1.1.line.20"],
      form["schedule-1.1.line.23"],
      form["schedule-1.1.line.25"],
    ),
    filingStatus: info.filingStatus,
    livedApartAllYear: info.livedApartFromSpouseAllYear,
  }).taxable;
}

export const line6dMfsLivedApart = (_: unknown, info: Form1040FilingInfo) =>
  info.socialSecurityBenefits !== undefined &&
  info.filingStatus === "married_filing_separately" &&
  info.livedApartFromSpouseAllYear === true
    ? true
    : undefined;

// MANUAL EDIT: line 7a = Schedule D line 16, or line 21 if line 16 is a loss.
export function line7a(form: Form, info: Form1040FilingInfo) {
  const value = form["schedule-d.1.line.16_combined_gain_loss"];
  if (typeof value === "number") {
    const l21 = form["schedule-d.1.line.21_allowable_loss"];
    return form1040Line7a(value, typeof l21 === "number" ? l21 : undefined);
  }
  // MANUAL EDIT: Exception 1 — capital gain distributions only, no Schedule D.
  return line7aWithoutScheduleD(info);
}

// MANUAL EDIT: line 8 = Schedule 1 line 10; blank when Schedule 1 is not filed.
export function line8(form: Form) {
  const value = form["schedule-1.0.line.10"];
  return typeof value === "number" ? value : undefined;
}

/* A line's amount; blank while it waits, else 0 (nothing applies). */
const partOf = (value: unknown, waits: boolean): LineAmount =>
  typeof value === "number" ? value : waits ? undefined : 0;

/* Line 1z adds line 1a, which waits for a W-2's box 11 answer or a Form 2106 answer, and line 1h. */
const line1zWaits = (info: Form1040FilingInfo) =>
  info.line1aWaits === true ||
  info.line1hWaits === true ||
  (!info.form2106Totals?.excessReimbursement &&
    !info.form2106TotalsGap &&
    (info.missingInputs?.["form-2106"]?.length ?? 0) > 0);

/* Line 2b waits with Schedule B line 4, an unconverted 1099-INT, a held tax credit bond, or a K-1's interest. */
const line2bWaits = (form: Form, info: Form1040FilingInfo) =>
  info.taxableInterestWaits === true ||
  info.passThroughInterest?.kind === "waiting" ||
  (info.mustFile?.["schedule-b"]?.value === true &&
    (taxableInterestWaits(info) || savingsBondExclusionWaits(form, info)));

/* Line 3b waits with an unconverted 1099-DIV, a K-1's dividends, Form 8814, or an IC-DISC's boycott income (form8814Lines.ts). */
const line3bWaits = (info: Form1040FilingInfo) =>
  info.ordinaryDividendsWaits === true ||
  info.passThroughOrdinaryDividends?.kind === "waiting" ||
  info.form8814Totals?.kind === "waits" ||
  info.icDiscBoycottDividend === "waits";

/* Line 7a waits while Schedule D files and its line 16 is blank, or Form 8814 waits. */
const line7aWaits = (info: Form1040FilingInfo) =>
  info.mustFile?.["schedule-d"]?.value === true || info.form8814Totals?.kind === "waits";

/*
 * MANUAL EDIT: irs-1040-inst-2025::sec::instructions-for-schedule-1::b01. Each
 * line is a part, and line 9 waits while one waits for an answer
 * (sumWhenAllKnown): Schedule 1 filed with line 10 blank, a taxable line 4b, 5b
 * or 6b blank beside an amount on 4a, 5a or 6a, and lines 1z, 2b, 3b and 7a
 * (each wait above). A gap while a Form 4563 fact holds income that no Form
 * 4563 excludes (federal/4563/results.ts), while Form 8854 holds expatriation
 * income the return does not carry (federal/8854/gaps.ts), or while Schedule O
 * (Form 8865) cannot allocate a foreign loss (federal/8865-schedule-o/gaps.ts).
 * Line 9 waits while Schedule H or Schedule O (Form 8865) reports a gain whose
 * Form 4797 or Form 8949 fact is not on the return: the schedule lists it
 * (federal/8865-schedule-h/gainLink.ts, federal/8865-schedule-o/gaps.ts).
 */
export function line9(form: Form, info: Form1040FilingInfo) {
  const gap =
    incomeNotExcludedGap(info) ?? expatriationIncomeGap(info) ?? scheduleORecognizedGainGap(info);
  if (gap) return gap;
  if (scheduleHGainWaits(info) || scheduleOGainWaits(info)) return undefined;
  const wages = line1zWaits(info) ? undefined : partOf(form["line.1z"], false);
  const interest = partOf(form["line.2b"], line2bWaits(form, info));
  const dividends = partOf(form["line.3b"], line3bWaits(info));
  const ira = partOf(form["line.4b"], info.iraDistributions !== undefined);
  const pensions = partOf(form["line.5b"], info.pensionDistributions !== undefined);
  const socialSecurity = partOf(form["line.6b"], info.socialSecurityBenefits !== undefined);
  const capitalGain = partOf(form["line.7a"], line7aWaits(info));
  const additional = partOf(form["line.8"], info.mustFile?.["schedule-1"]?.value === true);
  return sumWhenAllKnown(
    wages,
    interest,
    dividends,
    ira,
    pensions,
    socialSecurity,
    capitalGain,
    additional,
  );
}
