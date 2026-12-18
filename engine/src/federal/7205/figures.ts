/*
 * Form 7205 from the building facts (facts/kinds/energyEfficientBuilding.ts):
 * the rows the return claims, each row's figures (lines.ts), and where each
 * deduction goes. "Add the amounts in line 2, column (k). Enter the total on
 * line 3. Also, include the total on the applicable line of your tax return"
 * (irs-7205-inst-2025::sec::line-3::b01): Schedule C line 27a
 * (irs-1040sc-inst-2025::sec::line-27a::b01) or Schedule E line 19
 * (irs-1040se-inst-2025::sec::line-19::b01). "The building owner must reduce
 * the basis of the EECBP by the amount of the section 179D deduction
 * allocated" (irs-7205-inst-2025::sec::who-is-claiming-the-deduction::b02),
 * and Form 4562 column (c) takes the basis after it
 * (irs-4562-inst-2025::sec::section-b::b09). This file reads only facts, so the
 * facts layer (facts/kinds/activitiesOnReturn.ts) can call it.
 */

import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import type { DepreciableAsset } from "../../facts/kinds/depreciation.js";
import {
  readEnergyEfficientBuildingFacts,
  type BuildingClaimant,
  type EnergyEfficientBuildingFact,
} from "../../facts/kinds/energyEfficientBuilding.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { sum } from "../../money.js";
import { form7220Inputs, type Form7220Inputs } from "../7220/creditCheck.js";
import { buildingForm7220Check } from "./form7220.js";
import { rowFigures, type RowFigures } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

/* Part I, II, III and IV each have four rows, A to D. */
export const FORM_ROWS = 4;
const FULL_OWNERSHIP = 100;
const TAX_YEAR_START = "2025-01-01";
const TAX_YEAR_END = "2025-12-31";
/* "For qualifying property placed in service prior to January 1, 2023, use the December 2022 revision" (irs-7205-inst-2025::sec::what-s-new::b01). */
const REVISION_START = "2023-01-01";

export interface BuildingRow extends EnergyEfficientBuildingFact {
  figures: RowFigures;
  /* Why the increased amount cannot be figured: its Form 7220 does not file, or names another form (form7220.ts). */
  pwaGap?: string;
}

/* A claimed row that waits (form7220.ts): the building fact, and the fact it waits for (its Form 7220, or itself for the installation date). */
export interface WaitingBuilding {
  key: string;
  waitsFor: string;
}

/*
 * The building facts: the rows claimed (25% or more), the rows that wait for
 * a Form 7220 or the installation date (left out, like a malformed fact), and the keys Cade must record
 * again. `pwa` holds the Forms 7220 and the decision; the facts layer passes
 * none, so it reads the facts only.
 */
export function energyEfficientBuildingRows(
  facts: ReadonlyArray<FactRow>,
  pwa: Form7220Inputs = form7220Inputs(facts, new Map()),
): { rows: BuildingRow[]; waiting: WaitingBuilding[]; malformedKeys: string[] } {
  const { buildings, malformedKeys } = readEnergyEfficientBuildingFacts(facts);
  const rows: BuildingRow[] = [];
  const waiting: WaitingBuilding[] = [];
  for (const building of buildings) {
    const { value } = building;
    const figures = rowFigures({
      savingsPercent: value.savingsPercent,
      increased: value.increasedAmountCriteriaMet,
      squareFootage: value.squareFootage,
      priorDeductions: value.priorDeductions,
      cost: value.cost,
      ownershipPercent: value.ownershipPercent ?? FULL_OWNERSHIP,
      designerAllocation: value.allocation?.amount,
    });
    if (figures === undefined) continue;
    // A gap of the row comes first (rowEligibilityGap); then its Form 7220.
    const check = rowEligibilityGap(building) ? {} : buildingForm7220Check(building, pwa);
    if (check.wait !== undefined) waiting.push({ key: building.key, waitsFor: check.wait });
    else rows.push({ ...building, figures, ...(check.gap ? { pwaGap: check.gap } : {}) });
  }
  return { rows, waiting, malformedKeys };
}

/* The day one year after a YYYY-MM-DD date (February 29 goes to February 28). */
function oneYearAfter(date: string): string {
  const [year, month, day] = date.split("-");
  const next = `${Number(year) + 1}-${month}-${day}`;
  return month === "02" && day === "29" ? `${Number(year) + 1}-02-28` : next;
}

const inTaxYear = (date: string) => date >= TAX_YEAR_START && date <= TAX_YEAR_END;

