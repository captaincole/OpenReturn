/*
 * The rows of the summary that payroll providers print beside a W-2: from gross
 * pay down to the wages in boxes 1, 3, 5 and 16. Every column ends at its box.
 * With no `earnings` in the value, gross pay is the least that explains the
 * boxes, and whatever stays open is one line of other items.
 */

import type { PrintedW2, W2EarningsLine, WageBox } from "./printedW2.js";

export interface SummaryColumn {
  box: WageBox;
  field: string;
  state?: string;
  amount: number;
}

export interface SummaryRow {
  label: string;
  /* The label's own part in the value object, after "Less " or "Plus ". */
  labelField?: string;
  /* One for each column; undefined where the row does not apply. */
  cells: Array<number | undefined>;
  /* The value the row comes from. A row without it is worked out. */
  field?: string;
}

/* Deferrals that are in Social Security wages but not in box 1. */
const DEFERRALS: Record<string, string> = {
  D: "401(k)",
  E: "403(b)",
  F: "SEP",
  G: "457(b)",
  H: "501(c)(18)(D) plan",
  S: "SIMPLE plan",
};

/* The most wages Social Security taxes in a year. */
const WAGE_BASE: Record<number, number> = { 2024: 168_600, 2025: 176_100 };

const cents = (dollars: number): number => Math.round(dollars * 100);

export function summaryColumns(w2: PrintedW2): SummaryColumn[] {
  const columns: SummaryColumn[] = [{ box: "box1", field: "box1", amount: w2.box1 }];
  if (w2.box3 !== undefined) columns.push({ box: "box3", field: "box3", amount: w2.box3 });
  if (w2.box5 !== undefined) columns.push({ box: "box5", field: "box5", amount: w2.box5 });
  [w2, ...(w2.moreStates ?? [])].forEach(({ box15, box16 }, index) => {
    if (box16 === undefined) return;
    const path = index === 0 ? "" : `moreStates.${index - 1}.`;
    columns.push({ box: "box16", field: `${path}box16`, state: box15, amount: box16 });
  });
  return columns;
}

/* Without `earnings`: Medicare wages, or box 1 with the deferrals back in, less taxable insurance. */
function leastGrossPay(w2: PrintedW2, lifeInsurance: number): number {
  const deferrals = (w2.box12 ?? [])
    .filter(({ code }) => code in DEFERRALS)
    .reduce((total, { amount }) => total + cents(amount), 0);
  const taxed = Math.max(cents(w2.box5 ?? 0), cents(w2.box1) + deferrals);
  return Math.max(taxed - lifeInsurance, 0);
}

export function earningsRows(w2: PrintedW2, taxYear: number): SummaryRow[] {
  const { earnings, box12 = [], moreStates = [], box7 = 0 } = w2;
  const columns = summaryColumns(w2);
  const lifeInsurance = box12.findIndex(({ code }) => code === "C");
  const insured = lifeInsurance < 0 ? 0 : cents(box12[lifeInsurance].amount);
  const gross = earnings ? cents(earnings.grossPay) : leastGrossPay(w2, insured);
  const balance = columns.map(() => gross);
  const rows: SummaryRow[] = [];

  const add = (sign: 1 | -1, row: Omit<SummaryRow, "cells">, amounts: number[]) => {
    if (amounts.every((amount) => amount === 0)) return;
    amounts.forEach((amount, index) => (balance[index] += sign * amount));
    rows.push({
      ...row,
      cells: amounts.map((amount) => (amount === 0 ? undefined : amount / 100)),
    });
  };
  const inBoxes = (boxes: WageBox[], amount: number) =>
    columns.map(({ box }) => (boxes.includes(box) ? cents(amount) : 0));
  const given = (sign: 1 | -1, word: string, key: string, lines: W2EarningsLine[] = []) =>
    lines.forEach(({ label, amount, boxes }, index) => {
      const path = `earnings.${key}.${index}`;
      const row = {
        label: `${word} ${label}`,
        labelField: `${path}.label`,
        field: `${path}.amount`,
      };
      add(sign, row, inBoxes(boxes, amount));
    });
  /* What a column still holds over its box. */
  const over = (applies: (column: SummaryColumn) => boolean) =>
    columns.map((column, index) =>
      applies(column) ? Math.max(balance[index] - cents(column.amount), 0) : 0,
    );

  rows.push({
    label: "Gross pay",
    cells: columns.map(() => gross / 100),
    field: earnings ? "earnings.grossPay" : "printed.grossPay",
  });
  if (insured > 0)
    add(
      1,
      { label: "Plus group-term life (Box 12, code C)", field: `box12.${lifeInsurance}.amount` },
      columns.map(() => insured),
    );
  given(1, "Plus", "plus", earnings?.plus);
  given(-1, "Less", "less", earnings?.less);
  box12.forEach(({ code, amount }, index) => {
    if (!(code in DEFERRALS)) return;
    const label = `Less ${DEFERRALS[code]} (Box 12, code ${code})`;
    add(-1, { label, field: `box12.${index}.amount` }, inBoxes(["box1", "box16"], amount));
  });
  add(-1, { label: "Less Social Security tips (Box 7)", field: "box7" }, inBoxes(["box3"], box7));
  if ((w2.box3 ?? 0) + box7 >= (WAGE_BASE[taxYear] ?? Infinity))
    add(
      -1,
      { label: "Less wages over the Social Security limit", field: "printed.overLimit" },
      over(({ box }) => box === "box3"),
    );
  if (moreStates.length > 0)
    add(
      -1,
      { label: "Less wages earned in another state", field: "printed.otherState" },
      over(({ box }) => box === "box16"),
    );
  add(
    -1,
    { label: "Less other items not taxed", field: "printed.notTaxed" },
    over(() => true),
  );
  add(
    1,
    { label: "Plus other taxable items", field: "printed.taxable" },
    columns.map(({ amount }, index) => cents(amount) - balance[index]),
  );
  return rows;
}
