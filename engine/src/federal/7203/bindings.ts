/*
 * Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:.
 *
 * MANUAL EDIT: every line comes from one computation, figureBasis in
 * passThrough/basis.ts, which the basis stage of the loss limits reads too.
 * One copy for each S corporation K-1 that files the form, and a first form
 * for the shares of a disposal of part of the stock (figureDisposalBasis,
 * resolveInfo.ts).
 * A line is blank while the holding lacks an answer, and the K-1's reason when
 * the computation does not handle the case. Part II is in partII.ts.
 * QUESTIONS.md lists the doubts, DECISIONS.md the decisions.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import {
  type BasisFigures,
  type IncreaseLine,
  type PartIIILine,
  type PartIIIRow,
} from "../passThrough/basis.js";
import { disposedOfPart, sharesDisposed } from "../passThrough/disposal.js";
import { aboveZero, copyOf, entityOf, fromFigures, type Fn, type Info } from "./figures.js";
import type { Form7203FilingInfo } from "./filingInfo.js";
import { partIIBindings } from "./partII.js";
import type { Form7203 } from "./types.js";

type Spec = FormSpec<Form7203, Info>;

/*
 * Lines 8 to 14 when line 7 is more than 0, and lines 11 to 14 when line 10 is:
 * "If the result is zero or less, enter -0-, skip lines ..." (Form 7203 lines 7 and 10).
 */
const afterLine7 = (read: (figures: BasisFigures) => unknown) =>
  fromFigures((figures) => (figures.stock.line7 > 0 ? read(figures) : undefined));
const afterLine10 = (read: (figures: BasisFigures) => unknown) =>
  fromFigures((figures) => (figures.stock.line10 > 0 ? read(figures) : undefined));

const ACQUIRED_AS = {
  "0.header.d1_original_shareholder": "original_shareholder",
  "0.header.d2_purchased": "purchased",
  "0.header.d3_inherited": "inherited",
  "0.header.d4_gift": "gift",
  "0.header.d5_other": "other",
} as const;

/* The shareholder: the K-1's owner on a joint return, else the taxpayer. */
function shareholder(info: Info): { name?: string; id?: string } {
  const spouse = entityOf(info)?.holding?.owner === "spouse";
  const first = spouse ? info.spouseFirstName : info.taxpayerFirstName;
  const last = spouse ? info.spouseLastName : info.taxpayerLastName;
  return {
    name: first && last ? `${first} ${last}` : undefined,
    id: spouse ? info.spouseSSN : info.taxpayerSSN,
  };
}

/*
 * Item C: "If there is a partial stock sale or partial redemption, you may
 * file more than one Form 7203 and provide a description of what period the
 * form covers" (irs-7203-inst-2025::sec::item-c::b01). The first form covers
 * the shares disposed of to the day of the disposal, the second every share
 * to the year end ("Use the first to figure your stock basis at the date of
 * sale and the second to figure your stock and debt basis at year end",
 * ::line-13::b01). One form covers all of the stock otherwise, so the item is
 * blank.
 */
const stockBlock: Fn = (_, info) => {
  const copy = copyOf(info);
  const disposal = copy?.entity.holding?.partialDisposal;
  if (!copy || disposal === undefined || !disposedOfPart(copy.entity)) return undefined;
  const shares = `${sharesDisposed(copy.entity)} shares disposed of on ${disposal.date}`;
  return copy.period === "to_disposal"
    ? `${shares}: from the start of the year to that day`
    : `All shares to the year end; ${shares} (line 13)`;
};

/*
 * Item D(5): 'check "Other" and enter the method by which you acquired your
 * stock' (::item-d::b01); item E: a Regulations section 1.1367-1(g) election
 * in effect (::item-e::b01), unchecked without one.
 */
const otherMethod: Fn = (_, info) => {
  const entity = entityOf(info);
  return entity?.holding?.stockAcquiredAs === "other"
    ? entity.stockBasis?.stockAcquiredDescription
    : undefined;
};
const election: Fn = (_, info) => {
  const entity = entityOf(info);
  return entity ? entity.stockBasis?.section1367Election === true : undefined;
};

function headerBindings(): Record<string, Fn> {
  const acquired = Object.fromEntries(
    Object.entries(ACQUIRED_AS).map(([field, answer]): [string, Fn] => [
      field,
      (_, info) => {
        const stated = entityOf(info)?.holding?.stockAcquiredAs;
        return stated === undefined ? undefined : stated === answer;
      },
    ]),
  );
  return {
    "0.header.shareholder_name": (_, info) => shareholder(info).name,
    "0.header.identifying_number": (_, info) => shareholder(info).id,
    "0.header.a_s_corporation_name": (_, info) => entityOf(info)?.name,
    "0.header.b_employer_identification_number": (_, info) => entityOf(info)?.ein,
    "0.header.c_stock_block": stockBlock,
    "0.header.d5_other_description": otherMethod,
    "0.header.e_section_1367_election": election,
    ...acquired,
  };
}

const INCREASE_FIELDS: Record<IncreaseLine, string> = {
  "3a": "0.line.3a_ordinary_business_income",
  "3b": "0.line.3b_net_rental_real_estate_income",
  "3c": "0.line.3c_other_net_rental_income",
  "3d": "0.line.3d_interest_income",
  "3e": "0.line.3e_ordinary_dividends",
  "3f": "0.line.3f_royalties",
  "3g": "0.line.3g_net_capital_gains",
  "3h": "0.line.3h_net_section_1231_gain",
  "3i": "0.line.3i_other_income",
  "3j": "0.line.3j_excess_depletion_adjustment",
  "3k": "0.line.3k_tax_exempt_income",
  "3l": "0.line.3l_recapture_business_credits",
  "3m": "0.line.3m_other_items_increase_basis",
};