/*
 * DECISION (2026-11-28, by the author): retrofit property (EEBRP) is claimed
 * in the year of its final certification, though it was placed in service in
 * an earlier year. Text A, the purpose of the form: "Calculate and claim the
 * deduction under section 179D for qualifying energy efficient commercial
 * building property placed in service during the tax year"
 * (irs-7205-inst-2025::sec::general-instructions::b01). Text B: the energy use
 * intensity must be "certified by a qualified professional as of any date more
 * than 1 year after the date the retrofit property is placed in service.
 * Because of this requirement, the section 179D deduction for EEBRP is not
 * available in tax years ending on or before December 31, 2023"
 * (irs-7205-inst-2025::sec::general-information::b02). The engine follows text
 * B, because text A would allow no EEBRP deduction at all, and section
 * 179D(f)(1) allows it "for the taxable year which includes the date of the
 * qualifying final certification" (usc-26-2025::sec::s179d::f-1; docs/rule-decisions.md).
 *
 * Why a row cannot be claimed on the 2025 form; undefined when it can. EECBP:
 * the deduction is for "property placed in service during the tax year"
 * (irs-7205-inst-2025::sec::general-instructions::b01). EEBRP: the energy use
 * intensity is certified "as of any date more than 1 year after the date the
 * retrofit property is placed in service" (general-information::b02), and the
 * deduction is for "the taxable year which includes the date of the qualifying
 * final certification" (usc-26-2025::sec::s179d::f-1); Part III holds that
 * certification's date (part-iii-certification-information-for::b01).
 */
export function rowEligibilityGap(row: EnergyEfficientBuildingFact): string | undefined {
  const { placedInService, retrofitPlan, certifier, deductionOn } = row.value;
  if (placedInService < REVISION_START)
    return `${row.key} was placed in service before 2023, which the December 2022 revision of Form 7205 covers (irs-7205-inst-2025::sec::what-s-new::b01); the engine fills the December 2023 revision.`;
  if (!retrofitPlan) {
    return inTaxYear(placedInService)
      ? undefined
      : `${row.key} is energy efficient commercial building property placed in service outside 2025: the deduction is for property "placed in service during the tax year" (irs-7205-inst-2025::sec::general-instructions::b01).`;
  }
  if (!inTaxYear(certifier.date) || certifier.date <= oneYearAfter(placedInService))
    return `${row.key} is retrofit property whose final certification is not dated in 2025 more than 1 year after it was placed in service (irs-7205-inst-2025::sec::general-information::b02): the deduction belongs to the year of that certification.`;
  return deductionOn.asset === undefined
    ? undefined
    : `${row.key} is retrofit property placed in service before 2025 and names a 2025 asset: its basis goes down after this year's depreciation (usc-26-2025::sec::s179d::f-1), so no 2025 asset holds it.`;
}

/* Why column 2(k) of the row cannot be figured: a row the 2025 form does not take, or its Form 7220. */
export const rowGap = (row: BuildingRow): string | undefined =>
  rowEligibilityGap(row) ?? row.pwaGap;

const MIXED_GAP =
  'The building facts claim both as the building owner and as a designer: "Check only one status" (irs-7205-inst-2025::sec::who-is-claiming-the-deduction::b01), and the engine prints one Form 7205.';

/*
 * "If claiming the deduction for more than four properties, complete and
 * attach as many Forms 7205 as needed to list the properties"
 * (irs-7205-inst-2025::sec::specific-instructions::b01): one form for each
 * four rows, at least one.
 */
export function form7205CopyCount(rows: number): number {
  let copies = 1;
  while (copies * FORM_ROWS < rows) copies += 1;
  return copies;
}

/* The one status the rows claim as; undefined with none or both. */
export function claimantOf(rows: ReadonlyArray<BuildingRow>): BuildingClaimant | undefined {
  const kinds = new Set(rows.map((row) => row.value.claimant));
  return kinds.size === 1 ? [...kinds][0] : undefined;
}

/* Why the form's line 3 cannot be figured; undefined when it can. */
export function formGap(rows: ReadonlyArray<BuildingRow>): string | undefined {
  if (new Set(rows.map((row) => row.value.claimant)).size > 1) return MIXED_GAP;
  return rows.map(rowGap).find((gap) => gap !== undefined);
}

const activityKeyOf = (row: BuildingRow) =>
  row.value.deductionOn.kind === "business"
    ? row.value.deductionOn.businessKey
    : row.value.deductionOn.rentalKey;

type Activity = {
  key: string;
  value: { depreciation?: { assets?: DepreciableAsset[] }; expenses?: object };
};

