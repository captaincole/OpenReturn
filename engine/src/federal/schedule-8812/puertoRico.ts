/*
 * MANUAL EDIT: a bona fide resident of Puerto Rico (the puerto_rico.residence
 * fact). No IRS form holds the exclusion, so this file sends the answers to the
 * lines that read them: Schedule 8812 lines 2a, 20 Next and 21, Credit Limit
 * Worksheet B lines 6 and 7, and Form 1040 line 12e and its main-home box.
 * Lines are read by full field id, so any form's accessor works.
 */

import type { FormAccessor } from "../../defineForm.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form4563FilingInfo } from "../4563/filingInfo.js";
import { allowableShare } from "../4563/lines.js";
import { usGrossIncome } from "../4563/receivers.js";
import { excludesIncome } from "../4563/results.js";
import type { Schedule8812FilingInfo } from "./filingInfo.js";

type Lines = FormAccessor<object>;
export type PuertoRicoInfo = Pick<Schedule8812FilingInfo, "puertoRicoResidence">;

const GROSS_INCOME_MISSING =
  "The Puerto Rico residence fact has no excluded gross income, which shares the standard deduction (irs-pub-501-2025::sec::residents-of-puerto-rico::b01).";
const GROSS_INCOME_GAP =
  "Puerto Rico income is excluded, so the standard deduction is shared by gross income (irs-pub-501-2025::sec::residents-of-puerto-rico::b01; Pub. 570, chapter 4), and this return has income whose gross income the engine does not figure: a business, rental, farm or Form 4797 amount, a Schedule D, a net operating loss, or Form 2555.";
const BOTH_EXCLUSIONS =
  "Both Puerto Rico and American Samoa income (Form 4563) are excluded; the engine shares the standard deduction for one territory at a time.";
const DEDUCTION_GAP =
  "Puerto Rico income is excluded: itemized deductions and the increased standard deduction are shared by gross income (Pub. 570, chapter 4), and the engine does not share them.";

/* Someone on the return was a bona fide resident of Puerto Rico. */
export const bonaFidePuertoRicoResident = (info: PuertoRicoInfo): boolean =>
  info.puertoRicoResidence !== undefined;

/*
 * Line 2a, "Enter income from Puerto Rico that you excluded"
 * (irs-1040s8-face-2025::sec::face-part-i::b01), in whole dollars. Blank
 * without residence: nothing is excluded. Undefined while the amount is missing.
 */
export function puertoRicoExcludedIncome(info: PuertoRicoInfo): number | undefined {
  const excluded = info.puertoRicoResidence?.excludedIncome;
  return excluded === undefined ? undefined : roundDollars(excluded);
}

/* The resident's line 2a amount is missing: line 3 waits for it. */
export const puertoRicoWaits = (info: PuertoRicoInfo): boolean =>
  bonaFidePuertoRicoResident(info) && info.puertoRicoResidence?.excludedIncome === undefined;

/*
 * Line 21's Puerto Rico part: "Puerto Rico Form(s) 499R-2/W-2PR, boxes 21 and
 * 23" (irs-1040s8-inst-2025::sec::line-21::b01;
 * credit-limit-worksheet-b-keep-for-your-records::b03). 0 without residence;
 * undefined while an amount is missing.
 */
export function puertoRicoWithheldTaxes(info: PuertoRicoInfo): number | undefined {
  const residence = info.puertoRicoResidence;
  if (residence === undefined) return 0;
  const { socialSecurityTaxWithheld, medicareTaxWithheld } = residence;
  if (socialSecurityTaxWithheld === undefined || medicareTaxWithheld === undefined) {
    return undefined;
  }
  return sum(socialSecurityTaxWithheld, medicareTaxWithheld);
}

/*
 * Form 1040 line 12e: "If you receive income from Puerto Rican sources that
 * isn't subject to U.S. tax, you must reduce your standard deduction"
 * (irs-pub-501-2025::sec::residents-of-puerto-rico::b01). The reduction is
 * Pub. 570's fraction, the one Form 4563 uses: gross income subject to U.S.
 * tax over gross income from all sources (federal/4563/lines.ts
 * allowableShare). The deduction passes through without residence or with no
 * excluded gross income.
 */
export function puertoRicoStandardDeduction(
  form: Lines,
  info: PuertoRicoInfo & Form4563FilingInfo,
  deduction: number | Unsupported | undefined,
): number | Unsupported | undefined {
  const residence = info.puertoRicoResidence;
  if (residence === undefined || typeof deduction !== "number") return deduction;
  const excludedGross = residence.excludedGrossIncome;
  if (excludedGross === undefined) return unsupported(GROSS_INCOME_MISSING);
  if (excludedGross <= 0) return deduction;
  if (excludesIncome(info)) return unsupported(BOTH_EXCLUSIONS);
  const usGross = usGrossIncome(form, info);
  if (typeof usGross !== "number") return unsupported(GROSS_INCOME_GAP);
  return allowableShare(deduction, usGross, excludedGross);
}

/* Form 1040 line 12e with itemized deductions or the increased standard deduction; none with 0 excluded. */
export function puertoRicoDeductionGap(info: PuertoRicoInfo): Unsupported | undefined {
  const residence = info.puertoRicoResidence;
  if (residence === undefined || residence.excludedGrossIncome === 0) return undefined;
  return unsupported(DEDUCTION_GAP);
}
