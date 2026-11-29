/*
 * MANUAL EDIT: rewritten by hand around the copy plan (copyPlan.ts).
 * Every binding reads the current copy. Schedule D reads the per-box
 * totals from FilingInfo, not these per-copy totals.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../defineForm.js";
import { printsShareCount, type Form8949Box } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import {
  ROWS_PER_PAGE,
  type BoxedTrade,
  type Form8949Copy,
  type Form8949Page,
} from "./copyPlan.js";
import type { Form8949FilingInfo } from "./filingInfo.js";
import type { Form8949 } from "./types.js";

type Fn = (f: FormAccessor<Form8949>, info: Form8949FilingInfo) => unknown;
type Bindings = Partial<{ [K in keyof Form8949]: BindingFn<Form8949, Form8949FilingInfo, K> }>;
type Notes = Partial<{ [K in keyof Form8949]: string }>;

const PARTS = [
  { prefix: "0.part1", page: (copy: Form8949Copy) => copy.partI },
  { prefix: "1.part2", page: (copy: Form8949Copy) => copy.partII },
] as const;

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

function currentCopy(info: Form8949FilingInfo): Form8949Copy | undefined {
  return info.form8949Copies?.[info.form8949CopyIndex ?? 0];
}

/*
 * Column (a): the number of shares and the description
 * (irs-8949-inst-2025::sec::part-ii, "Column (a)—Description of Property").
 * Brokers often print the count in box 1a already ("91.207 sh SAMPLE INC").
 * Blank while the count is unknown, so the row waits for the taxpayer's answer.
 */
function describe(quantity: number | undefined, description: string): string | undefined {
  if (printsShareCount(description)) return description;
  return quantity === undefined ? undefined : `${quantity} sh ${description}`;
}

/* Empty rows return undefined so unused widgets do not render "0". */
function rowGainLoss(
  proceeds: unknown,
  costBasis: unknown,
  adjustment: unknown,
): number | undefined {
  if (typeof proceeds !== "number") return undefined;
  return (
    proceeds -
    (typeof costBasis === "number" ? costBasis : 0) +
    (typeof adjustment === "number" ? adjustment : 0)
  );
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

function boxBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (const [box, fieldId] of Object.entries(BOX_FIELDS)) {
    const pick = box.startsWith("partI.") ? PARTS[0].page : PARTS[1].page;
    out[fieldId] = (_, info) => {
      const copy = currentCopy(info);
      return copy && pick(copy)?.box === box ? true : undefined;
    };
  }
  return out;
}

function rowBindings(prefix: string, page: (c: Form8949Copy) => Form8949Page | undefined) {
  const out: Record<string, Fn> = {};
  for (let rowNumber = 1; rowNumber <= ROWS_PER_PAGE; rowNumber++) {
    const row = (info: Form8949FilingInfo) => {
      const copy = currentCopy(info);
      return copy ? page(copy)?.rows[rowNumber - 1] : undefined;
    };
    const key = `${prefix}.row${rowNumber}`;
    out[`${key}_description`] = (_, info) => {
      const boxedTrade = row(info);
      return boxedTrade
        ? describe(boxedTrade.trade.quantity, boxedTrade.trade.description)
        : undefined;
    };
    out[`${key}_date_acquired`] = (_, info) => row(info)?.trade.dateAcquired;
    out[`${key}_date_sold`] = (_, info) => row(info)?.trade.dateSold;
    /*
     * IRS: if you round, round all amounts. A sale waiting for a date of its
     * exchange rate is blank; one that cannot be converted is unsupported.
     */
    const settled = (info: Form8949FilingInfo) => {
      const boxedTrade = row(info);
      return boxedTrade?.waitsForRate === true ? undefined : boxedTrade;
    };
    const amount =
      (pick: (boxedTrade: BoxedTrade) => number | undefined): Fn =>
      (_, info) => {
        const gap = row(info)?.rateGap;
        if (gap !== undefined) return unsupported(gap);
        const boxedTrade = settled(info);
        return boxedTrade === undefined ? undefined : roundDollars(pick(boxedTrade));
      };
    out[`${key}_proceeds`] = amount((boxedTrade) => boxedTrade.trade.proceeds);
    out[`${key}_cost_basis`] = amount((boxedTrade) => boxedTrade.basis);
    out[`${key}_gain_loss`] = (form, info) => {
      const gap = row(info)?.rateGap;
      if (gap !== undefined) return unsupported(gap);
      return rowGainLoss(
        form[`${key}_proceeds`],
        form[`${key}_cost_basis`],
        form[`${key}_adjustment_amount`],
      );
    };
  }
  return out;
}