/*
 * Line 13 (::line-13::b01): other decreases, under the election the
 * nondeductible expenses of lines 8a to 8c, and on the year-end form "the
 * reduction to basis for the sale or redemption of part of your stock" (the
 * first form's line 15).
 */
const line13 = afterLine10((figures) => aboveZero(figures.stock.line13));

/* Part I (irs-7203-inst-2025::sec::part-i::b01 to ::line-13::b01). */
function partIBindings(): Record<string, Fn> {
  const increases = Object.fromEntries(
    Object.entries(INCREASE_FIELDS).map(([line, field]): [string, Fn] => [
      field,
      fromFigures((figures) => aboveZero(figures.stock.increases[line as IncreaseLine])),
    ]),
  );
  return {
    "0.line.1_stock_basis_beginning": fromFigures((figures) => figures.stock.line1),
    "0.line.2_capital_contributions_additional_stock": fromFigures((figures) =>
      aboveZero(figures.stock.line2),
    ),
    ...increases,
    "0.line.4_total_basis_increases": fromFigures((figures) => figures.stock.line4),
    "0.line.5_stock_basis_before_distributions": fromFigures((figures) => figures.stock.line5),
    "0.line.6_distributions": fromFigures((figures) => aboveZero(figures.stock.line6)),
    "0.line.7_stock_basis_after_distributions": fromFigures((figures) => figures.stock.line7),
    "0.line.8a_nondeductible_expenses": afterLine7((figures) => aboveZero(figures.stock.line8a)),
    "0.line.8b_depletion_oil_gas": afterLine7((figures) => aboveZero(figures.stock.line8b)),
    "0.line.8c_business_credits": afterLine7((figures) => aboveZero(figures.stock.line8c)),
    "0.line.9_total_basis_decreases": afterLine7((figures) => figures.stock.line9),
    "0.line.10_stock_basis_before_loss_items": fromFigures((figures) => figures.stock.line10),
    "0.line.11_allowable_loss_deduction_items": afterLine10((figures) => figures.stock.line11),
    "0.line.12_debt_basis_restoration": afterLine10((figures) => aboveZero(figures.stock.line12)),
    "0.line.13_other_items_decrease_basis": line13,
    "0.line.14_total_loss_restoration_other": afterLine10((figures) => figures.stock.line14),
    "0.line.15_stock_basis_end": fromFigures((figures) => figures.stock.line15),
  };
}

const PART_III_FIELDS: Record<PartIIILine, string> = {
  "35": "1.line.35_ordinary_business_loss",
  "36": "1.line.36_net_rental_real_estate_loss",
  "37": "1.line.37_other_net_rental_loss",
  "38": "1.line.38_net_capital_loss",
  "39": "1.line.39_net_section_1231_loss",
  "40": "1.line.40_other_loss",
  "41": "1.line.41_section_179_deductions",
  "42": "1.line.42_charitable_contributions",
  "43": "1.line.43_investment_interest_expense",
  "44": "1.line.44_section_59e2_expenditures",
  "45": "1.line.45_other_deductions",
  "46": "1.line.46_foreign_taxes_paid",
};

type Column = "a" | "b" | "c" | "d" | "e";
const COLUMNS: Column[] = ["a", "b", "c", "d", "e"];

const COLUMN_OF: Record<Column, (row: PartIIIRow) => number> = {
  a: (row) => row.current,
  b: (row) => row.carriedIn,
  c: (row) => row.fromStock,
  d: (row) => row.fromDebt,
  e: (row) => row.carriedOut,
};

/*
 * Columns (c) and (d) are skipped when their basis is 0, and (d) also when
 * column (c) is less than line 10 (irs-7203-inst-2025::sec::part-iii::b01,
 * ::b02); (a), (b) and (e) print only an amount.
 */
function columnUsed(figures: BasisFigures, column: Column): boolean {
  if (column === "c") return figures.stock.line10 > 0;
  if (column === "d") {
    const line29 = figures.debt?.line29 ?? 0;
    return line29 > 0 && figures.stock.line11 >= figures.stock.line10;
  }
  return true;
}

/* One Part III cell: the column summed over the line's items (line 38 holds both capital losses). */
function partIIICell(rows: PartIIIRow[], figures: BasisFigures, column: Column) {
  if (rows.length === 0 || !columnUsed(figures, column)) return undefined;
  const amount = rows.reduce((total, row) => total + COLUMN_OF[column](row), 0);
  return column === "c" || column === "d" ? amount : aboveZero(amount);
}

/* Part III, lines 35 to 47 (irs-7203-inst-2025::sec::part-iii::b01 to ::b03). */
function partIIIBindings(): Record<string, Fn> {
  const lines = Object.entries(PART_III_FIELDS).flatMap(([line, stem]) =>
    COLUMNS.map((column): [string, Fn] => [
      `${stem}_col_${column}`,
      fromFigures((figures) =>
        partIIICell(
          figures.rows.filter((row) => row.line === line),
          figures,
          column,
        ),
      ),
    ]),
  );
  const totals = COLUMNS.map((column): [string, Fn] => [
    `1.line.47_total_loss_col_${column}`,
    fromFigures((figures) => partIIICell(figures.rows, figures, column)),
  ]);
  return Object.fromEntries([...lines, ...totals]);
}

export function register(): void {
  defineForm<Form7203, Form7203FilingInfo>("form-7203", {
    bindings: {
      ...headerBindings(),
      ...partIBindings(),
      ...partIIBindings(),
      ...partIIIBindings(),
    } as Spec["bindings"],
  });
}
