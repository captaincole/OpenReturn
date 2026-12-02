/*
 * Form 4562 Part I, the section 179 expense deduction, for one activity (lines
 * 1–13). Pure arithmetic on the activity's answers; the bindings print it and
 * line 12 goes to line 22. Each line is in whole dollars.
 */

import type { DepreciableAsset, ScopedDepreciation } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { businessBasis, placedIn2025, RECOVERY_YEARS } from "./assets.js";
import { partVFigures } from "./partV.js";

/* irs-4562-inst-2025::sec::line-1::b01: the 2025 maximum. */
export const SECTION_179_MAXIMUM = 2500000;
/* ::line-3::b01 and Worksheet 1 line 6: the threshold cost. */
export const SECTION_179_THRESHOLD = 4000000;
/* ::line-5::b01: married filing separately, each spouse takes 50% unless both elect another split. */
const DEFAULT_SHARE_PERCENT = 50;
const PERCENT = 100;
/* Section 179 property is tangible personal property: not the real property classes. */
const PERSONAL_PROPERTY_MAX_YEARS = 20;
/* Line 6 has two rows. */
export const SECTION_179_ROWS = 2;

/* irs-4562-inst-2025::sec::line-12::b01: one "Summary" Part I for every activity, allocated to each. */
export const SECTION_179_SUMMARY_GAP =
  'Two or more activities of this return have a section 179 deduction or carryover: line 12 is allocated from a "Summary" Form 4562 (irs-4562-inst-2025::sec::line-12::b01), which the engine does not prepare.';

export interface Section179Figures {
  /* Part I is filled: an asset of this activity has a section 179 election, or a carryover exists. */
  applies: boolean;
  gap?: string;
  /* Line 11's business income (or, married filing separately, the spouse's cost) is not stated. */
  waits: boolean;
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  /* Line 6 rows: the 2025 assets other than listed property with an election. */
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
 * Pub. 946 (irs-pub-946-2025::sec::excepted-property-2::b01): "you cannot elect
 * the section 179 deduction for ... Property used predominantly outside the
 * United States ... Property used by certain tax-exempt organizations ...
 * Property used by governmental units or foreign persons". Each of these must
 * use ADS, so an asset with required ADS and no election is left out of line 2.
 * An election on it is the taxpayer's statement that it is section 179 property
 * (tax-exempt bond financing also requires ADS and does not exclude it).
 */
const excludedFromSection179 = (asset: DepreciableAsset) =>
  asset.ads === "required" && (asset.section179Elected ?? 0) === 0;

/*
 * Line 2: the business-use cost of the activity's personal property placed in
 * service in 2025, listed property used more than 50% included (::line-2::b01),
 * plus, married filing separately, the spouse's.
 */
export function section179PropertyCost(depreciation: ScopedDepreciation): number {
  const part5 = partVFigures(depreciation);
  const qualifyingListed = new Set(part5.rows26.map((row) => row.asset));
  const personal = (depreciation.assets ?? []).filter(
    (asset) =>
      placedIn2025(asset) &&
      RECOVERY_YEARS[asset.recoveryClass] <= PERSONAL_PROPERTY_MAX_YEARS &&
      !excludedFromSection179(asset) &&
      (!asset.listedProperty || qualifyingListed.has(asset)),
  );
  return roundDollars(sum(...personal.map(businessBasis)));
}

/* Part I applies when an asset of this activity has a section 179 election, or a carryover exists. */
export function section179Applies(depreciation: ScopedDepreciation | undefined): boolean {
  const assets = (depreciation?.assets ?? []).filter(placedIn2025);
  return (
    assets.some((asset) => (asset.section179Elected ?? 0) > 0) ||
    (depreciation?.section179Carryover ?? 0) > 0
  );
}

/* Line 5: line 1 less line 4, and married filing separately, this spouse's share. */
function dollarLimitation(depreciation: ScopedDepreciation, line1: number, line4: number) {
  const limitation = atLeast(0, line1 - line4);
  if (depreciation.spouseSection179Cost === undefined) return limitation;
  const share = depreciation.section179LimitSharePercent ?? DEFAULT_SHARE_PERCENT;
  return roundDollars((limitation * share) / PERCENT);
}

/*
 * Lines 1–13. otherActivitiesCost is the line 2 cost of the return's other
 * activities (the bindings know them; the schedules that read line 22 do not,
 * and then the mid-quarter test across activities is their gap).
 */
export function section179Figures(
  depreciation: ScopedDepreciation,
  otherActivitiesCost = 0,
): Section179Figures {
  const line2 = roundDollars(
    section179PropertyCost(depreciation) +
      otherActivitiesCost +
      (depreciation.spouseSection179Cost ?? 0),
  );
  // Worksheet 1 (irs-4562-inst-2025::sec::line-3::b01–b02): the smaller of the cost and $2,500,000.
  const line1 = Math.min(line2, SECTION_179_MAXIMUM);
  const line3 = SECTION_179_THRESHOLD;
  const line4 = atLeast(0, line2 - line3);
  const line5 = dollarLimitation(depreciation, line1, line4);
  const line6 = (depreciation.assets ?? []).filter(electing);
  const line7 = partVFigures(depreciation).line29;
  const line10 = roundDollars(depreciation.section179Carryover);
  const applies = section179Applies(depreciation);
  const income = depreciation.section179BusinessIncome;
  const waits = applies && income === undefined;
  const base = { applies, line1, line2, line3, line4, line5, line6, line7, line10 };
  const gap = depreciation.section179InOtherActivities ? SECTION_179_SUMMARY_GAP : undefined;
  if (line5 === 0) {
    // ::line-5::b01: "skip lines 6 through 11, enter zero on line 12, and enter the carryover ... on line 13".
    return {
      ...base,
      gap,
      waits: false,
      line6: [],
      line7: undefined,
      line8: undefined,
      line9: undefined,
      line11: undefined,
      line12: 0,
      line13: line10 ?? 0,
    };
  }
  const line8 = roundDollars(sum(...line6.map((asset) => asset.section179Elected), line7));
  const line9 = Math.min(line5, line8);
  // ::line-11::b01: "the smaller of line 5 or the total taxable income" (the form: "not less than zero").
  const line11 =
    income === undefined ? undefined : Math.min(line5, atLeast(0, roundDollars(income)));
  const line12 = line11 === undefined ? undefined : Math.min(line9 + (line10 ?? 0), line11);
  const line13 = line12 === undefined ? undefined : line9 + (line10 ?? 0) - line12;
  return { ...base, gap, waits, line8, line9, line11, line12, line13 };
}