/* Totals add with cents and round once (IRS rule); (h) = rounded (d) − rounded (e). */
function totalBindings(prefix: string, page: (c: Form8949Copy) => Form8949Page | undefined) {
  const rows = (info: Form8949FilingInfo) => {
    const copy = currentCopy(info);
    return copy ? page(copy)?.rows : undefined;
  };
  const total =
    (amount: (r: Form8949Page["rows"][number]) => number | undefined): Fn =>
    (_, info) => {
      const rs = rows(info);
      const gap = rs?.find((boxedTrade) => boxedTrade.rateGap !== undefined)?.rateGap;
      if (gap !== undefined) return unsupported(gap);
      if (rs?.some((boxedTrade) => boxedTrade.waitsForRate === true)) return undefined;
      return rs && rs.length > 0 ? roundDollars(sum(...rs.map(amount))) : undefined;
    };
  return {
    [`${prefix}.totals_proceeds`]: total((boxedTrade) => boxedTrade.trade.proceeds),
    [`${prefix}.totals_cost_basis`]: total((boxedTrade) => boxedTrade.basis),
    [`${prefix}.totals_gain_loss`]: ((form, info) => {
      const gap = rows(info)?.find((boxedTrade) => boxedTrade.rateGap !== undefined)?.rateGap;
      if (gap !== undefined) return unsupported(gap);
      const proceeds = form[`${prefix}.totals_proceeds`];
      return typeof proceeds === "number"
        ? proceeds - sum(form[`${prefix}.totals_cost_basis`])
        : undefined;
    }) as Fn,
  };
}

function adjustmentNotes(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const { prefix } of PARTS) {
    for (let rowNumber = 1; rowNumber <= ROWS_PER_PAGE; rowNumber++) {
      out[`${prefix}.row${rowNumber}_adjustment_code`] =
        "Adjustment codes (wash sale etc.) are not modeled yet.";
      out[`${prefix}.row${rowNumber}_adjustment_amount`] = NO_COLUMN_G;
    }
  }
  return out;
}

const NO_COLUMN_G = "Adjustment amounts (column g) are not modeled yet.";

/*
 * MANUAL EDIT: the column (g) total names the qualified opportunity fund rows
 * (codes Z, Y and O) that Form 8997 reports and this form does not print yet
 * (8997/resolveInfo.ts); Schedule D lines 3 and 10 carry their amounts.
 */
function adjustmentTotalBindings(): Record<string, Fn> {
  return {
    "0.part1.totals_adjustment_amount": (_, info) =>
      unsupported(info.qofForm8949Gaps?.shortTerm ?? NO_COLUMN_G),
    "1.part2.totals_adjustment_amount": (_, info) =>
      unsupported(info.qofForm8949Gaps?.longTerm ?? NO_COLUMN_G),
  };
}

export function register(): void {
  const bindings: Record<string, Fn> = {
    ...headerBindings(),
    ...boxBindings(),
    ...PARTS.reduce((acc, part) => ({ ...acc, ...rowBindings(part.prefix, part.page) }), {}),
    ...PARTS.reduce((acc, part) => ({ ...acc, ...totalBindings(part.prefix, part.page) }), {}),
    ...adjustmentTotalBindings(),
  };
  defineForm<Form8949, Form8949FilingInfo>("form-8949", {
    bindings: bindings as Bindings,
    unsupported: adjustmentNotes() as Notes,
  });
}
