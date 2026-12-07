/*
 * Part I (taxes for which a credit is allowed) and Part III (taxes for which
 * a credit is disallowed). Each row is one stated tax; the engine figures
 * columns (k), (l) and (m) of Section 1, column (i) of Section 2 and of Part
 * III, and the totals (lines.ts, figures.ts).
 */

import { cellOf, checked, fromFigures, tableRow, yearMonthDay, type Bindings } from "./copy.js";
import type { ScheduleEFigures } from "./figures.js";
import {
  DISALLOWED_COLUMNS,
  type DeemedPaidFigures,
  type DirectTaxFigures,
  type DisallowedFigures,
} from "./lines.js";

/* Sections 1 and 2 print four rows each, Part III two (form face). */
export const PART_I_ROWS = 4;
export const PART_III_ROWS = 2;

interface Table<T> {
  prefix: string;
  printed: number;
  what: string;
  rowsOf: (figures: ScheduleEFigures) => readonly T[];
}

/* One column of a table, for each printed row. */
function column<T>(table: Table<T>, suffix: string, pick: (row: T) => unknown): Bindings {
  const out: Bindings = {};
  for (let index = 0; index < table.printed; index++) {
    out[`${table.prefix}.${index + 1}_col_${suffix}`] = fromFigures((figures) =>
      tableRow(table.rowsOf(figures), index, table.printed, table.what, pick),
    );
  }
  return out;
}

const SECTION_1: Table<DirectTaxFigures> = {
  prefix: "0.part1_section1",
  printed: PART_I_ROWS,
  what: "taxes in Section 1",
  rowsOf: (figures) => figures.directTaxes,
};

const SECTION_2: Table<DeemedPaidFigures> = {
  prefix: "0.part1_section2",
  printed: PART_I_ROWS,
  what: "distributions in Section 2",
  rowsOf: (figures) => figures.deemedPaidTaxes,
};

const PART_III: Table<DisallowedFigures> = {
  prefix: "1.part3",
  printed: PART_III_ROWS,
  what: "payors in Part III",
  rowsOf: (figures) => figures.disallowedTaxes,
};

/* Section 1 (irs-5471-inst-2025::sec::section-1-taxes-paid-or-accrued-directly-by::b01–b04). */
const section1: Bindings = {
  ...column(SECTION_1, "a", (tax) => tax.row.payorName),
  ...column(SECTION_1, "b", (tax) => tax.row.payorId),
  ...column(SECTION_1, "c", (tax) => checked(tax.row.unsuspended)),
  ...column(SECTION_1, "d", (tax) => tax.row.country),
  ...column(SECTION_1, "e", (tax) => yearMonthDay(tax.row.foreignTaxYearEnd)),
  ...column(SECTION_1, "f", (tax) => yearMonthDay(tax.usTaxYearEnd)),
  ...column(SECTION_1, "g", (tax) => cellOf(tax.incomeSubjectToTax)),
  ...column(SECTION_1, "h", (tax) => checked(tax.row.usSourceIncome)),
  ...column(SECTION_1, "i", (tax) => tax.row.localCurrency),
  ...column(SECTION_1, "j", (tax) => cellOf(tax.taxInLocalCurrency)),
  ...column(SECTION_1, "k", (tax) => tax.rate),
  ...column(SECTION_1, "l", (tax) => cellOf(tax.taxInDollars)),
  ...column(SECTION_1, "m", (tax) => cellOf(tax.taxInFunctionalCurrency)),
  // Line 5: "Report the total of the amounts listed in column (l)" (::line-5::b01); line 6 column (m) (::line-6-3::b01).
  "0.part1_section1.5_col_l": fromFigures(
    (figures, copy) => copy.unaccountedFdeTaxGap ?? cellOf(figures.section1Line5),
  ),
  "0.part1_section1.6_col_m": fromFigures((figures) => cellOf(figures.section1Line6)),
};

/* Section 2 (::column-a::b01, ::ptep-group-classification::b01–b03). */
const section2: Bindings = {
  ...column(SECTION_2, "a", (item) => item.row.corporationName),
  ...column(SECTION_2, "b", (item) => item.row.corporationId),
  ...column(SECTION_2, "c", (item) => item.row.country),
  ...column(SECTION_2, "d", (item) => item.row.ptepGroup),
  ...column(SECTION_2, "e", (item) => String(item.row.ptepYear)),
  ...column(SECTION_2, "f", (item) => item.ptepDistributed),
  ...column(SECTION_2, "g", (item) => item.ptepInGroup),
  ...column(SECTION_2, "h", (item) => item.groupTaxes),
  ...column(SECTION_2, "i", (item) => cellOf(item.taxesDeemedPaid)),
  "0.part1_section2.5_col_i": fromFigures((figures) => cellOf(figures.section2Line5)),
};

/* Part III columns (c) to (h), in form order. */
const DISALLOWED_SUFFIXES = ["c", "d", "e", "f", "g", "h"] as const;

/* Part III (::part-iii-taxes-for-which-foreign-tax-credit-is::b01–b03, ::line-3-2::b01, ::line-4-2::b01). */
function part3(): Bindings {
  const out: Bindings = {
    ...column(PART_III, "a", (payor) => payor.row.payorName),
    ...column(PART_III, "b", (payor) => payor.row.payorId),
    ...column(PART_III, "i", (payor) => cellOf(payor.total)),
    "1.part3.3_col_i": fromFigures((figures) => cellOf(figures.part3Line3)),
    "1.part3.4_col_i": fromFigures((figures) => cellOf(figures.part3Line4)),
  };
  DISALLOWED_COLUMNS.forEach((name, index) => {
    const suffix = DISALLOWED_SUFFIXES[index] as string;
    Object.assign(
      out,
      column(PART_III, suffix, (payor) => cellOf(payor.amounts[name])),
    );
  });
  return out;
}

export const partBindings: Bindings = { ...section1, ...section2, ...part3() };
