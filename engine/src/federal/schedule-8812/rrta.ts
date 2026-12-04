/*
 * Lines 8 to 15 of the Additional Medicare Tax and RRTA Tax Worksheet
 * (irs-1040s8-inst-2025::sec::additional-medicare-tax-and-rrta-tax-worksheet::b02,
 * ::b03): the tier 1 railroad retirement taxes that Schedule 8812 line 21 and
 * Credit Limit Worksheet B line 7 add, "Add lines 6, 7, 11, and 15" (line 16).
 * Section 24(d)(2)(C)(i) counts "the taxes imposed by sections 3101 and
 * 3201(a)" (usc-26-2025::sec::s24::d-2).
 *
 * - An employee of a railroad (lines 8 to 11): the tier 1 tax and the Medicare
 *   tax in W-2 box 14, and Form 8959 line 17.
 * - An employee representative (lines 12 to 15): half of the tier 1 tax and of
 *   the tier 1 Medicare tax of every Form CT-2 (lines 1 and 2), and half of
 *   Form 8959 line 17.
 *
 * "Do not include amounts in Form W-2, box 14, that are identified as
 * Additional Medicare Tax or Tier 2 tax" (::b02).
 */

import type { RailroadEmployeeRepresentativeFactValue, W2FactValue } from "../../facts/index.js";
import { sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { isRailroadW2, normalizedLabel } from "../8959/railroad.js";

/* "Tier 1 tax": a box 14 label with these words and no "Medicare". */
const TIER_1_WORDS = "TIER 1";
const MEDICARE_WORD = "MEDICARE";
/* Labels the worksheet leaves out: "Additional Medicare Tax" (shortened too) and "Tier 2 tax". */
const LEFT_OUT_WORDS = ["ADDITIONAL", "ADDL", "TIER 2"] as const;

const FORM_8959_LINE_17 = "form-8959.0.line.17_additional_medicare_tax_rrta";

export const SPLIT_LINE_17_GAP =
  "Form 8959 line 17 holds Additional Medicare Tax on RRTA compensation from a W-2 and from Form CT-2; the Additional Medicare Tax and RRTA Tax Worksheet puts the employee's part on line 10 and half of the employee representative's part on line 14 (irs-1040s8-inst-2025::sec::additional-medicare-tax-and-rrta-tax-worksheet::b03), and the engine has no split of line 17.";

/* The box 14 tier 1 amounts of the railroad W-2s, both spouses' on a joint return. */
export interface RailroadTier1 {
  /* Worksheet line 8: "Tier 1 tax". */
  tier1Tax: number;
  /* Worksheet line 9: "Medicare tax" (not Additional Medicare Tax). */
  medicareTax: number;
}

const leftOut = (label: string) => LEFT_OUT_WORDS.some((words) => label.includes(words));

const isTier1TaxLabel = (label: string) =>
  label.includes(TIER_1_WORDS) && !label.includes(MEDICARE_WORD) && !leftOut(label);

const isMedicareTaxLabel = (label: string) => label.includes(MEDICARE_WORD) && !leftOut(label);

/* Lines 8 and 9 from the railroad W-2s; undefined when no W-2 is a railroad W-2. */
export function railroadTier1Of(w2s: readonly W2FactValue[]): RailroadTier1 | undefined {
  const railroad = w2s.filter(isRailroadW2);
  if (railroad.length === 0) return undefined;
  const entries = railroad
    .flatMap((w2) => w2.box14 ?? [])
    .map((entry) => ({ label: normalizedLabel(entry.label), amount: entry.amount }));
  const total = (pick: (label: string) => boolean) =>
    sum(...entries.filter((entry) => pick(entry.label)).map((entry) => entry.amount));
  return { tier1Tax: total(isTier1TaxLabel), medicareTax: total(isMedicareTaxLabel) };
}

/* The Form CT-2 answers lines 12 and 13 read are stated. */
export const ct2TaxesStated = (ct2: RailroadEmployeeRepresentativeFactValue): boolean =>
  ct2.tier1Tax !== undefined && ct2.tier1MedicareTax !== undefined;

export interface RrtaInfo {
  /* Lines 8 and 9; undefined without a railroad W-2. */
  schedule8812RailroadTier1?: RailroadTier1;
  /* The stated Form CT-2 totals; undefined without Form CT-2. */
  schedule8812EmployeeRepresentative?: RailroadEmployeeRepresentativeFactValue;
}

/*
 * Lines 11 and 15 added, in dollars and cents; 0 with no RRTA. Undefined
 * while a Form CT-2 answer waits. Form 8959 line 17 goes on line 10 for an
 * employee and half of it on line 14 for an employee representative; with
 * both, the line has no stated split (a gap when it holds an amount).
 */
export function tier1RailroadTaxes(
  form: { readonly [fieldId: string]: unknown },
  info: RrtaInfo,
): number | Unsupported | undefined {
  const employee = info.schedule8812RailroadTier1;
  const representative = info.schedule8812EmployeeRepresentative;
  const line17 = sum(form[FORM_8959_LINE_17]);
  if (employee !== undefined && representative !== undefined && line17 > 0) {
    return unsupported(SPLIT_LINE_17_GAP);
  }
  if (representative !== undefined && !ct2TaxesStated(representative)) return undefined;
  const line11 = employee === undefined ? 0 : sum(employee.tier1Tax, employee.medicareTax, line17);
  const line15 =
    representative === undefined
      ? 0
      : sum(representative.tier1Tax, representative.tier1MedicareTax, line17) / 2;
  return sum(line11, line15);
}
