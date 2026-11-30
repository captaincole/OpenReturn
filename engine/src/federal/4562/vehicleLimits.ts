/*
 * The 2025 limits on the depreciation and section 179 deduction of a passenger
 * automobile (Form 4562 Part V, "Limits for passenger automobiles",
 * irs-4562-inst-2025::sec::lines-26-and-27::b09). Each limit is the one for
 * 2025, by the year the automobile was placed in service. The limit is then
 * multiplied by the business/investment use percentage (column (c)).
 */

/*
 * Table 2 (irs-4562-inst-2025::sec::and-the-2::b01): automobiles, trucks and
 * vans acquired after September 27, 2017 and placed in service 2018–2025, by
 * the number of tax years in service. Table 1 (::then-the::b01) gives the same
 * 2018 and 2019 amounts for an automobile acquired before September 28, 2017.
 */
const TABLE_2_LIMIT_IN_2025: Record<number, number> = {
  2018: 5760,
  2019: 5760,
  2020: 5760,
  2021: 5860,
  2022: 6460,
  2023: 11700,
  2024: 19800,
  2025: 12200,
};
/* Table 2 footnote: "If you take the special depreciation allowance ... placed in service in 2025, the limit is $20,200." */
export const FIRST_YEAR_LIMIT_WITH_SPECIAL_ALLOWANCE = 20200;

/* Table 3 (::then-the-2::b01): automobiles other than trucks and vans, placed in service 2004–2017: "4 or more". */
const TABLE_3_RANGES: ReadonlyArray<[number, number, number]> = [
  [2004, 2005, 1675],
  [2006, 2011, 1775],
  [2012, 2017, 1875],
];
/* Table 4 (::then-the-3::b01): trucks and vans placed in service 2004–2017; each is in its 4th or later year in 2025. */
const TABLE_4_RANGES: ReadonlyArray<[number, number, number]> = [
  [2004, 2008, 1875],
  [2009, 2009, 1775],
  [2010, 2012, 1875],
  [2013, 2015, 1975],
  [2016, 2017, 2075],
];

/* ::then-the-3::b01: "You cannot elect to expense more than $31,300 of the cost of any SUVs" over 6,000 pounds. */
export const HEAVY_SUV_SECTION_179_LIMIT = 31300;

const inRanges = (ranges: ReadonlyArray<[number, number, number]>, year: number) =>
  ranges.find(([from, through]) => year >= from && year <= through)?.[2];

/*
 * The 2025 limit, before the business-use share, for a passenger automobile
 * placed in service in the given year; undefined before 2004 (no table).
 */
export function vehicleLimitIn2025(
  placedYear: number,
  truckOrVan: boolean,
  specialAllowanceTaken: boolean,
): number | undefined {
  if (placedYear === 2025 && specialAllowanceTaken) return FIRST_YEAR_LIMIT_WITH_SPECIAL_ALLOWANCE;
  const table2 = TABLE_2_LIMIT_IN_2025[placedYear];
  if (table2 !== undefined) return table2;
  return inRanges(truckOrVan ? TABLE_4_RANGES : TABLE_3_RANGES, placedYear);
}
