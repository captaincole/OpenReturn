/*
 * Form 8912 Parts I and II from the return. Every function reads cross-form
 * fields by their full id, so Schedule 3 can call them with its own accessor.
 */

import { numberOrBlank, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { foreignTaxCreditGap } from "../1116/credit.js";
import { dependentCareCreditGap } from "../2441/creditGap.js";
import { generalBusinessCreditGap, line6aFrom3800 } from "../3800/receivers.js";
import { line5aFrom5695 } from "../5695/receivers.js";
import { amtGap } from "../6251/foreignTaxCredit.js";
import { mortgageCreditGap } from "../8396/creditGap.js";
import {
  line21Of,
  line6bFrom8801,
  lines24To26Of,
  type Form8801CreditInfo,
} from "../8801/credit.js";
import { electricVehicleCreditGap } from "../8834/credit.js";
import { line6cFrom8839 } from "../8839/receivers.js";
import { homebuyerCreditGap } from "../8859/creditLimit.js";
import { nonrefundableCreditGap } from "../8863/credit.js";
import { creditGap } from "../8880/credit.js";
import { refuelingCreditGap } from "../8911/credit.js";
import { cleanVehicleCreditGap } from "../8936/credit.js";
import { line6lGap } from "../8978/receivers.js";
import type { Form8912FilingInfo, Form8912Inputs } from "./filingInfo.js";
import {
  line12,
  line14,
  PART_III_ROWS,
  partI,
  partII,
  type PartIILines,
  type PartILines,
} from "./lines.js";

export type Accessor = { readonly [fieldId: string]: unknown };
type Value = number | Unsupported | undefined;

/* Every slot Part II reads: this form's, and the gaps of the credits on lines 10a to 10d. */
export type Form8912CreditInfo = Form8912FilingInfo & Form8801CreditInfo;

const files = (info: Form8912CreditInfo, formId: string) => info.mustFile?.[formId]?.value === true;

/* Part III in groups of 20 rows: one line 14 for each copy of Part III (line-14::b01). */
export function partIIIPages(inputs: Form8912Inputs): number[][] {
  const pages: number[][] = [];
  for (let start = 0; start < inputs.partIII.length; start += PART_III_ROWS) {
    pages.push(inputs.partIII.slice(start, start + PART_III_ROWS).map((row) => row.amount));
  }
  return pages;
}

/* Part I, or undefined while a Part IV waits (its line 20 is not known). */
export function partIOf(info: Form8912FilingInfo): PartILines | undefined {
  const inputs = info.form8912;
  if (inputs === undefined) return undefined;
  const lines20 = inputs.partIV.map((form) => form.lines?.line20);
  if (lines20.some((line) => line === undefined)) return undefined;
  const lines14 = partIIIPages(inputs).map((page) => line14(page));
  return partI(lines14, lines20 as number[], inputs.carryforward);
}

/* Why a credit lines 10a to 10d add is an engine gap; undefined when each is a number or blank. */
function creditsBeforeGap(form: Accessor, info: Form8912CreditInfo): string | undefined {
  const adoption = line6cFrom8839(form, info)?.value;
  const cleanEnergy = line5aFrom5695(form, info);
  const priorYearMinimumTax = line6bFrom8801(form, info)?.value;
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
    typeof priorYearMinimumTax === "object" ? priorYearMinimumTax.reason : undefined,
    line6lGap(info),
  ];
  const gap = gaps.find((reason) => reason !== undefined);
  return gap === undefined
    ? undefined
    : `Lines 10a to 10d add a credit the engine cannot figure: ${gap}`;
}

/*
 * Each credit on lines 10a and 10b, with the form that sends it. While that
 * form files with an answer missing and the line is blank, Part II waits
 * instead of reading the credit as $0 (matching Form 8801's creditsWait).
 */
