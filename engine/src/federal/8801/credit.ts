/*
 * Form 8801 lines 22–26: the 2025 return. Every function reads cross-form
 * fields by full id, so Schedule 3 can call them with its own accessor.
 */

import { sumWhenAllKnown } from "../../lineAmount.js";
import { atLeast, numberOrBlank, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { claimsByElection, foreignTaxCredit, foreignTaxCreditGap } from "../1116/credit.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import { isGap } from "../1116/lines.js";
import { dependentCareCreditGap } from "../2441/creditGap.js";
import type { Form2441FilingInfo } from "../2441/filingInfo.js";
import { generalBusinessCreditGap } from "../3800/receivers.js";
import { form1040Line16Of, schedule2Line1zOf, type RegularTaxInfo } from "../3800/regularTax.js";
import type { Form3800Info } from "../3800/tax.js";
import { line5aFrom5695 } from "../5695/receivers.js";
import type { AmtInfo } from "../6251/adjustments.js";
import { amtForeignTaxCreditOf } from "../6251/amtForeignTaxCredit.js";
import { mortgageCreditGap, type CreditLimitInfo } from "../8396/creditGap.js";
import { electricVehicleCreditGap } from "../8834/credit.js";
import { line6cFrom8839 } from "../8839/receivers.js";
import { homebuyerCreditGap } from "../8859/creditLimit.js";
import { nonrefundableCreditGap } from "../8863/credit.js";
import type { Form8863FilingInfo } from "../8863/filingInfo.js";
import { creditGap } from "../8880/credit.js";
import type { Form8880FilingInfo } from "../8880/filingInfo.js";
import { refuelingCreditGap } from "../8911/credit.js";
import type { Form8911FilingInfo } from "../8911/filingInfo.js";
import { cleanVehicleCreditGap } from "../8936/credit.js";
import { line6lGap } from "../8978/receivers.js";
import type { Form8801FilingInfo } from "./filingInfo.js";
import { lines24To26, type Lines24To26 } from "./lines.js";

type Accessor = { readonly [fieldId: string]: unknown };
type Value = number | Unsupported | undefined;

/* Every slot the credit lines read: this form's, and the gaps of the credits line 22 subtracts. */
export type Form8801CreditInfo = Form8801FilingInfo &
  Form3800Info &
  RegularTaxInfo &
  CreditLimitInfo &
  Form8880FilingInfo &
  Form8863FilingInfo &
  Form1116FilingInfo &
  Form2441FilingInfo &
  Form8911FilingInfo;

/*
 * Line 22 subtracts these Schedule 3 lines: 1 through 6z but not 6b (this
 * credit) or 6k (Form 8912), and not 6e, which is reserved
 * (irs-8801-inst-2025::sec::line-22::b01).
 */
const SCHEDULE_3_CREDITS = [
  "schedule-3.0.line.1",
  "schedule-3.0.line.2",
  "schedule-3.0.line.3",
  "schedule-3.0.line.4",
  "schedule-3.0.line.5a",
  "schedule-3.0.line.5b",
  "schedule-3.0.line.6a",
  "schedule-3.0.line.6c",
  "schedule-3.0.line.6d",
  "schedule-3.0.line.6f",
  "schedule-3.0.line.6g",
  "schedule-3.0.line.6h",
  "schedule-3.0.line.6i",
  "schedule-3.0.line.6j",
  "schedule-3.0.line.6l",
  "schedule-3.0.line.6m",
  "schedule-3.0.line.6z_amount",
] as const;

/*
 * Each credit line 22 subtracts, with the form that sends it. While that form
 * files with an answer missing and the line is blank, the credit waits: line
 * 22 waits too, never taking the credit as 0.
 */
const CREDIT_SOURCES: ReadonlyArray<[fieldId: string, formId: string]> = [
  ["form-1040.line.19", "schedule-8812"],
  ["schedule-3.0.line.1", "form-1116"],
  ["schedule-3.0.line.2", "form-2441"],
  ["schedule-3.0.line.3", "form-8863"],
  ["schedule-3.0.line.4", "form-8880"],
  ["schedule-3.0.line.5a", "form-5695"],
  ["schedule-3.0.line.5b", "form-5695"],
  ["schedule-3.0.line.6a", "form-3800"],
  ["schedule-3.0.line.6c", "form-8839"],
  ["schedule-3.0.line.6d", "schedule-r"],
  ["schedule-3.0.line.6f", "form-8936"],
  ["schedule-3.0.line.6g", "form-8396"],
  ["schedule-3.0.line.6h", "form-8859"],
  ["schedule-3.0.line.6i", "form-8834"],
  ["schedule-3.0.line.6j", "form-8911"],
  ["schedule-3.0.line.6l", "form-8978"],
  ["schedule-3.0.line.6m", "form-8936"],
];

function creditsWait(form: Accessor, info: Form8801CreditInfo): boolean {
  if (info.foreignTax?.taxesWaiting === true) return true;
  return CREDIT_SOURCES.some(
    ([fieldId, formId]) =>
      numberOrBlank(form[fieldId]) === undefined &&
      info.mustFile?.[formId]?.value === true &&
      (info.missingInputs?.[formId]?.length ?? 0) > 0,
  );
}

/*
 * Why a credit line 22 subtracts is an engine gap; undefined when each is a
 * number or blank. Schedule 3 lines 5b and 6d and Form 1040 line 19 (Schedule
 * 8812) have no gap of their own that blanks them: the Schedule 8812 one is the
 * adoption credit below (irs-8801-inst-2025::sec::line-22::b01).
 */
function otherCreditsGap(form: Accessor, info: Form8801CreditInfo): string | undefined {
  const adoption = line6cFrom8839(form, info)?.value;
  const cleanEnergy = line5aFrom5695(form, info);
  const gaps = [
    typeof cleanEnergy === "object" ? cleanEnergy.reason : undefined,
    foreignTaxCreditGap(form, info),
    dependentCareCreditGap(form, info),
    nonrefundableCreditGap(form, info)?.reason,
    creditGap(form, info)?.reason,
    typeof adoption === "object" ? adoption.reason : undefined,
    cleanVehicleCreditGap(form, info),
    mortgageCreditGap(form, info),
    homebuyerCreditGap(form, info),
    refuelingCreditGap(form, info),
    electricVehicleCreditGap(form, info),
    generalBusinessCreditGap(form, info),
    line6lGap(info),
  ];
  const gap = gaps.find((reason) => reason !== undefined);
  return gap === undefined
    ? undefined
    : `Line 22 subtracts a credit the engine cannot figure: ${gap}`;
}

/*
 * Line 22 (irs-8801-inst-2025::sec::line-22::b01): Form 1040 line 16 plus
 * Schedule 2 line 1z, less Form 1040 line 19 and the Schedule 3 credits above.
 * "If the result is zero or less, enter -0-." Lines 16 and 1z come through
 * Form 3800's readers (3800/regularTax.ts), which tell a gap from a wait (a
 * Form 4255 or Form 8962 gap in line 1z is a gap here); a credit that waits
 * leaves line 22 blank (creditsWait).
 */
export function line22Of(form: Accessor, info: Form8801CreditInfo): Value {
  const gap = otherCreditsGap(form, info);
  if (gap !== undefined) return unsupported(gap);
  const tax = sumWhenAllKnown(form1040Line16Of(form, info), schedule2Line1zOf(form, info));
  if (typeof tax !== "number") return tax;
  if (creditsWait(form, info)) return undefined;
  const credits = sum(form["form-1040.line.19"], ...SCHEDULE_3_CREDITS.map((id) => form[id]));
  return atLeast(0, tax - credits);
}

const NO_FORM_6251 =
  "Line 23 is 2025 Form 6251 line 9, and Form 6251 does not file (decisions.scope.must_file_6251 is false).";

const FORM_6251_LINE_7 = "form-6251.0.line.7_tax_on_line_6";

/*
 * The AMT foreign tax credit that Form 6251 line 8 would hold, also when that
 * form leaves line 8 blank: with the election, the Schedule 3 line 1 amount
 * (irs-6251-inst-2025::sec::line-8-alternative-minimum-tax-foreign-tax::b02);
 * with Form 1116, line 35 of the AMT Forms 1116 that Form 6251 figures
 * (6251/amtForeignTaxCredit.ts); 0 with no foreign tax credit. Undefined while
 * the credit waits.
 */
function amtForeignTaxCredit(form: Accessor, info: Form8801CreditInfo): Value {
  const credit = foreignTaxCredit(form, info);
  if (isGap(credit)) return credit;
  if (claimsByElection(info) || info.foreignTax?.taxesWaiting === true) return credit;
  if (info.mustFile?.["form-1116"]?.value !== true) return 0;
  return amtForeignTaxCreditOf(form, info as unknown as AmtInfo);
}

/*
 * Line 23: the 2025 tentative minimum tax, Form 6251 line 7 less the AMT
 * foreign tax credit, never below 0.
 *
 * DECISION (2026-11-24): line 23 is the tentative minimum tax after the AMT foreign tax credit.
 * - Form 8801 line 23: "Enter the amount from your 2025 Form 6251, line 9"; and
 *   Form 6251 line 9: "Tentative minimum tax. Subtract line 8 from line 7"
 *   (the blank forms).
 * - Form 6251 instructions: "If the amount on line 10 is greater than or equal
 *   to the amount on line 7 ... Leave line 8 blank and enter -0- on line 11",
 *   and a person who can carry the unused credit "will need to complete line 8
 *   for your records"
 *   (irs-6251-inst-2025::sec::line-8-alternative-minimum-tax-foreign-tax::b01).
 * The engine takes line 7 less the credit line 8 would hold, also when Form
 * 6251 leaves line 8 blank. Line 9 is defined as line 7 less line 8; leaving
 * line 8 blank is a shortcut for a person who owes no AMT, and it must not
 * shrink this credit. Form 6251's own lines 8 and 9 still follow its
 * instructions (line9Of).
 */
export function line23Of(form: Accessor, info: Form8801CreditInfo): Value {
  if (info.mustFile?.["form-6251"]?.value !== true) return unsupported(NO_FORM_6251);
  const line7 = numberOrBlank(form[FORM_6251_LINE_7]);
  if (line7 === undefined) return undefined;
  const credit = amtForeignTaxCredit(form, info);
  if (credit === undefined || isGap(credit)) return credit;
  return atLeast(0, line7 - credit);
}

/* Line 21 once figured; lines 22–26 follow only when it is above 0 ("If zero or less, stop here"). */
export function line21Of(info: Form8801FilingInfo): Value {
  const priorYear = info.form8801PriorYear;
  if (priorYear?.partII !== undefined) return priorYear.partII.line21;
  const gap = priorYear?.line11Gap ?? priorYear?.line12Gap;
  return gap === undefined ? undefined : unsupported(gap);
}

/* Lines 24–26, or the gap or wait that keeps them blank. */
export function lines24To26Of(
  form: Accessor,
  info: Form8801CreditInfo,
): Lines24To26 | Unsupported | undefined {
  const line21 = line21Of(info);
  if (typeof line21 !== "number") return line21;
  if (line21 <= 0) return undefined;
  const line22 = line22Of(form, info);
  if (typeof line22 !== "number") return line22;
  const line23 = line23Of(form, info);
  if (typeof line23 !== "number") return line23;
  return lines24To26(line21, line22, line23);
}

/*
 * Schedule 3 line 6b: Form 8801 line 25 ("Also enter this amount on your 2025
 * Schedule 3 (Form 1040), line 6b"). Undefined when Form 8801 does not file, so
 * Schedule 3 keeps its old reason; a credit of 0 leaves the line blank.
 */
export function line6bFrom8801(
  form: Accessor,
  info: Form8801CreditInfo,
): { value: Value } | undefined {
  if (info.mustFile?.["form-8801"]?.value !== true) return undefined;
  const lines = lines24To26Of(form, info);
  if (lines === undefined || "unsupported" in lines) return { value: lines };
  return { value: lines.line25 > 0 ? lines.line25 : undefined };
}
