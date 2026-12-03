/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import type { DepreciableAsset } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { line43 } from "./amortization.js";
import { assetGap, businessBasis } from "./assets.js";
import type { Form4562FilingInfo } from "./filingInfo.js";
import { form4562Figures, line44 } from "./lines.js";
import { partVBindings } from "./partVRows.js";
import { activityOf, line19Bindings, line20Bindings, line42Bindings } from "./rows.js";
import {
  section179Applies,
  section179Figures,
  SECTION_179_ROWS,
  type Section179Figures,
} from "./section179.js";
import { section179Claimants, section179Shares, type Section179Part } from "./summary.js";
import type { Form4562 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form4562]: BindingFn<Form4562, Form4562FilingInfo, K> }>;

const MORE_THAN_TWO_ELECTIONS =
  "More than two assets have a section 179 election; line 6 has two rows, and the engine writes no attached statement.";

/* irs-4562-inst-2025::sec::line-12::b01: 'enter "Summary" at the top of Part I'. */
const SUMMARY = "Summary";

const assetsOf = (info: Form4562FilingInfo) => activityOf(info)?.depreciation.assets ?? [];

/* Every activity of the return, for Part I. */
const partsOf = (info: Form4562FilingInfo): Section179Part[] =>
  (info.form4562Activities ?? []).map((activity) => ({
    key: activity.factKey,
    depreciation: activity.depreciation,
  }));

/* Two or more activities have a section 179 deduction or carryover: a "Summary" Form 4562 files after their forms. */
export const hasSummaryCopy = (info: Form4562FilingInfo | undefined): boolean =>
  info !== undefined && section179Claimants(partsOf(info)).length >= 2;

const isSummaryCopy = (info: Form4562FilingInfo) =>
  hasSummaryCopy(info) && info.form4562CopyIndex === (info.form4562Activities?.length ?? 0);

/*
 * The Part I this copy prints, over the return's activities: the Summary's on
 * the Summary copy; the whole Part I on the copy of the one activity with a
 * deduction; none on another copy (an activity beside a Summary has only line
 * 12, "No other entry is required in Part I").
 */
function partIOf(info: Form4562FilingInfo): Section179Figures | undefined {
  const parts = partsOf(info);
  const all = () => section179Figures(parts.map((part) => part.depreciation));
  if (isSummaryCopy(info)) return all();
  const activity = activityOf(info);
  if (hasSummaryCopy(info) || !section179Applies(activity?.depreciation)) return undefined;
  return all();
}

/* Married filing separately waits for the spouse's section 179 cost (the resolver asks for it). */
const spouseWaits = (info: Form4562FilingInfo) =>
  info.filingStatus === "married_filing_separately" &&
  partsOf(info).every((part) => part.depreciation.spouseSection179Cost === undefined);

/*
 * A Part I line: blank when this copy has no Part I or an answer waits. A line
 * that adds line 7 (lines 7, 8, 9, 12, 13) is a gap when Part V cannot figure line 29.
 */
const partILine =
  (read: (figures: Section179Figures) => unknown, readsLine7 = false) =>
  (_: unknown, info: Form4562FilingInfo) => {
    const figures = partIOf(info);
    if (!figures?.applies) return undefined;
    if (figures.gap) return unsupported(figures.gap);
    if (readsLine7 && figures.line7Gap) return unsupported(figures.line7Gap);
    return (figures.eligibilityWaits || spouseWaits(info) ? undefined : read(figures)) as never;
  };

/* Line 12 of an activity beside a Summary: the amount allocated to it (summary.ts). */
function line12(_: unknown, info: Form4562FilingInfo) {
  const activity = activityOf(info);
  if (!hasSummaryCopy(info) || isSummaryCopy(info) || activity === undefined)
    return partILine((figures) => figures.line12, true)(_, info);
  const share = section179Shares(partsOf(info)).get(activity.factKey);
  if (share?.gap) return unsupported(share.gap);
  return spouseWaits(info) ? undefined : share?.line12;
}

/* A line 6 row: the index-th asset with an election. */
function line6Bindings(): Bindings {
  const out: Record<string, unknown> = {};
  for (let index = 0; index < SECTION_179_ROWS; index++) {
    const prefix = `0.line.6_row${index + 1}`;
    const cell = (read: (asset: DepreciableAsset) => unknown) =>
      partILine((figures) => {
        if (figures.line6.length > SECTION_179_ROWS) return unsupported(MORE_THAN_TWO_ELECTIONS);
        const row = figures.line6[index];
        return row === undefined ? undefined : read(row);
      });
    out[`${prefix}_description`] = cell((asset) => asset.description);
    out[`${prefix}_cost`] = cell((asset) => roundDollars(businessBasis(asset)));
    out[`${prefix}_elected_cost`] = cell((asset) => roundDollars(asset.section179Elected));
  }
  return out as Bindings;
}

