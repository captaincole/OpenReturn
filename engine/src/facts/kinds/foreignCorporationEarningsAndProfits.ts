/*
 * Separate Schedule H (Form 5471), the foreign corporation's current earnings
 * and profits, as the filer states them from the corporation's books and the
 * adviser's E&P work (irs-5471-inst-2025::sec::schedule-h::b01). One fact per
 * corporation, attached to its foreign_corporation.<slug> fact:
 * foreign_corporation.<slug>.schedule_h (foreignCorporation.ts). The
 * corporation's identity, functional currency, tax year and Schedule C stay
 * on the main fact; this fact never restates them.
 *
 * Amounts are in the corporation's functional currency ("Enter the amounts on
 * lines 1 through 5c in the CFC's functional currency"), or in U.S. dollars for
 * a corporation that uses DASTM (::schedule-h::b03). The engine figures lines
 * 3, 4, 5a, 5c, 5c(i), 5d and 5e.
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

/* The part key of separate Schedule H: foreign_corporation.<slug>.schedule_h. */
export const FOREIGN_CORPORATION_SCHEDULE_H_PART = "schedule_h";

/*
 * Lines 2a to 2i: the net adjustment of each line, as one signed amount. Above
 * 0 is a net addition, below 0 a net subtraction ("Net adjustments made to
 * line 1", the form's column heads). Absent: no adjustment on that line.
 */
export interface ForeignCorporationEarningsAdjustments {
  capitalGains?: number; // 2a
  depreciation?: number; // 2b
  depletion?: number; // 2c
  investmentAllowance?: number; // 2d
  statutoryReserves?: number; // 2e
  inventory?: number; // 2f
  /* 2g: book income tax expense against the taxes deducted or added to E&P (::line-2g::b01). */
  incomeTaxes?: number;
  currencyGains?: number; // 2h
  /*
   * 2i: the net of the other adjustments listed on the attached statement
   * (::line-2i::b01), excluding any Form 5471 Schedule G line 9b section 367(d)
   * E&P reduction (which Schedule H subtracts into line 2i automatically).
   */
  other?: number;
}

/* Lines 5c(iii)(A) to (D): one sanctioned country of section 901(j) (::line-5c-2::b01). */
export interface ForeignCorporationSection901jAmount {
  /* The two-letter code from IRS.gov/CountryCodes. */
  countryCode: string;
  amount: number;
}

export interface ForeignCorporationEarningsAndProfitsValue {
  /*
   * Line 1 when the books are not kept in U.S. GAAP: the net income or (loss)
   * per the foreign books. Absent: the books follow U.S. GAAP, and line 1 is
   * Schedule C line 22 in functional currency (::lines-2a-through-2i::b01).
   * Not read for a corporation that uses DASTM (line 1 is Schedule C line 22
   * in U.S. dollars, ::schedule-h::b03).
   */
  netIncomePerForeignBooks?: number;
  adjustments: ForeignCorporationEarningsAdjustments;
  /* The dollar approximate separate transactions method of Regulations section 1.985-3. Absent: no. */
  usesDastm?: boolean;
  /* Line 5b: the DASTM gain or (loss) of Regulations section 1.985-3(d); read only with usesDastm. */
  dastmGainOrLoss?: number;
  /* Line 5c(ii): the part of line 5c in the passive category; 0 for none. */
  passiveCategory: number;
  /* Lines 5c(iii)(A) to (D). Absent: none. Line 5c(i), the general category, is the rest of line 5c. */
  section901jCategory?: ForeignCorporationSection901jAmount[];
}

export interface ForeignCorporationEarningsAndProfitsFact {
  key: string;
  slug: string;
  value: ForeignCorporationEarningsAndProfitsValue;
}

export function makeForeignCorporationScheduleHFactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, FOREIGN_CORPORATION_SCHEDULE_H_PART);
}

/* Every corporation's separate Schedule H answers, one per slug that has them. */
export function getForeignCorporationEarningsAndProfitsFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationEarningsAndProfitsFact[] {
  return getForeignCorporationPartFacts(facts, FOREIGN_CORPORATION_SCHEDULE_H_PART).map((fact) => ({
    key: fact.key,
    slug: fact.slug,
    value: fact.value as ForeignCorporationEarningsAndProfitsValue,
  }));
}
