/*
 * Form 8854 (2025) arithmetic: pure functions on stated amounts, in whole
 * dollars. Each rule names its block in irs-8854-inst-2025 (the instructions)
 * or irs-8854-face-2025 (the form).
 */

import type {
  BalanceSheetAssetLine,
  ExpatriationBalanceSheetValue,
  ExpatriationGeneralValue,
  ExpatriationTestsValue,
} from "../../facts/index.js";
import { atLeast, prorateDollars, roundDollars, sum } from "../../money.js";

/* "more than $206,000" (irs-8854-inst-2025::sec::what-s-new::b01, ::who-must-file::b05). */
export const AVERAGE_TAX_THRESHOLD_2025 = 206000;
/* "Your net worth was $2 million or more on the date of your expatriation" (who-must-file::b05). */
export const NET_WORTH_THRESHOLD = 2000000;
/* "the net gain ... is reduced (but not below zero) by $890,000" (taxation-under-section-877a::b02; line-2-3::b03). */
export const EXCLUSION_AMOUNT_2025 = 890000;
/* Section A line 1: the 5 tax years ending before the expatriation date. */
export const TESTED_YEARS = 5;

/* Section A line 1: each year's liability in whole dollars, the 1st year before first. */
export function taxLiabilityLines(tests: ExpatriationTestsValue): number[] {
  return tests.taxLiabilities.map((amount) => roundDollars(amount));
}

/*
 * The first test: "Your average annual net income tax liability for the 5 tax
 * years ending before the date of expatriation is more than $206,000"
 * (who-must-file::b05). The average of the 5 line 1 amounts, unrounded.
 */
export function averageTaxIsOverThreshold(liabilities: readonly number[]): boolean {
  return sum(...liabilities) / TESTED_YEARS > AVERAGE_TAX_THRESHOLD_2025;
}

export const isCitizenByBirth = (general: ExpatriationGeneralValue): boolean =>
  general.status === "citizen" && general.becameCitizenBy === "birth";

/*
 * Who is a covered expatriate (who-must-file::b05 to b07; the face of Section C,
 * "Don't complete Section C if", irs-8854-face-2025::sec::face-part-ii): the tax
 * test, the net worth test or no certification on line 7. A dual citizen with
 * Yes on lines 4 and 5, or a minor with Yes on line 6, is not covered "solely
 * because one or both of the first two bullets ... apply", and is still covered
 * without the certification. When line 4 is Yes and line 5 is omitted while a
 * threshold is met, covered status waits (undefined) rather than denying the exception.
 */
export function isCoveredExpatriate(
  tests: ExpatriationTestsValue,
  liabilities: readonly number[],
  netWorth: number,
): boolean | undefined {
  if (!tests.certifiesCompliance) return true;
  if (tests.minorWithTenYearsOrLess) return false;
  if (tests.dualCitizenAtBirth && tests.residentNotMoreThan10Of15Years === true) return false;
  const meetsThreshold = averageTaxIsOverThreshold(liabilities) || netWorth >= NET_WORTH_THRESHOLD;
  if (tests.dualCitizenAtBirth && tests.residentNotMoreThan10Of15Years === undefined) {
    return meetsThreshold ? undefined : false;
  }
  return meetsThreshold;
}

/* Section B lines 1 to 19 in form order, as the balance sheet fact names them. */
export const ASSET_LINES: readonly BalanceSheetAssetLine[] = [
  "cash",
  "usMarketableStock",
  "foreignMarketableStock",
  "usNonmarketableStock",
  "foreignNonmarketableStock",
  "pensions",
  "deferredCompensation",
  "partnershipInterests",
  "assetsHeldInTrust",
  "trustBeneficialInterests",
  "usIntangibles",
  "foreignIntangibles",
  "loansToUsPersons",
  "loansToForeignPersons",
  "usRealProperty",
  "foreignRealProperty",
  "usBusinessProperty",
  "foreignBusinessProperty",
  "otherAssets",
];

export interface BalanceSheetLines {
  /* Each asset line's columns (a) and (b) in whole dollars; absent when the line is empty. */
  assets: Partial<Record<BalanceSheetAssetLine, { fmv: number; basis?: number }>>;
  line5a?: { fmv: number; basis?: number };
  line20Fmv: number;
  line20Basis: number;
  line21?: number;
  line22?: number;
  line23?: number;
  line24: number;
  line25: number;
}

const wholeRow = (row: { fmv: number; basis?: number }) => ({
  fmv: roundDollars(row.fmv),
  basis: roundDollars(row.basis),
});

/*
 * Section B. Line 20: "Combine lines 1 through 5 and 6 through 19, not
 * including any amounts on line 5a" (line-20::b01), each column. Line 10 has
 * no column (b) on the form, so its basis is left out. Line 24 adds lines 21 to
 * 23; line 25 is line 20 column (a) less line 24 (the face).
 */