/* Why an asset of this activity is not figured (a class that does not fit). */
const assetsGap = (info: Form4562FilingInfo) =>
  assetsOf(info)
    .map(assetGap)
    .find((reason) => reason !== undefined);

const figuresOf = (info: Form4562FilingInfo) => {
  const activity = activityOf(info);
  return activity ? form4562Figures(activity.depreciation) : undefined;
};

/* Part I (irs-4562-inst-2025::sec::line-1::b01 through ::line-12::b01; section179.ts). */
function partIBindings(): Bindings {
  return {
    "0.line.1_maximum_amount": partILine((figures) => figures.line1),
    "0.line.2_total_cost_section_179_property": partILine((figures) => figures.line2),
    "0.line.3_threshold_cost": partILine((figures) => figures.line3),
    "0.line.4_reduction_in_limitation": partILine((figures) => figures.line4),
    "0.line.5_dollar_limitation": partILine((figures) => figures.line5),
    ...line6Bindings(),
    // Line 7: "Enter the amount from line 29" (irs-4562-inst-2025::sec::line-7::b01).
    "0.line.7_listed_property": partILine((figures) => figures.line7, true),
    "0.line.8_total_elected_cost": partILine((figures) => figures.line8, true),
    "0.line.9_tentative_deduction": partILine((figures) => figures.line9, true),
    "0.line.10_carryover_from_2024": partILine((figures) => figures.line10),
    "0.line.11_business_income_limitation": partILine((figures) => figures.line11),
    "0.line.12_section_179_expense_deduction": line12,
    "0.line.13_carryover_to_2026": partILine((figures) => figures.line13, true),
  } as Bindings;
}

/* Parts II–IV: lines 14–23b. */
function partIIToIVBindings(): Bindings {
  return {
    // Line 14 (irs-4562-inst-2025::sec::line-14::b10): the depreciable basis times the rate.
    "0.line.14_special_depreciation_allowance": (_, info) => {
      const gap = assetsGap(info);
      return gap ? unsupported(gap) : figuresOf(info)?.line14;
    },
    // Line 15 (::line-15::b01): property depreciated by a method not based on a term of years, as stated.
    "0.line.15_section_168f1_election": (_, info) => figuresOf(info)?.line15,
    // Line 16 (::line-16::b01): ACRS and the other depreciation it lists, as stated.
    "0.line.16_other_depreciation": (_, info) => figuresOf(info)?.line16,
    "0.line.17_macrs_prior_years": (_, info) => figuresOf(info)?.line17,
    // Line 18 (::line-18::b01): "To make the election, check the box on line 18."
    "0.line.18_general_asset_account_election": (_, info) => {
      const figures = figuresOf(info);
      const elected = activityOf(info)?.depreciation.generalAssetAccountElection;
      return elected && (figures?.assets.length ?? 0) > 0 ? true : undefined;
    },
    ...line19Bindings(),
    ...line20Bindings(),
    // Line 21: "Enter amount from line 28."
    "1.line.21_listed_property": (_, info) => {
      const figures = figuresOf(info);
      if (!figures) return undefined;
      return figures.partV.gap ? unsupported(figures.partV.gap) : figures.line21;
    },
    // Line 22: lines 12, 14–17, 19 and 20 column (g), and 21.
    "1.line.22_total": (_, info) => {
      const figures = figuresOf(info);
      if (!figures) return undefined;
      return figures.gap ? unsupported(figures.gap) : figures.line22;
    },
    // Lines 23a and 23b (::lines-23a-and-23b::b01): section 263A costs in the basis of the Part III assets.
    "1.line.23a_section_263a_interest_basis": (_, info) => figuresOf(info)?.line23a,
    "1.line.23b_section_263a_other_basis": (_, info) => figuresOf(info)?.line23b,
  } as Bindings;
}

export function register(): void {
  defineForm<Form4562, Form4562FilingInfo>("form-4562", {
    bindings: {
      "0.header.name": (_, info) => namesOnReturn(info),
      "0.header.business_or_activity": (_, info) =>
        isSummaryCopy(info) ? SUMMARY : activityOf(info)?.name,
      "0.header.identifying_number": (_, info) =>
        info.taxpayerSSN ? SSN.format(info.taxpayerSSN) : undefined,
      ...partIBindings(),
      ...partIIToIVBindings(),
      ...partVBindings(),
      ...line42Bindings(),
      "2.line.43_prior_year_amortization": (_, info) => line43(activityOf(info)?.depreciation),
      "2.line.44_total": (_, info) => line44(activityOf(info)?.depreciation),
    },
    unsupported: {},
  });
}
