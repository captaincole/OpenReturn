/*
 * Form 926 pure rules: who must report a transfer, the gain recognized on
 * each Section B property, the rows of Sections B and C with their totals,
 * and the questions that follow from the rows. Inputs are complete answers
 * (federal/926/answers.ts checks them); amounts are U.S. dollars.
 */

import type {
  TransferredIntangible,
  TransferredProperty,
  TransferredPropertyKind,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

/*
 * Cash: "A U.S. person that transfers cash to a foreign corporation must
 * report the transfer on Form 926 if (a) immediately after the transfer, the
 * person holds, directly or indirectly, at least 10% of the total voting power
 * or the total value of the foreign corporation; or (b) the amount of cash
 * transferred by the person to the foreign corporation during the 12-month
 * period ending on the date of the transfer is more than $100,000"
 * (irs-926-inst-2025::sec::special-rules::b01).
 */
export const CASH_OWNERSHIP_PERCENT = 10;
export const CASH_TWELVE_MONTH_LIMIT = 100_000;

/*
 * Stock: no Form 926 when "The U.S. transferor owned less than 5% of both the
 * total voting power and the total value of the transferee foreign
 * corporation immediately after the transfer and: The U.S. transferor
 * qualified for nonrecognition treatment with respect to the transfer"
 * (exceptions-to-filing::b01, b02).
 */
export const STOCK_EXCEPTION_PERCENT = 5;

/*
 * Exception 3 (exceptions-to-filing::b03; 26 CFR 1.6038B-1(b)(2)(i)(A)(3), (B)(4)):
 * a transfer considered to be to a foreign corporation solely by reason of
 * Regulations section 1.83-6(d)(1) whose fair market value does not exceed $100,000.
 */
export const SECTION_83_FMV_LIMIT = 100_000;

/* Line 14a: "a useful life reasonably anticipated to exceed 20 years" (irs-926-face-2025::sec::face-part-iii::b03). */
export const TWENTY_YEARS = 20;

/* Section C, column (c): "If the useful life of intangible property is indefinite, enter 'indefinite'" (section-c::b02). */
export const INDEFINITE = "indefinite";

/* "enter 'See Supplemental' under column (b), Description of Property, on the last row of the property category" (part-iii-information::b01). */
export const SEE_SUPPLEMENTAL = "See Supplemental";

/* The Section B categories as printed, with the form's row numbers (irs-926-face-2025::sec::face-part-iii::b01). */
export type SectionBCategory = "stock" | "inventory" | "other" | "built_in_loss";

export const SECTION_B_ROWS: Record<SectionBCategory, readonly number[]> = {
  stock: [1, 2],
  inventory: [3],
  other: [4, 5, 6, 7, 8, 9],
  built_in_loss: [10, 11, 12],
};

export const SECTION_B_CATEGORY_NAMES: Record<SectionBCategory, string> = {
  stock: "Stock and securities",
  inventory: "Inventory",
  other: "Other property",
  built_in_loss: "Property with built-in loss",
};

/* Section C has nine rows of property described in section 367(d)(4). */
export const SECTION_C_ROW_COUNT = 9;

const CATEGORY_OF_KIND: Record<TransferredPropertyKind, SectionBCategory> = {
  stock_or_securities: "stock",
  inventory: "inventory",
  other: "other",
};

/* A Section B property with every answer the form needs. */
export type Property = Required<
  Pick<TransferredProperty, "kind" | "transferDate" | "description">
> &
  Pick<TransferredProperty, "gainRecognized" | "issuerDescription"> & {
    fairMarketValue: number;
    basis: number;
  };

/* A Section C intangible with every answer the form needs. */
export type Intangible = TransferredIntangible;

/* "Property with built-in loss ... each item transferred with a built-in loss that is realized but not recognized" (section-b::b01). */
export const hasBuiltInLoss = (property: Pick<Property, "basis" | "fairMarketValue">): boolean =>
  roundDollars(property.basis) > roundDollars(property.fairMarketValue);

/*
 * DECISION (2026-11-29, by the author, 926-1): property whose basis is above
 * its fair market value goes on the built-in loss rows, stock included. The
 * stock line: "In column (b), for each stock or security, provide the class
 * or type and the name of the issuing corporation" (irs-926-inst-2025::sec::section-b::b01).
 * The built-in loss line: "Complete columns (a) through (d) including the
 * description of each item transferred with a built-in loss" (section-b::b01).
 * The form names the other rows "Other property (not listed under another
 * category)" (irs-926-face-2025::sec::face-part-iii::b01), so each property is
 * in one category, and a loss is never a gain recognized in column (e).
 */
export const categoryOf = (property: Property): SectionBCategory =>
  hasBuiltInLoss(property) ? "built_in_loss" : CATEGORY_OF_KIND[property.kind];

/*
 * Column (e). Section B holds property "subject to full gain recognition
 * under the general rule of section 367(a)(1)" (section-b::b01): the gain is
 * the fair market value less the basis, each as printed in columns (c) and
 * (d). Stock and securities take the stated gain: a gain recognition
 * agreement or the rules of Regulations section 1.367(a)-3 can defer it
 * (special-rules::b02). A built-in loss row has no column (e).
 */
export function gainOf(property: Property): number | undefined {
  if (hasBuiltInLoss(property)) return undefined;
  if (property.kind === "stock_or_securities") return roundDollars(property.gainRecognized ?? 0);
  return atLeast(0, roundDollars(property.fairMarketValue) - roundDollars(property.basis));
}

/* A printed row of Section B: one property, or the aggregate of the properties that go to the Supplemental section. */
export interface SectionBRow {
  transferDate?: string;
  description: string;
  fairMarketValue: number;
  basis: number;
  gain?: number;
}

const rowOf = (property: Property): SectionBRow => ({
  transferDate: property.transferDate,
  description: property.description,
  fairMarketValue: roundDollars(property.fairMarketValue),
  basis: roundDollars(property.basis),
  gain: gainOf(property),
});

/* The properties of one category over its rows, and the ones that go to the Supplemental section. */
export interface CategoryLayout<Row> {
  rows: Row[];
  additional: Row[];
}

/*
 * "For each property category with such additional row(s), in the Section
 * enter 'See Supplemental' under column (b), Description of Property, on the
 * last row of the property category and enter in the remaining columns on
 * that last row the aggregated amounts from the corresponding columns on the
 * additional rows" (part-iii-information::b01). The last row's own property
 * moves to the Supplemental section with the others.
 */
export function layoutOf<Row>(
  items: Row[],
  rowCount: number,
  aggregate: (additional: Row[]) => Row,
): CategoryLayout<Row> {
  if (items.length <= rowCount) return { rows: items, additional: [] };
  const additional = items.slice(rowCount - 1);
  return { rows: [...items.slice(0, rowCount - 1), aggregate(additional)], additional };
}

const totalOf = <Row>(rows: Row[], pick: (row: Row) => number | undefined) =>
  sum(...rows.map(pick));

function aggregateB(additional: SectionBRow[]): SectionBRow {
  const gains = additional.map((row) => row.gain);
  return {
    description: SEE_SUPPLEMENTAL,
    fairMarketValue: totalOf(additional, (row) => row.fairMarketValue),
    basis: totalOf(additional, (row) => row.basis),
    gain: gains.every((gain) => gain === undefined) ? undefined : sum(...gains),
  };
}

export type SectionB = Record<SectionBCategory, CategoryLayout<SectionBRow>>;

/* Each Section B category laid out over its rows, the properties in the order recorded. */
export function sectionBOf(properties: Property[]): SectionB {
  const categories = Object.keys(SECTION_B_ROWS) as SectionBCategory[];
  const layouts = categories.map((category) => {
    const items = properties.filter((each) => categoryOf(each) === category).map(rowOf);
    return [category, layoutOf(items, SECTION_B_ROWS[category].length, aggregateB)] as const;
  });
  return Object.fromEntries(layouts) as SectionB;
}

/* Section B totals: the sum of each printed column; column (e) has no built-in loss rows. */
export function sectionBTotals(section: SectionB) {
  const rows = Object.values(section).flatMap((layout) => layout.rows);
  return {
    fairMarketValue: totalOf(rows, (row) => row.fairMarketValue),
    basis: totalOf(rows, (row) => row.basis),
    gain: totalOf(rows, (row) => row.gain),
  };
}

/* A printed row of Section C. */
export interface SectionCRow {
  transferDate?: string;
  description: string;
  usefulLife?: string;
  armsLengthPrice: number;
  basis: number;
  incomeInclusion: number;
}

/* Column (c): the years, or "indefinite". */
export const usefulLifeText = (intangible: Intangible): string =>
  intangible.indefiniteUsefulLife === true ? INDEFINITE : String(intangible.usefulLifeYears);

const intangibleRowOf = (intangible: Intangible): SectionCRow => ({
  transferDate: intangible.transferDate,
  description: intangible.description,
  usefulLife: usefulLifeText(intangible),
  armsLengthPrice: roundDollars(intangible.armsLengthPrice),
  basis: roundDollars(intangible.basis),
  // "If no amount is so included, enter '0'" (section-c::b05).
  incomeInclusion: roundDollars(intangible.incomeInclusion),
});

const aggregateC = (additional: SectionCRow[]): SectionCRow => ({
  description: SEE_SUPPLEMENTAL,
  armsLengthPrice: totalOf(additional, (row) => row.armsLengthPrice),
  basis: totalOf(additional, (row) => row.basis),
  incomeInclusion: totalOf(additional, (row) => row.incomeInclusion),
});

export function sectionCOf(intangibles: Intangible[]): CategoryLayout<SectionCRow> {
  return layoutOf(intangibles.map(intangibleRowOf), SECTION_C_ROW_COUNT, aggregateC);
}

export function sectionCTotals(section: CategoryLayout<SectionCRow>) {
  return {
    armsLengthPrice: totalOf(section.rows, (row) => row.armsLengthPrice),
    basis: totalOf(section.rows, (row) => row.basis),
    incomeInclusion: totalOf(section.rows, (row) => row.incomeInclusion),
  };
}

/* Line 14a: an intangible whose stated useful life is over 20 years. */
export const anyOverTwentyYears = (intangibles: Intangible[]): boolean =>
  intangibles.some(
    (each) => each.indefiniteUsefulLife !== true && (each.usefulLifeYears ?? 0) > TWENTY_YEARS,
  );

/* Line 14b: an intangible with an indefinite useful life. */
export const anyIndefinite = (intangibles: Intangible[]): boolean =>
  intangibles.some((each) => each.indefiniteUsefulLife === true);

/* Line 14c eligibility: useful life over 20 years or indefinite (line-14c::b01; 26 CFR 1.367(d)-1(c)(3)(ii)). */
export const eligibleForTwentyYearInclusion = (intangibles: Intangible[]): boolean =>
  anyOverTwentyYears(intangibles) || anyIndefinite(intangibles);

/* Line 1: a specified 10%-owned foreign corporation (a domestic corporation is a U.S. shareholder) that is not a CFC (line-1::b01). */
export const isSpecifiedNotControlled = (
  domesticCorporationIsUsShareholder: boolean,
  controlledForeignCorporation: boolean,
): boolean => domesticCorporationIsUsShareholder && !controlledForeignCorporation;
