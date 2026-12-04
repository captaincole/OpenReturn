/*
 * Form 4562 Part I, the section 179 expense deduction (lines 1–13). The
 * limits "apply to the taxpayer, and not to each separate business or
 * activity" (irs-4562-inst-2025::sec::line-12::b01), so Part I adds the
 * return's activities: one activity's own form, or the "Summary" when two or
 * more have a deduction (summary.ts). Pure arithmetic on the answers; each
 * line is in whole dollars.
 */

import type { DepreciableAsset, ScopedDepreciation } from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";
import { businessBasis, placedIn2025 } from "./assets.js";
import { section179Status, section179Waits, withAllowedSection179 } from "./eligibility.js";
import { partVFigures } from "./partV.js";

/* irs-4562-inst-2025::sec::line-1::b01: the 2025 maximum. */
export const SECTION_179_MAXIMUM = 2500000;
/* ::line-3::b01 and Worksheet 1 line 6: the threshold cost. */
export const SECTION_179_THRESHOLD = 4000000;
/* ::line-5::b01: married filing separately, each spouse takes 50% unless both elect another split. */
const DEFAULT_SHARE_PERCENT = 50;
const PERCENT = 100;
/* Line 6 has two rows. */
export const SECTION_179_ROWS = 2;

/* The taxpayer states line 11's income (and the married filing separately answers) once; two activities that state different amounts. */
export const SECTION_179_ANSWERS_DIFFER =
  "Two activities state different section 179 answers for the taxpayer (the line 11 business income, the spouse's section 179 cost or the line 5 share); Part I takes one amount for the return (irs-4562-inst-2025::sec::line-12::b01).";

export interface Section179Figures {
  /* Part I is filled: an asset has a section 179 election, or a carryover exists. */
  applies: boolean;
  gap?: string;
  /*
   * Line 7 is line 29 (irs-4562-inst-2025::sec::line-7::b01), and Part V
   * cannot figure it: lines 7, 8, 9, 12 and 13 are gaps with it.
   */
  line7Gap?: string;
  /* Line 11's business income is not stated, or an election waits for an answer (eligibility.ts). */
  waits: boolean;
  /* Whether an election is section 179 property waits for an answer: lines 1–13 are not known. */
  eligibilityWaits: boolean;
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  /* Line 6 rows: the 2025 assets other than listed property with an allowed election. */
  line6: DepreciableAsset[];
  line7: number | undefined;
  /* Lines 8–11 are blank when line 5 is zero (::line-5::b01: "skip lines 6 through 11"). */
  line8: number | undefined;
  line9: number | undefined;
  line10: number | undefined;
  line11: number | undefined;
  line12: number | undefined;
  line13: number | undefined;
}

/* Line 6 leaves out listed property (irs-4562-inst-2025::sec::line-6::b01); line 7 takes it. */
const electing = (asset: DepreciableAsset) =>
  (asset.section179Elected ?? 0) > 0 && !asset.listedProperty && placedIn2025(asset);

/*
 * Line 2: the business-use cost of the activity's section 179 property placed
 * in service in 2025 (eligibility.ts), listed property used more than 50%
 * included (::line-2::b01). The spouse's cost is added once, by Part I.
 */
export function section179PropertyCost(depreciation: ScopedDepreciation): number {
  const allowed = withAllowedSection179(depreciation);
  const qualifyingListed = new Set(partVFigures(allowed).rows26.map((row) => row.asset));
  const property = (allowed.assets ?? []).filter(
    (asset) =>
      section179Status(asset, allowed) === "eligible" &&
      (!asset.listedProperty || qualifyingListed.has(asset)),
  );
  return roundDollars(sum(...property.map(businessBasis)));
}

/* Part I applies when an asset of this activity has an allowed section 179 election, or a carryover exists. */
export function section179Applies(depreciation: ScopedDepreciation | undefined): boolean {
  const assets = withAllowedSection179(depreciation ?? {}).assets ?? [];
  return (
    assets.some((asset) => placedIn2025(asset) && (asset.section179Elected ?? 0) > 0) ||
    (depreciation?.section179Carryover ?? 0) > 0
  );
}