export function balanceSheetLines(sheet: ExpatriationBalanceSheetValue): BalanceSheetLines {
  const assets: BalanceSheetLines["assets"] = {};
  for (const line of ASSET_LINES) {
    const row = sheet.assets[line];
    if (row === undefined) continue;
    const whole = wholeRow(row);
    assets[line] = line === "trustBeneficialInterests" ? { fmv: whole.fmv } : whole;
  }
  const rows = Object.values(assets);
  const line20Fmv = sum(...rows.map((row) => row.fmv));
  const line20Basis = sum(...rows.map((row) => row.basis));
  const line21 = roundDollars(sheet.installmentObligations);
  const line22 = roundDollars(sheet.mortgages);
  const line23 = roundDollars(sheet.otherLiabilities);
  const line24 = sum(line21, line22, line23);
  return {
    assets,
    line5a: sheet.controlledForeignStock && wholeRow(sheet.controlledForeignStock),
    line20Fmv,
    line20Basis,
    line21,
    line22,
    line23,
    line24,
    line25: line20Fmv - line24,
  };
}

/* One Section C line 2 row before the exclusion: columns (b) to (d), whole dollars. */
export interface DeemedSaleInput {
  fmv: number;
  basis: number;
  fmvWhenFirstResident?: number;
  electsSection877AH2?: boolean;
}

export interface DeemedSaleRow {
  columnB: number;
  columnC: number;
  columnD: number;
  /* Column (e): a gain property only. */
  columnE?: number;
}

/*
 * Column (c): "Generally, the cost or other basis in this column cannot be less
 * than the FMV of the property on the date you first became a U.S. resident",
 * unless the person makes the section 877A(h)(2) election (line-2-3::b02).
 * Under IRC § 877A(h)(2) and § 7701(b)(1)(A), that residency-date floor does
 * not apply to a U.S. citizen by birth.
 */
export function columnCBasis(row: DeemedSaleInput, citizenByBirth = false): number {
  const basis = roundDollars(row.basis);
  if (
    citizenByBirth ||
    row.electsSection877AH2 === true ||
    row.fmvWhenFirstResident === undefined
  ) {
    return basis;
  }
  return Math.max(basis, roundDollars(row.fmvWhenFirstResident));
}

/*
 * Columns (b) to (e) of every row. Column (d) is (b) − (c). Column (e): the
 * exclusion, $890,000 or the total gain of the gain properties when that is
 * less, is allocated to each gain property by its share of that total gain,
 * and column (e) is the gain less its share (line-2-3::b03, b04; the Xavier
 * example, basis-fmv-built-in-gain-loss::b01). A share never exceeds the
 * property's gain. The shares are whole dollars that add to the exclusion
 * (money.ts prorateDollars). A loss property has no column (e): its loss is
 * reported from column (d) (asset-a-1-800-000-801-000-999-000::b01).
 *
 * DECISION (2026-11-28, by the author, 8854-1): the exclusion goes against the
 * total gain of the gain properties, and the losses stay whole. Text A:
 * "the net gain that you must otherwise include in your income is reduced (but
 * not below zero) by $890,000" (taxation-under-section-877a::b01, b02). Text B:
 * "If the total gain of all the gain properties exceeds the exclusion amount
 * ... allocate the entire exclusion amount to the gain properties" and Xavier
 * reports Asset C's loss in full (line-2-3::b03, asset-a-...::b01). The engine
 * follows Text B, the column's own method and its worked example.
 */
export function deemedSaleRows(
  inputs: readonly DeemedSaleInput[],
  exclusion: number = EXCLUSION_AMOUNT_2025,
  citizenByBirth = false,
): DeemedSaleRow[] {
  const rows = inputs.map((input) => {
    const columnB = roundDollars(input.fmv);
    const columnC = columnCBasis(input, citizenByBirth);
    return { columnB, columnC, columnD: columnB - columnC };
  });
  const gains = rows.map((row) => atLeast(0, row.columnD));
  const totalGain = sum(...gains);
  const shares = prorateDollars(Math.min(exclusion, totalGain), gains);
  return rows.map((row, index) =>
    row.columnD > 0
      ? { ...row, columnE: atLeast(0, row.columnD - Math.min(shares[index], row.columnD)) }
      : row,
  );
}

/* Section C line 3: the totals of columns (d) and (e). */
export function deemedSaleTotals(rows: readonly DeemedSaleRow[]) {
  return {
    columnD: sum(...rows.map((row) => row.columnD)),
    columnE: sum(...rows.map((row) => row.columnE)),
  };
}

/*
 * Column (g): "The tax attributable to a particular property is determined by
 * multiplying the amount on Section D, line 4, by the ratio of the gain for that
 * property entered in Section C, line 2, column (e), over the total amount of
 * gain of all gain properties on Section C, line 2"
 * (asset-a-1-800-000-801-000-999-000::b01, b02). Whole-dollar shares that add
 * to line 4; 0 for a row with no column (e) gain.
 */
export function deferredTaxShares(line4: number, columnE: readonly (number | undefined)[]) {
  return prorateDollars(
    atLeast(0, line4),
    columnE.map((gain) => atLeast(0, gain)),
  );
}

/* Section D line 4: "Subtract line 3 from line 2. This is the amount of tax eligible for deferral" (the face). */
export const taxEligibleForDeferral = (line2: number, line3: number) => line2 - line3;