const CREDIT_SOURCES: ReadonlyArray<[fieldId: string, formId: string]> = [
  ["form-1040.line.19", "schedule-8812"],
  ["schedule-3.0.line.1", "form-1116"],
  ["schedule-3.0.line.2", "form-2441"],
  ["schedule-3.0.line.3", "form-8863"],
  ["schedule-3.0.line.4", "form-8880"],
  ["schedule-3.0.line.5a", "form-5695"],
  ["schedule-3.0.line.5b", "form-5695"],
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

function creditsWait(form: Accessor, info: Form8912CreditInfo): boolean {
  if (info.foreignTax?.taxesWaiting === true) return true;
  if (files(info, "form-3800") && line6aFrom3800(form, info)?.value === undefined) return true;
  if (files(info, "form-8801")) {
    const line21 = line21Of(info);
    if (line21 === undefined) return true;
    if (typeof line21 === "number" && line21 > 0 && lines24To26Of(form, info) === undefined) {
      return true;
    }
  }
  return CREDIT_SOURCES.some(
    ([fieldId, formId]) =>
      numberOrBlank(form[fieldId]) === undefined &&
      files(info, formId) &&
      (info.missingInputs?.[formId]?.length ?? 0) > 0,
  );
}

/*
 * Line 10b: "the amount from Form 1040, 1040-SR, or 1040-NR, line 19; and
 * Schedule 3 (Form 1040), lines 2 through 5b, 6c through 6j, and 6l through
 * 6z" (irs-8912-inst-2025::sec::line-10b::b01). Line 6e is reserved.
 */
const LINE_10B_CREDITS = [
  "form-1040.line.19",
  "schedule-3.0.line.2",
  "schedule-3.0.line.3",
  "schedule-3.0.line.4",
  "schedule-3.0.line.5a",
  "schedule-3.0.line.5b",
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

/* Line 7: "the sum of the tax reported on Form 1040 ... line 16; and Schedule 2 (Form 1040), line 1z". */
function line7Of(form: Accessor): number | undefined {
  const line16 = numberOrBlank(form["form-1040.line.16"]);
  if (line16 === undefined) return undefined;
  return line16 + sum(form["schedule-2.0.line.1z_total_lines_1a_through_1y"]);
}

const FORM_6251_LINE_11 = "form-6251.0.line.11_amt";

/*
 * Line 8: "the alternative minimum tax from Form 6251, line 11". Blank with no
 * Form 6251; a gap on its line 11 is a gap here; blank while it waits.
 */
function line8Of(form: Accessor, info: Form8912CreditInfo): Value | "waits" {
  if (!files(info, "form-6251")) return undefined;
  const gap = amtGap(form, info);
  if (gap !== undefined) return gap;
  return numberOrBlank(form[FORM_6251_LINE_11]) ?? "waits";
}

/* Lines 7 to 11, or the gap or wait that keeps them blank. */
export function partIIOf(form: Accessor, info: Form8912CreditInfo): PartIILines | Value {
  const gap = creditsBeforeGap(form, info);
  if (gap !== undefined) return unsupported(gap);
  const line7 = line7Of(form);
  if (line7 === undefined) return undefined;
  const line8 = line8Of(form, info);
  if (line8 === "waits" || typeof line8 === "object") return line8 === "waits" ? undefined : line8;
  if (creditsWait(form, info)) return undefined;
  return partII(line7, line8, {
    line10a: numberOrBlank(form["schedule-3.0.line.1"]),
    line10b: sumOrBlank(...LINE_10B_CREDITS.map((id) => form[id])),
    line10c: numberOrBlank(form["schedule-3.0.line.6a"]),
    line10d: numberOrBlank(form["schedule-3.0.line.6b"]),
  });
}

/* One line of Part II, or its gap or wait. */
export function partIILine(
  form: Accessor,
  info: Form8912CreditInfo,
  pick: (lines: PartIILines) => number | undefined,
): Value {
  const lines = partIIOf(form, info);
  if (lines === undefined || typeof lines !== "object" || "unsupported" in lines) return lines;
  return pick(lines);
}

/*
 * Line 12: the smallest of line 4, line 11 and the pass-through formula
 * (irs-8912-inst-2025::sec::line-12::b02, ::b03); the formula divides by the
 * taxable income, Form 1040 line 15.
 *
 * DECISION (2026-11-26, by the author): the engine takes no deduction this
 * year for a CREB credit line 12 cannot use.
 * - "If you can't use all of the credit from Part I because of the tax
 *   liability limit ..., you can deduct the unused credit for the current tax
 *   year" (irs-8912-inst-2025::sec::line-12::b01).
 * - "However, you can choose to deduct the unused credit in the next tax year
 *   instead of the current tax year", and a current-year deduction needs the
 *   "trial and error" method (the same block).
 * The engine always takes the next-year choice, one rule every time, so line
 * 12 is figured once from this year's tax.
 */
export function line12Of(form: Accessor, info: Form8912CreditInfo): Value {
  const part1 = partIOf(info);
  const part2 = partIIOf(form, info);
  if (part1 === undefined) return undefined;
  if (part2 === undefined || typeof part2 !== "object" || "unsupported" in part2) return part2;
  const interests = info.form8912?.passThroughCrebs;
  if (interests === undefined) return undefined;
  const taxableIncome = numberOrBlank(form["form-1040.line.15"]);
  if (interests.length > 0 && taxableIncome === undefined) return undefined;
  return line12(
    part1.line4,
    part2.line11,
    interests,
    taxableIncome ?? 0,
    info.form8912?.nonPassThroughCrebCredit,
  );
}

/*
 * Schedule 3 line 6k: line 12 ("Report this amount on Schedule 3 (Form 1040),
 * line 6k"; irs-1040-inst-2025::sec::line-6k::b01). Undefined when Form 8912
 * does not file, so Schedule 3 keeps its old reason; blank when line 12 is 0.
 */
export function line6kFrom8912(
  form: Accessor,
  info: Form8912CreditInfo,
): { value: Value } | undefined {
  if (!files(info, "form-8912")) return undefined;
  const credit = line12Of(form, info);
  return { value: credit === 0 ? undefined : credit };
}