/* One answer the taxpayer states for the return: the stated amount, or a conflict when two differ. */
function sharedAnswer(parts: ScopedDepreciation[], read: (part: ScopedDepreciation) => unknown) {
  const stated = [...new Set(parts.map(read).filter((value) => value !== undefined))];
  return { value: stated[0] as number | undefined, conflict: stated.length > 1 };
}

/* Line 5: line 1 less line 4, and married filing separately, this spouse's share. */
function dollarLimitation(
  line1: number,
  line4: number,
  spouseCost: number | undefined,
  sharePercent: number | undefined,
) {
  const limitation = atLeast(0, line1 - line4);
  if (spouseCost === undefined) return limitation;
  return roundDollars((limitation * (sharePercent ?? DEFAULT_SHARE_PERCENT)) / PERCENT);
}

/* Lines 1–5: the limits, from the return's section 179 property. */
function limits(parts: ScopedDepreciation[], spouseCost: number | undefined, share?: number) {
  const line2 = roundDollars(sum(...parts.map(section179PropertyCost), spouseCost));
  // Worksheet 1 (irs-4562-inst-2025::sec::line-3::b01–b02): the smaller of the cost and $2,500,000.
  const line1 = Math.min(line2, SECTION_179_MAXIMUM);
  const line3 = SECTION_179_THRESHOLD;
  const line4 = atLeast(0, line2 - line3);
  return { line1, line2, line3, line4, line5: dollarLimitation(line1, line4, spouseCost, share) };
}

/* Lines 1–13 for one activity's answers, or for the return's activities (the "Summary"). */
export function section179Figures(
  input: ScopedDepreciation | readonly ScopedDepreciation[],
): Section179Figures {
  const parts = (Array.isArray(input) ? input : [input]).map(withAllowedSection179);
  const income = sharedAnswer(parts, (part) => part.section179BusinessIncome);
  const spouseCost = sharedAnswer(parts, (part) => part.spouseSection179Cost);
  const share = sharedAnswer(parts, (part) => part.section179LimitSharePercent);
  const conflict = income.conflict || spouseCost.conflict || share.conflict;
  const gap = conflict ? SECTION_179_ANSWERS_DIFFER : undefined;
  const lines1to5 = limits(parts, spouseCost.value, share.value);
  const line10 = sumOrBlank(...parts.map((part) => roundDollars(part.section179Carryover)));
  const applies = parts.some(section179Applies);
  const eligibilityWaits = applies && parts.some(section179Waits);
  const waits = applies && (income.value === undefined || eligibilityWaits);
  const base = { applies, gap, eligibilityWaits, waits, ...lines1to5, line10 };
  const line6 = parts.flatMap((part) => (part.assets ?? []).filter(electing));
  const partsV = parts.map(partVFigures);
  const line7 = sumOrBlank(...partsV.map((partV) => partV.line29));
  const line7Gap = partsV.find(
    (partV) => partV.gap !== undefined && partV.line29 !== undefined,
  )?.gap;
  if (lines1to5.line5 === 0) {
    // ::line-5::b01: "skip lines 6 through 11, enter zero on line 12, and enter the carryover ... on line 13".
    return {
      ...base,
      waits: eligibilityWaits,
      line6: [],
      line7: undefined,
      line8: undefined,
      line9: undefined,
      line11: undefined,
      line12: eligibilityWaits ? undefined : 0,
      line13: eligibilityWaits ? undefined : (line10 ?? 0),
    };
  }
  const line8 = roundDollars(sum(...line6.map((asset) => asset.section179Elected), line7));
  const line9 = Math.min(lines1to5.line5, line8);
  // ::line-11::b01: "the smaller of line 5 or the total taxable income" (the form: "not less than zero").
  const line11 =
    income.value === undefined
      ? undefined
      : Math.min(lines1to5.line5, atLeast(0, roundDollars(income.value)));
  const known = line11 !== undefined && !eligibilityWaits;
  const line12 = known ? Math.min(line9 + (line10 ?? 0), line11) : undefined;
  const line13 = line12 === undefined ? undefined : line9 + (line10 ?? 0) - line12;
  return { ...base, line7Gap, line6, line7, line8, line9, line11, line12, line13 };
}