function activityOf(facts: ReadonlyArray<FactRow>, joint: boolean, row: BuildingRow) {
  const on = row.value.deductionOn;
  const activities: Activity[] =
    on.kind === "business"
      ? statedBusinessesOnReturn(facts, joint).businesses
      : statedRentalsOnReturn(facts, joint).properties;
  return activities.find((each) => each.key === activityKeyOf(row));
}

/*
 * Why one row's deduction or basis reduction cannot be placed; undefined when
 * it can. An owner of EECBP names the 2025 asset whose cost goes down.
 */
function placementGap(
  row: BuildingRow,
  rows: ReadonlyArray<BuildingRow>,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): string | undefined {
  const key = activityKeyOf(row);
  const activity = activityOf(facts, joint, row);
  if (activity === undefined)
    return `${row.key} names ${key}, which is not a ${row.value.deductionOn.kind} on this return: the deduction goes on that activity's schedule (irs-7205-inst-2025::sec::line-3::b01).`;
  const stated = (activity.value.expenses as { energyEfficientBuildings?: number } | undefined)
    ?.energyEfficientBuildings;
  if (stated !== undefined)
    return `${key} states a line 27a amount and Form 7205 figures it from ${row.key}: the line holds the Form 7205 total (irs-1040sc-inst-2025::sec::line-27a::b01).`;
  const asset = row.value.deductionOn.asset;
  if (row.value.claimant === "designer" || row.value.retrofitPlan) return undefined;
  const assets = activity.value.depreciation?.assets ?? [];
  const held = asset === undefined ? undefined : assets.find((each) => each.description === asset);
  if (held === undefined)
    return `${row.key} names no 2025 asset of ${key} that holds the cost of the property: "the basis of such property shall be reduced by the amount of the deduction so allowed" (irs-7205-inst-2025::sec::who-is-claiming-the-deduction::b01), and Form 4562 depreciates the basis after it (irs-4562-inst-2025::sec::section-b::b09).`;
  const onAsset = sum(
    ...rows
      .filter((each) => activityKeyOf(each) === key && each.value.deductionOn.asset === asset)
      .map((each) => each.figures.deduction),
  );
  return onAsset > held.cost
    ? `The deductions on the asset "${asset}" of ${key} ($${onAsset}) are more than its stated cost: the deduction lowers the basis of the property (irs-7205-inst-2025::sec::who-is-claiming-the-deduction::b02).`
    : undefined;
}

/*
 * A row whose activity is not on the return: line 3 has no line to go to, so
 * it is a gap on the form itself (no schedule carries it).
 */
export function unplacedGap(
  rows: ReadonlyArray<BuildingRow>,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): string | undefined {
  const row = rows.find((each) => activityOf(facts, joint, each) === undefined);
  return row && placementGap(row, rows, facts, joint);
}

/* One activity's share of line 3: the deduction, the asset costs it lowers, or why it cannot be placed. */
export interface BuildingDeductionOfActivity {
  deduction: number;
  assets: Array<{ asset: string; amount: number }>;
  gap?: string;
}

/*
 * Each activity the rows name, by its fact key (activitiesOnReturn.ts). A gap
 * on the form or on any of the activity's rows stops all of it: nothing is
 * deducted or lowered, and the activity's lines that read it are unsupported.
 * A row that waits for its Form 7220 places nothing, as a malformed fact does,
 * while Form 7205 lists the fact it waits for (resolveInfo.ts).
 */
export function buildingDeductionsByActivity(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  pwa?: Form7220Inputs,
): ReadonlyMap<string, BuildingDeductionOfActivity> {
  const { rows } = energyEfficientBuildingRows(facts, pwa);
  const shared = formGap(rows);
  const out = new Map<string, BuildingDeductionOfActivity>();
  for (const row of rows) {
    const key = activityKeyOf(row);
    const entry = out.get(key) ?? { deduction: 0, assets: [] };
    const gap = entry.gap ?? shared ?? placementGap(row, rows, facts, joint);
    const asset = row.value.deductionOn.asset;
    const lowers = row.value.claimant === "owner" && !row.value.retrofitPlan && asset;
    out.set(key, {
      deduction: sum(entry.deduction, row.figures.deduction),
      assets: lowers ? [...entry.assets, { asset, amount: row.figures.deduction }] : entry.assets,
      gap,
    });
  }
  return out;
}

/* The deductions of the rows on Schedule C businesses or on Schedule E rentals: what California does not allow. */
export function buildingDeductionKinds(facts: ReadonlyArray<FactRow>): {
  business: boolean;
  rental: boolean;
} {
  const { rows } = energyEfficientBuildingRows(facts);
  return {
    business: rows.some((row) => row.value.deductionOn.kind === "business"),
    rental: rows.some((row) => row.value.deductionOn.kind === "rental"),
  };
}
