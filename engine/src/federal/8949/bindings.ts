/*
 * MANUAL EDIT: rewritten by hand around the copy plan (copyPlan.ts).
 * Every binding reads the current copy. Schedule D reads the per-box
 * totals from FilingInfo, not these per-copy totals.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../defineForm.js";
import { printsShareCount, printsUnitCount, type Form8949Box } from "../../facts/index.js";
import { formatDollars, roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { isDigitalAssetBox } from "./boxes.js";
import {
  ROWS_PER_PAGE,
  rowWaits,
  type BoxedTrade,
  type Form8949Copy,
  type Form8949Page,
} from "./copyPlan.js";
import type { Form8949FilingInfo } from "./filingInfo.js";
import { columnGTotal, columnH } from "./lines.js";
import type { Form8949 } from "./types.js";

type Fn = (f: FormAccessor<Form8949>, info: Form8949FilingInfo) => unknown;
type Bindings = Partial<{ [K in keyof Form8949]: BindingFn<Form8949, Form8949FilingInfo, K> }>;
type PartKey = "partI" | "partII";

const PARTS: ReadonlyArray<{ prefix: string; part: PartKey }> = [
  { prefix: "0.part1", part: "partI" },
  { prefix: "1.part2", part: "partII" },
];

const BOX_FIELDS: Record<Form8949Box, keyof Form8949> = {
  "partI.boxA": "0.part1.box_a_short_term_basis_reported",
  "partI.boxB": "0.part1.box_b_short_term_basis_not_reported",
  "partI.boxC": "0.part1.box_c_short_term_not_on_1099b",
  "partI.boxG": "0.part1.box_g_short_term_1099da_basis_reported",
  "partI.boxH": "0.part1.box_h_short_term_1099da_basis_not_reported",
  "partI.boxI": "0.part1.box_i_short_term_digital_not_on_1099da",
  "partII.boxD": "1.part2.box_d_long_term_basis_reported",
  "partII.boxE": "1.part2.box_e_long_term_basis_not_reported",
  "partII.boxF": "1.part2.box_f_long_term_not_on_1099b",
  "partII.boxJ": "1.part2.box_j_long_term_1099da_basis_reported",
  "partII.boxK": "1.part2.box_k_long_term_1099da_basis_not_reported",
  "partII.boxL": "1.part2.box_l_long_term_digital_not_on_1099da",
};

/*
 * A qualified opportunity fund row is reported "in Part I with box C or box I
 * checked or Part II with box F or box L checked"
 * (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b01).
 */
const QOF_BOXES: Record<PartKey, ReadonlySet<Form8949Box | undefined>> = {
  partI: new Set<Form8949Box | undefined>(["partI.boxC", "partI.boxI"]),
  partII: new Set<Form8949Box | undefined>(["partII.boxF", "partII.boxL"]),
};

function currentCopy(info: Form8949FilingInfo): Form8949Copy | undefined {
  return info.form8949Copies?.[info.form8949CopyIndex ?? 0];
}

function pageOf(info: Form8949FilingInfo, part: PartKey): Form8949Page | undefined {
  return currentCopy(info)?.[part];
}

/*
 * Column (a): the number of shares and the description
 * (irs-8949-inst-2025::sec::part-ii::b15, "Column (a)—Description of Property").
 * Brokers often print the count in box 1a already ("91.207 sh SAMPLE INC").
 * "For a digital asset, include the full name or an abbreviated symbol of the
 * digital asset and the exact units sold" (same block): the units, not "sh",
 * and a description that starts with them ("0.5 BTC") prints as it is.
 * "For stock, include the number of shares": property that is not stock (a
 * bond, real estate) prints its description alone. Blank while the count is
 * unknown, so the row waits for the taxpayer's answer.
 */
function describe(boxedTrade: BoxedTrade): string | undefined {
  const { quantity, description, noShareCount } = boxedTrade.trade;
  if (isDigitalAssetBox(boxedTrade.box)) {
    if (printsUnitCount(description)) return description;
    return quantity === undefined ? undefined : `${quantity} ${description}`;
  }
  if (noShareCount === true || printsShareCount(description)) return description;
  return quantity === undefined ? undefined : `${quantity} sh ${description}`;
}

/*
 * Empty rows return undefined so unused widgets do not render "0". A row with
 * no basis waits (partitionTrades.ts asks for it); a blank column (g) is no
 * adjustment.
 */
function rowGainLoss(
  proceeds: unknown,
  costBasis: unknown,
  adjustment: unknown,
): number | undefined {
  if (typeof proceeds !== "number" || typeof costBasis !== "number") return undefined;
  return columnH(proceeds, costBasis, typeof adjustment === "number" ? adjustment : 0);
}

