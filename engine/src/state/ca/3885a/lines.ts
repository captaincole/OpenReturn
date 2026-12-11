/*
 * FTB 3885A for one activity: California depreciation and amortization from the
 * activity's answers, against the federal Form 4562 amounts. California takes no
 * special depreciation allowance (ca-3885a-inst-2025::sec::b-federal-state-differences::b03,
 * "Additional depreciation (IRC Section 168(k))") and otherwise uses the same
 * MACRS rate (federal/4562/assets.ts) on the California basis. Each line is
 * rounded; a total adds the rounded lines.
 */

import type { ActivityDepreciation, DepreciableAsset } from "../../../facts/index.js";
import {
  businessBasis,
  firstYearDepreciation,
  placedIn2025,
} from "../../../federal/4562/assets.js";
import {
  activityDepreciation,
  form4562Figures,
  line44,
  midQuarterApplies,
} from "../../../federal/4562/lines.js";
import { roundDollars, sum, sumOrBlank } from "../../../money.js";
import { californiaAmortization, type CaliforniaAmortizationRow } from "./amortization.js";

export type { CaliforniaAmortizationRow } from "./amortization.js";

/*
 * ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01: line 12 adds
 * the 2025 election (line 9) and the carryover from 2024 (line 10), limited by
 * line 11, the business income limitation. Line 10 and line 11 are not modeled.
 */
export const CA_SECTION_179_GAP =
  "The California section 179 expense (Tangible Property Expense Worksheet line 10, the California carryover from 2024, and line 11, the business income limitation) is not modeled.";

/*
 * Line 2 has an amount: a California section 179 election in 2025, or a
 * carryover from 2024 (worksheet line 10). The federal carryover
 * (section179Carryover) shows one: no fact states California's apart from it.
 * Line 6 adds line 2 ("Add the amounts on line 2, line 4, and line 5",
 * ca-3885a-face-2025::sec::face-part-iii::b01), so lines 6 to 8b need it too.
 */
export const californiaSection179Applies = (depreciation: ActivityDepreciation | undefined) =>
  (depreciation?.section179Carryover ?? 0) > 0 ||
  (depreciation?.assets ?? []).some((asset) => (asset.californiaSection179Elected ?? 0) > 0);

/* The form has four rows on line 3 and on line 9; more need an attached statement. */
export const TABLE_ROWS = 4;

export interface CaliforniaAssetRow {
  asset: DepreciableAsset;
  /* Column (c): the California basis, less a California section 179 expense. */
  basis: number;
  /* Column (f); undefined while the federal ADS period waits. */
  depreciation: number | undefined;
}

/* Federal listed property (Form 4562 Part V) has its own limits; California's are not modeled. */
export const CA_LISTED_PROPERTY_GAP =
  "Listed property (federal Form 4562 Part V) is not modeled for California: FTB 3885A takes no federal Part V amount.";

export interface Form3885AFigures {
  gap?: string;
  line3: CaliforniaAssetRow[];
  line4: number | undefined;
  line5: number | undefined;
  line6: number | undefined;
  line7: number | undefined;
  /* Line 8a (California more) or 8b (California less); undefined when they are equal or a line waits. */
  line8a: number | undefined;
  line8b: number | undefined;
  line9: CaliforniaAmortizationRow[];
  line10: number | undefined;
  line11: number | undefined;
  line12: number | undefined;
  line13: number | undefined;
  line14a: number | undefined;
  line14b: number | undefined;
  /* A research cost waits for its California period (amortization.ts): lines 10, 12 and 14 wait. */
  amortizationWaits: boolean;
}

/*
 * The California basis before the California section 179 expense: the stated
 * one, else cost times business use. The federal return lowers the basis by
 * the credits of Forms 8882, 8900 and 8908 and the Form 7205 deduction
 * (basisReduction); California does not. A reference to "Federal tax credits"
 * does not apply in California (ca-rtc-2025::sec::s17024.5::b-9), so the basis
 * reductions of section 1016(a)(28), (29) and (32) for the section 45F, 45G and
 * 45L credits do not either, and "Section 179D ... shall not apply"
 * (ca-rtc-2025::sec::s17257.2::text), so neither does section 1016(a)(31).
 */
const californiaCostBasis = (asset: DepreciableAsset) =>
  asset.californiaBasis ?? businessBasis({ ...asset, basisReduction: undefined });

/* ::line-3::b01: the California basis is cost less the California section 179 expense. */
const californiaDepreciableBasis = (asset: DepreciableAsset) =>
  californiaCostBasis(asset) - (asset.californiaSection179Elected ?? 0);

/*
 * The mid-quarter test of section 168(d)(3) on the California bases: California
 * applies section 168 (ca-rtc-2025::sec::s17201::a), and the test adds "the
 * depreciable bases" of the year's property (cfr-26-2025::sec::s1.168(d)-1::b-4),
 * after the section 179 expense and the business use. A California basis that
 * is not the federal one can pass the 40% line where the federal bases do not.
 * The same property counts as on Form 4562 (federal/4562/lines.ts conventionGap):
 * the year's personal property, less what left the business that year.
 * Undefined with no such property; the federal test (its gap) covers the case of
 * several activities.
 */
