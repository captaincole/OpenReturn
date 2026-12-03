/*
 * Form 4562 for one activity (a business or a rental) from its depreciation
 * answers, for the forms that read it before Form 4562 is evaluated: Schedule C
 * line 13 and Part V, Schedule E line 18, FTB 3885A line 7 and line 13. Each line
 * is rounded, and a total adds the rounded lines.
 */

import type {
  ActivityDepreciation,
  DepreciableAsset,
  ScopedDepreciation,
} from "../../facts/index.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";
import { line42Costs } from "./amortization.js";
import { assetGap, federalAssetFigures, placedIn2025, type FederalAssetFigures } from "./assets.js";
import { methodsConflict, withClassElections } from "./classElections.js";
import { withAllowedSection179 } from "./eligibility.js";
import { section263aBasis, tableRows, type Line19Row } from "./partIII.js";
import { partVFigures, type PartVFigures } from "./partV.js";
import { section179Applies, section179Figures, type Section179Figures } from "./section179.js";

export { amortizationExact, amortizationThisYear, line44 } from "./amortization.js";
export { LINE_19_ROWS, type Line19Row } from "./partIII.js";

export interface Form4562Figures {
  /* Why the engine does not figure line 22 for this activity, or undefined. */
  gap?: string;
  /* Why lines 19 and 20 cannot be figured: an asset or the convention does not fit (its rows are gaps). */
  rowsGap?: string;
  /* The assets of Parts II and III: placed in service in 2025, listed property left out. */
  assets: FederalAssetFigures[];
  section179: Section179Figures;
  line12: number | undefined;
  line14: number | undefined;
  line15: number | undefined;
  line16: number | undefined;
  line17: number | undefined;
  /* Lines 19a–19j (GDS) and 20a–20e (ADS), in the form's order. */
  line19: Line19Row[];
  line21: number | undefined;
  /* Line 22: blank when nothing adds to it, and undefined while an answer is missing or the activity has a gap. */
  line22: number | undefined;
  line23a: number | undefined;
  line23b: number | undefined;
  partV: PartVFigures;
  /* An answer a dollar line needs is missing: line 22 is not known yet. */
  waits: boolean;
}

/*
 * Who Must File (irs-4562-inst-2025::sec::who-must-file::b01): depreciation of
 * property placed in service in 2025, a section 179 deduction or carryover,
 * listed property (of any year), or amortization that begins in 2025.
 */
export function mustFile4562(depreciation: ScopedDepreciation | undefined): boolean {
  if (!depreciation) return false;
  return (
    (depreciation.assets?.length ?? 0) > 0 ||
    // "A deduction for any vehicle reported on a form other than Schedule C" (a farm's, resolveInfo.ts).
    depreciation.vehiclesOnOtherForm !== undefined ||
    (depreciation.section179Carryover ?? 0) > 0 ||
    line42Costs(depreciation).length > 0 ||
    // irs-4562-inst-2025::sec::line-43::b01: research or experimental amortization of earlier years "must be reported on line 43".
    (depreciation.priorYearResearchAmortization ?? 0) > 0
  );
}

/* irs-4562-inst-2025::sec::recovery-period-for-most-property::b02: the mid-quarter test. */
const MID_QUARTER_SHARE = 0.4;
const LAST_QUARTER_START = "2025-10-01";

/* The mid-quarter test across activities is not built. */
export const MID_QUARTER_ACROSS_ACTIVITIES_GAP =
  "Two or more of the return's activities place personal property in service in 2025, and the engine does not run the mid-quarter test across them.";

/*
 * The mid-quarter test on the depreciable bases (before the special allowance)
 * of the year's personal property: those placed in service in October–December
 * are more than 40% of the total. Form 2106 runs it on its vehicles too.
 */
export function midQuarterApplies(
  items: ReadonlyArray<{ basis: number; placedInService: string }>,
): boolean {
  const total = sum(...items.map((item) => item.basis));
  const late = sum(
    ...items.filter((item) => item.placedInService >= LAST_QUARTER_START).map((item) => item.basis),
  );
  return total > 0 && late > MID_QUARTER_SHARE * total;
}

/*
 * The mid-quarter test: when the depreciable bases (before the special
 * allowance) of property placed in service in October–December are more than
 * 40% of the year's, the mid-quarter convention applies to all of it; else the
 * half-year convention. Real property is left out; listed property placed in
 * service in 2025 counts. The test covers the whole return: with one activity
 * that places personal property in service the engine checks it, with two or
 * more it is a gap. It returns the reason when a stated convention disagrees.
 */