/* The reason a row's amounts cannot print: its exchange rate, or its column (g). */
function rowAmountGap(boxedTrade: BoxedTrade | undefined): string | undefined {
  return boxedTrade?.rateGap ?? boxedTrade?.adjustment?.amountGap;
}

function headerBindings(): Record<string, Fn> {
  const name: Fn = (_, info) =>
    info.taxpayerFirstName && info.taxpayerLastName
      ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
      : undefined;
  const ssn: Fn = (_, info) => info.taxpayerSSN;
  return {
    "0.header.taxpayer_name": name,
    "1.header.taxpayer_name": name,
    "0.header.ssn": ssn,
    "1.header.ssn": ssn,
  };
}

/* "Check only one box" on each Part (the form): the box of the page's sales. */
function boxBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (const [box, fieldId] of Object.entries(BOX_FIELDS)) {
    const part: PartKey = box.startsWith("partI.") ? "partI" : "partII";
    out[fieldId] = (_, info) => (pageOf(info, part)?.box === box ? true : undefined);
  }
  return out;
}

/*
 * One row's columns. IRS: if you round, round all amounts. A sale waiting for
 * a date of its exchange rate, or for its term or basis, is blank; one that cannot be converted is
 * unsupported, and so is a column (g) the sale's code cannot fill.
 */
function rowBinding(prefix: string, part: PartKey, rowNumber: number): Record<string, Fn> {
  const row = (info: Form8949FilingInfo) => pageOf(info, part)?.rows[rowNumber - 1];
  const key = `${prefix}.row${rowNumber}`;
  const settled = (info: Form8949FilingInfo) => {
    const boxedTrade = row(info);
    return boxedTrade === undefined || rowWaits(boxedTrade) ? undefined : boxedTrade;
  };
  const amount =
    (pick: (boxedTrade: BoxedTrade) => number | undefined, gapOf: typeof rowAmountGap): Fn =>
    (_, info) => {
      const gap = gapOf(row(info));
      if (gap !== undefined) return unsupported(gap);
      const boxedTrade = settled(info);
      return boxedTrade === undefined ? undefined : roundDollars(pick(boxedTrade));
    };
  const rateGap = (boxedTrade: BoxedTrade | undefined) => boxedTrade?.rateGap;
  return {
    [`${key}_description`]: (_, info) => {
      const boxedTrade = row(info);
      return boxedTrade ? describe(boxedTrade) : undefined;
    },
    [`${key}_date_acquired`]: (_, info) => row(info)?.trade.dateAcquired,
    [`${key}_date_sold`]: (_, info) => row(info)?.trade.dateSold,
    [`${key}_proceeds`]: amount((boxedTrade) => boxedTrade.trade.proceeds, rateGap),
    /* Column (e); blank for a row the instructions fill in (d) and (h) only (basisColumnBlank). */
    [`${key}_cost_basis`]: amount(
      (boxedTrade) => (boxedTrade.trade.basisColumnBlank === true ? undefined : boxedTrade.basis),
      rateGap,
    ),
    /* Column (f) (irs-8949-inst-2025::sec::part-ii::b28, b29); lines.ts columnFCode. */
    [`${key}_adjustment_code`]: (_, info) => {
      const adjustment = row(info)?.adjustment;
      if (adjustment?.codeGap !== undefined) return unsupported(adjustment.codeGap);
      return adjustment?.code;
    },
    /* Column (g) (irs-8949-inst-2025::sec::part-ii::b29): negative amounts print in parentheses. */
    [`${key}_adjustment_amount`]: amount(
      (boxedTrade) => boxedTrade.adjustment?.amount,
      rowAmountGap,
    ),
    [`${key}_gain_loss`]: (form, info) => {
      const gap = rowAmountGap(row(info));
      if (gap !== undefined) return unsupported(gap);
      const blankBasis = settled(info)?.trade.basisColumnBlank === true ? 0 : undefined;
      return rowGainLoss(
        form[`${key}_proceeds`],
        form[`${key}_cost_basis`] ?? blankBasis,
        form[`${key}_adjustment_amount`],
      );
    },
  };
}

function rowBindings(prefix: string, part: PartKey): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (let rowNumber = 1; rowNumber <= ROWS_PER_PAGE; rowNumber++) {
    Object.assign(out, rowBinding(prefix, part, rowNumber));
  }
  return out;
}

/*
 * MANUAL EDIT: Form 8997 reports qualified opportunity fund rows (codes Z, Y
 * and O) that this form does not print yet (8997/resolveInfo.ts); Schedule D
 * lines 3 and 10 carry their amounts. The reason sits on the column (g) total
 * of a page with box C, I, F or L, where the rows belong, and, when the return
 * has no such page, on every page of the Part. A page that holds the rows also
 * has an incomplete column (h) total.
 */