function californiaConvention(assets: DepreciableAsset[]): "MQ" | "HY" | undefined {
  const personal = assets.filter(
    (asset) => asset.convention !== "MM" && placedIn2025(asset) && asset.sameYearExit === undefined,
  );
  if (personal.length === 0) return undefined;
  const items = personal.map((asset) => ({
    basis: californiaDepreciableBasis(asset),
    placedInService: asset.placedInService,
  }));
  return midQuarterApplies(items) ? "MQ" : "HY";
}

/* ::line-3::b01: one row, with the convention of California's mid-quarter test. */
function californiaAssetRow(
  asset: DepreciableAsset,
  convention: "MQ" | "HY" | undefined,
): CaliforniaAssetRow {
  const basis = roundDollars(californiaDepreciableBasis(asset));
  const figured = asset.convention === "MM" || !convention ? asset : { ...asset, convention };
  // The same rounding rule as Form 4562 column (g), on the California basis.
  return { asset, basis, depreciation: firstYearDepreciation(figured, basis) };
}

function gapOf(depreciation: ActivityDepreciation): string | undefined {
  // Line 7 and line 13 read Form 4562; its gap is this form's too.
  const federal = form4562Figures(depreciation).gap;
  if (federal) return federal;
  const assets = depreciation.assets ?? [];
  // MANUAL EDIT: federal Part V listed property is a California gap (federal/4562/listed.ts).
  if (assets.some((asset) => asset.listedProperty)) return CA_LISTED_PROPERTY_GAP;
  return californiaSection179Applies(depreciation) ? CA_SECTION_179_GAP : undefined;
}

/* Line 8a or 8b (14a or 14b): the difference, by which side is larger. */
function difference(california: number | undefined, federal: number | undefined) {
  if (california === undefined || federal === undefined)
    return { more: undefined, less: undefined };
  return {
    more: california > federal ? california - federal : undefined,
    less: california < federal ? federal - california : undefined,
  };
}

/* Parts II–IV for one activity. Part II (line 2) is blank: a California section 179 expense is a gap. */
export function form3885AFigures(depreciation: ActivityDepreciation): Form3885AFigures {
  const amortization = californiaAmortization(depreciation);
  const gap = gapOf(depreciation) ?? amortization.gap;
  /*
   * Listed property is a gap above; line 3 lists the other 2025 assets.
   * An asset placed in service and gone in 2025 has no depreciation
   * (cfr-26-2025::sec::s1.168(d)-1::b-3-ii; California applies section 168,
   * ca-rtc-2025::sec::s17201::a): left off, as on federal line 19 (federal/4562/lines.ts).
   */
  const convention = californiaConvention(depreciation.assets ?? []);
  const line3 = (depreciation.assets ?? [])
    .filter((asset) => !asset.listedProperty && asset.sameYearExit === undefined)
    .map((asset) => californiaAssetRow(asset, convention));
  const line4 = sumOrBlank(...line3.map((row) => row.depreciation));
  const line5 = roundDollars(
    depreciation.californiaPriorYearDepreciation ?? depreciation.priorYearMacrs,
  );
  const line6 = gap ? undefined : sumOrBlank(line4, line5);
  // Line 7 waits with Form 4562; with nothing on Form 4562 line 22 the federal amount is 0.
  const federal = activityDepreciation(undefined, depreciation);
  const line7 =
    federal.kind !== "amount"
      ? undefined
      : (federal.amount ?? (line6 === undefined ? undefined : 0));
  const depreciationDifference = difference(line6, line7);
  // Part IV (amortization.ts): the California amount over the California period.
  const { line9, line10, line11, line12, waits: amortizationWaits } = amortization;
  // With no federal amortization, line 13 is 0 against California's.
  const line13 = line44(depreciation) ?? (line12 === undefined ? undefined : 0);
  const amortizationDifference = difference(line12, line13);
  return {
    gap,
    line3,
    line4,
    line5,
    line6,
    line7,
    line8a: depreciationDifference.more,
    line8b: depreciationDifference.less,
    line9,
    line10,
    line11,
    line12,
    line13,
    line14a: amortizationDifference.more,
    line14b: amortizationDifference.less,
    amortizationWaits,
  };
}

/*
 * The California adjustment for the activity's Schedule CA line (3 or 5): column
 * B takes lines 8a and 14a, column C lines 8b and 14b
 * (ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01, ::line-14a-and-line-14b::b01).
 * Undefined while a line waits or the activity has a gap.
 */
export function californiaAdjustment(depreciation: ActivityDepreciation | undefined) {
  if (!depreciation) return { subtraction: 0, addition: 0 };
  const figures = form3885AFigures(depreciation);
  if (figures.gap) return undefined;
  // A line that has a California amount but waits for the federal one waits too.
  const waits =
    figures.amortizationWaits ||
    (figures.line6 !== undefined && figures.line7 === undefined) ||
    (figures.line12 !== undefined && figures.line13 === undefined);
  if (waits) return undefined;
  return {
    subtraction: sum(figures.line8a, figures.line14a),
    addition: sum(figures.line8b, figures.line14b),
  };
}

/* ::specific-line-instructions::b01: a separate form for each activity with a difference. */
export function mustFile3885A(depreciation: ActivityDepreciation | undefined): boolean {
  if (!depreciation) return false;
  const figures = form3885AFigures(depreciation);
  return [figures.line8a, figures.line8b, figures.line14a, figures.line14b].some(
    (amount) => (amount ?? 0) > 0,
  );
}