function conventionGap(depreciation: ScopedDepreciation): string | undefined {
  // cfr-26-2025::sec::s1.168(d)-1::b-3-i: property placed in service and disposed of in the same year is left out.
  const personal = (depreciation.assets ?? []).filter(
    (asset) => asset.convention !== "MM" && placedIn2025(asset) && asset.sameYearExit === undefined,
  );
  if (personal.length === 0) return undefined;
  if (depreciation.personalPropertyInOtherActivities) return MID_QUARTER_ACROSS_ACTIVITIES_GAP;
  const items = personal.map((asset) => ({
    basis: federalAssetFigures(asset).depreciableBasis,
    placedInService: asset.placedInService,
  }));
  const expected = midQuarterApplies(items) ? "MQ" : "HY";
  return personal.some((asset) => asset.convention !== expected)
    ? `The stated convention does not follow the mid-quarter test: ${expected} applies to this year's property (irs-4562-inst-2025::sec::recovery-period-for-most-property::b02).`
    : undefined;
}

/* Why lines 19 and 20 cannot be figured: an asset whose answers do not fit, or the convention. */
function rowsGapOf(depreciation: ScopedDepreciation): string | undefined {
  const assets = depreciation.assets ?? [];
  return assets.map(assetGap).find((reason) => reason !== undefined) ?? conventionGap(depreciation);
}

/* Why the activity's line 22 is a case the engine does not handle. */
function activityGap(depreciation: ScopedDepreciation, partV: PartVFigures): string | undefined {
  if (depreciation.section179dGap) return depreciation.section179dGap;
  if (depreciation.acquisitionGap) return depreciation.acquisitionGap;
  if (depreciation.methodChangeGap) return depreciation.methodChangeGap;
  if (depreciation.creditBasis?.gap) return depreciation.creditBasis.gap;
  if (depreciation.statedDepreciationGap) return depreciation.statedDepreciationGap;
  const assets = depreciation.assets ?? [];
  const assetReason = assets.map(assetGap).find((reason) => reason !== undefined);
  if (assetReason) return assetReason;
  if (partV.gap) return partV.gap;
  const conventionReason = conventionGap(depreciation);
  if (conventionReason) return conventionReason;
  return section179Line12(depreciation).gap;
}

/*
 * Line 12 of this activity: its part of the return's Part I when the activity
 * scope has one (summary.ts), else its own Part I. Undefined while an answer
 * waits or Part I does not apply.
 */
function section179Line12(depreciation: ScopedDepreciation): {
  line12: number | undefined;
  gap?: string;
  waits: boolean;
} {
  if (!section179Applies(depreciation)) return { line12: undefined, waits: false };
  const scoped = depreciation.section179Summary;
  if (scoped !== undefined)
    return { ...scoped, waits: scoped.gap === undefined && scoped.line12 === undefined };
  const own = section179Figures(depreciation);
  return { line12: own.line12, gap: own.gap ?? own.line7Gap, waits: own.waits };
}

/* Line 14: the special allowance of the Part III assets; blank with none, undefined while one waits. */
function specialAllowanceLine(assets: FederalAssetFigures[]): number | undefined {
  if (assets.some((figures) => figures.specialAllowance === undefined)) return undefined;
  return assets.some((figures) => (figures.specialAllowance ?? 0) > 0)
    ? roundDollars(sum(...assets.map((figures) => figures.specialAllowance)))
    : undefined;
}

/* Parts I–IV for one activity. */
export function form4562Figures(stated: ScopedDepreciation): Form4562Figures {
  // An election on property that is not section 179 property is not allowed (eligibility.ts); a class election covers the class (classElections.ts).
  const depreciation = withClassElections(withAllowedSection179(stated));
  // Part III: an asset that left the business in the year it was placed in service has no depreciation (assets.ts).
  const assets = (depreciation.assets ?? [])
    .filter((asset) => !asset.listedProperty && asset.sameYearExit === undefined)
    .map(federalAssetFigures);
  const partV = partVFigures(depreciation);
  const gap = activityGap(depreciation, partV);
  const section179 = section179Figures(depreciation);
  const { line12, waits: line12Waits } = section179Line12(depreciation);
  const assetsWait = assets.some((figures) => figures.depreciation === undefined);
  // A vehicle deducted on another form has no column (h) (partV.ts): only depreciated rows make line 28.
  const depreciatedRows = [...partV.rows26, ...partV.rows27].filter((row) => !row.columnsAToCOnly);
  const listedWait = depreciatedRows.length > 0 && partV.line28 === undefined;
  // A credit property that waits for its link or its credit (creditBasis.ts); a class with two methods.
  const answersWait =
    (depreciation.creditBasis?.waiting.length ?? 0) > 0 || methodsConflict(depreciation);
  const waits = assetsWait || listedWait || line12Waits || answersWait;
  const line14 = specialAllowanceLine(assets);
  const line15 = roundDollars(depreciation.section168f1Depreciation);
  const line16 = roundDollars(depreciation.otherDepreciation);
  const line17 = roundDollars(depreciation.priorYearMacrs);
  const line19 = tableRows(assets);
  const line21 = partV.line28;
  const line22 =
    gap !== undefined || waits
      ? undefined
      : sumOrBlank(
          line12,
          line14,
          line15,
          line16,
          line17,
          ...line19.map((row) => row.deduction),
          line21,
        );
  return {
    gap,
    rowsGap: rowsGapOf(depreciation),
    assets,
    section179,
    line12,
    line14,
    line15,
    line16,
    line17,
    line19,
    line21,
    line22,
    line23a: section263aBasis(assets, "section263aInterest"),
    line23b: section263aBasis(assets, "section263aOther"),
    partV,
    waits,
  };
}

