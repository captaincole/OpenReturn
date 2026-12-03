/*
 * FTB 5805 for one return: the answers (filing info) and Form 540's lines go
 * into the pure form (form.ts). The bindings and Form 540 line 113 read the outcome.
 */

import { lookupStandardDeduction } from "../../../data/standardDeduction.js";
import type { CaAnnualizedPeriodFactValue } from "../../../facts/index.js";
import { numberOrBlank, roundDollars, sum } from "../../../money.js";
import type { FilingStatus } from "../../../values.js";
import type { Form3803FilingInfo } from "../3803/filingInfo.js";
import { caTaxOnTaxableIncome } from "../540/tax.js";
import type { Carried, Form5870AFilingInfo } from "../5870a/filingInfo.js";
import { LINE_29_FEDERAL_AGI_THRESHOLD } from "../schedule-ca/itemizedWorksheet.js";
import type { Form5805Answers, Form5805FilingInfo } from "./filingInfo.js";
import { form5805, type Form5805Inputs, type Form5805Result } from "./form.js";
import { isHighIncome } from "./partII.js";
import type { PartIIIColumnInputs, PartIIIInputs } from "./partIII.js";

export type Form5805Info = Form5805FilingInfo &
  Form3803FilingInfo &
  Pick<Form5870AFilingInfo, "form5870ATax" | "form5870ABehavioralHealthTax">;
type NotReady = "waiting" | { gap: string };
type Accessor = { readonly [fieldId: string]: unknown };

export type Form5805Outcome =
  | { kind: "not_filed" }
  | { kind: "waiting" }
  | { kind: "gap"; reason: string }
  | { kind: "figured"; result: Form5805Result };

const NO_FORM_540 =
  "FTB 5805 is modeled for Form 540 filers only; the Form 540NR lines and its Worksheet I are not read.";

const read = (form: Accessor, line: string) => numberOrBlank(form[`form-540.line.${line}`]);
const amount = (form: Accessor, line: string) => read(form, line) ?? 0;

/* Schedule P (540) Part III line 25, which Form 540 line 61 takes. */
const ADJUSTED_AMT = "schedule-p.3.part3.25_adjusted_amt_col_c";

const files = (info: Form5805Info, formId: string) => info.mustFile?.[formId]?.value === true;

/* An FTB 5870A amount for Form 540 that is not known yet: it waits, or it is a gap. */
function trustAmountNotReady(info: Form5805Info, carried: Carried): NotReady | undefined {
  if (!files(info, "form-5870a") || carried === undefined) return undefined;
  if (carried === "waits") return "waiting";
  return "gap" in carried ? { gap: carried.gap } : undefined;
}

/*
 * Line 1's parts that Form 540 reads as blank while they are not known: line
 * 61 while Schedule P files with its AMT to come, and FTB 5870A's taxes on
 * lines 34 and 62 while they wait or are a gap. Form 540 line 64 waits on the
 * same parts; a blank is never a $0 here.
 */
function line1NotReady(form: Accessor, info: Form5805Info): NotReady | undefined {
  const trustTax = trustAmountNotReady(info, info.form5870ATax);
  const trustHealthTax = trustAmountNotReady(info, info.form5870ABehavioralHealthTax);
  const gap = [trustTax, trustHealthTax].find((each) => typeof each === "object");
  if (gap !== undefined) return gap;
  const amtWaits = files(info, "schedule-p") && numberOrBlank(form[ADJUSTED_AMT]) === undefined;
  return amtWaits || trustTax === "waiting" || trustHealthTax === "waiting" ? "waiting" : undefined;
}

/*
 * Line 5 before the high-income rule: the 2024 tax times its rate; undefined
 * with no 12-month 2024 return. It waits on the 2024 tax or California AGI,
 * unless the 2025 California AGI makes line 5 line 2 (partIILines).
 */
function priorYearTaxShown(
  form: Accessor,
  info: Form5805Info,
  answers: Form5805Answers,
): number | undefined | "waiting" {
  if (answers.noTwelveMonthReturn) return undefined;
  const prior = info.priorYearCaTax;
  const rate = info.priorYearSafeHarborRate;
  if (prior !== undefined && rate !== undefined) return roundDollars(prior * rate);
  return isHighIncome(amount(form, "17_ca_agi"), answers.separateReturn) ? undefined : "waiting";
}

/*
 * DECISION (2026-12-01, by the author, 5805-3): Part III line 13 in columns (a) to (c).
 * - The form: "Enter the total credit amount from your 2025 Form 540, line 47"
 *   (ca-5805-face-2025::sec::face-part-iii::b01).
 * - The instructions: "Line 13 – Enter the special credits you are entitled
 *   to because of events that occurred during the months shown in the column
 *   headings" (ca-5805-inst-2025::sec::federal-annualized-income-worksheet::b04).
 * The engine follows the instructions in columns (a) to (c): the period's
 * stated credits (none when not stated). Column (d) is the whole year, where
 * both texts give Form 540 line 47. The form's own instructions decide.
 */
function periodColumn(period: CaAnnualizedPeriodFactValue): PartIIIColumnInputs {
  return {
    californiaAgi: period.californiaAgi,
    itemizedDeductions: period.itemizedDeductions ?? 0,
    federalAgi: period.federalAgi,
    deductionsNotLimited: period.deductionsNotLimited ?? 0,
    credits: period.credits ?? 0,
    alternativeMinimumTax: period.alternativeMinimumTax ?? 0,
  };
}