function qofGap(
  info: Form8949FilingInfo,
  part: PartKey,
  page: Form8949Page,
): { gap: string; holdsRows: boolean } | undefined {
  const gap = info.qofForm8949Gaps?.[part === "partI" ? "shortTerm" : "longTerm"];
  if (gap === undefined) return undefined;
  const holdsRows = QOF_BOXES[part].has(page.box);
  const anyPageHoldsRows = (info.form8949Copies ?? []).some((copy) =>
    QOF_BOXES[part].has(copy[part]?.box),
  );
  return holdsRows || !anyPageHoldsRows ? { gap, holdsRows } : undefined;
}

/* A sale on the page that cannot be converted, or whose column (g) is a gap. */
function pageGap(rows: readonly BoxedTrade[]): string | undefined {
  return rows.map(rowAmountGap).find((gap) => gap !== undefined);
}

type SettledPage = { page: Form8949Page } | { blankOrGap: unknown };

/*
 * DECISION (2026-11-29, by the author, 8949-3): line 2 adds each column with
 * cents and rounds once, and (h) = rounded (d) − rounded (e) + rounded (g).
 * The form says "Add the amounts in columns (d), (e), (g), and (h)"; the
 * instructions say the total of column (h) "should equal the amount you get by
 * combining columns (d), (e), and (g)" (irs-8949-inst-2025::sec::line-2::b01).
 * The engine follows the instructions, so the totals agree with each other and
 * with Schedule D.
 */
function totalBindings(prefix: string, part: PartKey): Record<string, Fn> {
  /* A page with no row is blank; a sale that waits (rowWaits) leaves the totals blank. */
  const settledPage = (info: Form8949FilingInfo): SettledPage => {
    const page = pageOf(info, part);
    if (page === undefined || page.rows.length === 0) return { blankOrGap: undefined };
    const gap = pageGap(page.rows);
    if (gap !== undefined) return { blankOrGap: unsupported(gap) };
    const waits = page.rows.some(rowWaits);
    return waits ? { blankOrGap: undefined } : { page };
  };
  const total =
    (amount: (boxedTrade: BoxedTrade) => number | undefined): Fn =>
    (_, info) => {
      const settled = settledPage(info);
      return "page" in settled
        ? roundDollars(sum(...settled.page.rows.map(amount)))
        : settled.blankOrGap;
    };
  const adjustmentTotal = (page: Form8949Page) =>
    columnGTotal(page.rows.map((boxedTrade) => boxedTrade.adjustment?.amount));
  return {
    [`${prefix}.totals_proceeds`]: total((boxedTrade) => boxedTrade.trade.proceeds),
    [`${prefix}.totals_cost_basis`]: total((boxedTrade) => boxedTrade.basis),
    [`${prefix}.totals_adjustment_amount`]: (_, info) => {
      const settled = settledPage(info);
      if (!("page" in settled)) return settled.blankOrGap;
      const qof = qofGap(info, part, settled.page);
      return qof === undefined ? adjustmentTotal(settled.page) : unsupported(qof.gap);
    },
    [`${prefix}.totals_gain_loss`]: (form, info) => {
      const settled = settledPage(info);
      if (!("page" in settled)) return settled.blankOrGap;
      const qof = qofGap(info, part, settled.page);
      if (qof?.holdsRows === true) return unsupported(qof.gap);
      const proceeds = form[`${prefix}.totals_proceeds`];
      const cost = form[`${prefix}.totals_cost_basis`];
      return typeof proceeds === "number"
        ? columnH(proceeds, sum(cost), adjustmentTotal(settled.page))
        : undefined;
    },
  };
}

/*
 * The column (g) total of a page with no adjustment is 0 and prints blank:
 * "For most transactions, you don't need to complete columns (f) and (g) and
 * can leave them blank" (irs-8949-inst-2025::sec::part-ii::b30).
 */
const blankZero = (value: number) => (value === 0 ? "" : formatDollars(value));

export function register(): void {
  const bindings: Record<string, Fn> = { ...headerBindings(), ...boxBindings() };
  for (const { prefix, part } of PARTS) {
    Object.assign(bindings, rowBindings(prefix, part), totalBindings(prefix, part));
  }
  defineForm<Form8949, Form8949FilingInfo>("form-8949", {
    bindings: bindings as Bindings,
    formatters: {
      "0.part1.totals_adjustment_amount": blankZero,
      "1.part2.totals_adjustment_amount": blankZero,
    },
  });
}