export const BOTH_DEPRECIATION_ANSWERS =
  "The activity states both a depreciation amount and Form 4562 answers; the engine cannot tell whether one includes the other.";

/* An activity's depreciation line: an amount (blank when nothing applies), waiting for an answer, or a gap with its reason. */
export type ActivityDepreciationResult =
  | { kind: "amount"; amount: number | undefined }
  | { kind: "waits" }
  | { kind: "gap"; reason: string };

/*
 * An activity's depreciation line (Schedule C line 13, Schedule E line 18,
 * FTB 3885A line 7): the stated amount when the activity has no depreciation
 * answers; else Form 4562 line 22, or the older assets' amounts (lines 15–17)
 * when no Form 4562 is required. Both given is a gap; the line waits while
 * Form 4562 waits for an answer.
 */
export function activityDepreciation(
  stated: number | undefined,
  depreciation: ScopedDepreciation | undefined,
): ActivityDepreciationResult {
  if (!depreciation) return { kind: "amount", amount: roundDollars(stated) };
  // A Form 7205 deduction or basis reduction the engine cannot place (federal/7205/figures.ts).
  if (depreciation.section179dGap) return { kind: "gap", reason: depreciation.section179dGap };
  // A Form 8594 purchase the engine cannot carry (federal/8594/figures.ts) is the line's gap first.
  const acquisitionGap = (depreciation as ScopedDepreciation).acquisitionGap;
  if (acquisitionGap) return { kind: "gap", reason: acquisitionGap };
  // A Form 3115 adjustment the engine cannot place on the activity's schedule (federal/3115/placement.ts).
  const methodChangeGap = (depreciation as ScopedDepreciation).methodChangeGap;
  if (methodChangeGap) return { kind: "gap", reason: methodChangeGap };
  if (stated !== undefined) return { kind: "gap", reason: BOTH_DEPRECIATION_ANSWERS };
  if (!mustFile4562(depreciation))
    return {
      kind: "amount",
      amount: sumOrBlank(
        roundDollars(depreciation.section168f1Depreciation),
        roundDollars(depreciation.otherDepreciation),
        roundDollars(depreciation.priorYearMacrs),
      ),
    };
  const figures = form4562Figures(depreciation);
  if (figures.gap !== undefined) return { kind: "gap", reason: figures.gap };
  if (figures.waits) return { kind: "waits" };
  return { kind: "amount", amount: figures.line22 };
}

/*
 * Whether the activity's Form 4562 waits for an answer: an asset's (the
 * acquisition date for line 14, an ADS period, a listed property answer), the
 * Part V questions, or Part I's business income. Married filing separately,
 * Part I also needs the spouse's section 179 cost (line 2).
 */
export function awaitsAnswers(
  depreciation: ScopedDepreciation | undefined,
  marriedFilingSeparately = false,
): boolean {
  if (!depreciation || !mustFile4562(depreciation)) return false;
  // A credit property the form waits for is asked on its own fact (resolveInfo.ts, creditBasis.ts).
  const figures = form4562Figures({ ...depreciation, creditBasis: undefined });
  if (figures.waits || figures.partV.missingAnswers.length > 0) return true;
  return (
    marriedFilingSeparately &&
    section179Applies(depreciation) &&
    depreciation.spouseSection179Cost === undefined
  );
}

/* Assets still waiting for the acquisition-date answer (the line 14 rate). */
export function assetsAwaitingAnswers(depreciation: ActivityDepreciation | undefined) {
  return (depreciation?.assets ?? []).filter(
    (asset: DepreciableAsset) =>
      !asset.listedProperty && federalAssetFigures(asset).specialAllowance === undefined,
  );
}