/* Column (d) is the return: Form 540 and Schedule CA (540) Part II lines 28 and 29. */
function yearColumn(form: Accessor): PartIIIColumnInputs {
  return {
    californiaAgi: amount(form, "17_ca_agi"),
    itemizedDeductions: numberOrBlank(form["schedule-ca.5.page2.total_itemized_28"]) ?? 0,
    itemizedAfterLimit: numberOrBlank(form["schedule-ca.5.page2.total_itemized_29"]) ?? 0,
    federalAgi: amount(form, "13_federal_agi"),
    deductionsNotLimited: 0,
    credits: amount(form, "47_total_credits"),
    alternativeMinimumTax: 0,
    otherTaxes: sum(
      read(form, "61_alternative_minimum_tax"),
      read(form, "62_behavioral_health_services_tax"),
    ),
  };
}

/* The FTB 3803 tax for line 10, or why it is not known yet. */
function form3803Tax(info: Form5805Info): number | "waiting" | { gap: string } {
  const totals = info.form3803Totals;
  if (info.mustFile?.["form-3803"]?.value !== true || totals === undefined) return 0;
  if (totals.kind === "waits") return "waiting";
  if (totals.kind === "unsupported") return { gap: totals.reason };
  return totals.line9;
}

/* Part III's inputs, or why they are not ready. */
function partIIIInputs(
  form: Accessor,
  info: Form5805Info,
  periods: readonly CaAnnualizedPeriodFactValue[],
  status: FilingStatus,
): Omit<PartIIIInputs, "requiredAnnualPayment"> | "waiting" | { gap: string } {
  const tax3803 = form3803Tax(info);
  if (typeof tax3803 !== "number") return tax3803;
  const line29 = numberOrBlank(form["schedule-ca.5.page2.total_itemized_29"]);
  const standard = lookupStandardDeduction("state-ca", 2025, status) ?? 0;
  const itemizes = line29 !== undefined && line29 > standard;
  return {
    columns: [...periods.map(periodColumn), yearColumn(form)],
    itemizes,
    /* "Enter the total standard deduction allowed for your filing status in each column even if you itemized" (federal-annualized-income-worksheet::b04). */
    standardDeduction: itemizes ? standard : (read(form, "18_deductions") ?? standard),
    limitThreshold: LINE_29_FEDERAL_AGI_THRESHOLD[status],
    taxOn: (taxable) => caTaxOnTaxableIncome(taxable, status),
    form3803Tax: tax3803,
    exemptionCredits: amount(form, "32_exemption_credits"),
  };
}

function inputsOf(
  form: Accessor,
  info: Form5805Info,
  answers: Form5805Answers,
): Form5805Inputs | NotReady {
  const notReady = line1NotReady(form, info);
  if (notReady !== undefined) return notReady;
  const tax = read(form, "48_tax_after_credits");
  const shown = priorYearTaxShown(form, info, answers);
  if (tax === undefined || shown === "waiting") return "waiting";
  const status = info.californiaFilingStatus ?? answers.filingStatus;
  const base: Form5805Inputs = {
    partII: {
      taxAfterCredits: tax,
      lumpSumTax: read(form, "34_tax_amount"),
      alternativeMinimumTax: amount(form, "61_alternative_minimum_tax"),
      behavioralHealthTax: amount(form, "62_behavioral_health_services_tax"),
      withholding: sum(
        read(form, "71_ca_income_tax_withheld"),
        read(form, "73_withholding_592b_593"),
      ),
      californiaAgi: amount(form, "17_ca_agi"),
      separateReturn: answers.separateReturn,
      priorYearTaxShown: shown,
    },
    estimatedPaymentsTotal: answers.estimatedPaymentsTotal,
    estimatedPayments: answers.estimatedPayments,
    waiver: answers.waiver,
    unevenWithholding: answers.unevenWithholding,
    underpaymentPaidOn: answers.underpaymentPaidOn,
    earlyReturnPayment: answers.filedBeforeFebruary1 ? amount(form, "100_tax_due") : undefined,
  };
  if (!answers.annualizedPeriods) return base;
  if (!status) return "waiting";
  const partIII = partIIIInputs(form, info, answers.annualizedPeriods, status);
  return typeof partIII === "string" || "gap" in partIII ? partIII : { ...base, partIII };
}

export function form5805Outcome(form: Accessor, info: Form5805Info): Form5805Outcome {
  const answers = info.form5805;
  if (info.mustFile?.["form-5805"]?.value !== true || !answers) return { kind: "not_filed" };
  if (!answers.files540) return { kind: "gap", reason: NO_FORM_540 };
  if (answers.gap) return { kind: "gap", reason: answers.gap };
  if (answers.datedPaymentsWait || answers.priorYearWithholdingWaits) return { kind: "waiting" };
  if (answers.filedBeforeFebruary1 && answers.underpaymentPaidOn === undefined) {
    return { kind: "waiting" };
  }
  const inputs = inputsOf(form, info, answers);
  if (inputs === "waiting") return { kind: "waiting" };
  if ("gap" in inputs) return { kind: "gap", reason: inputs.gap };
  const result = form5805(inputs);
  return result.gap ? { kind: "gap", reason: result.gap } : { kind: "figured", result };
}
