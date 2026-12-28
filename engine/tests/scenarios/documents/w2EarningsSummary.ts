/*
 * The rows of the summary that payroll providers print beside a W-2: from gross
 * pay down to the wages in boxes 1, 3, 5 and 16. Every column ends at its box.
 */

import type { W2FactValue } from "../../../src/facts/index.js";

type WageBox = "box1" | "box3" | "box5" | "box16";

/* One line between gross pay and the wages in the boxes it names. The amount is positive. */
export interface W2EarningsLine {
  label: string;
  amount: number;
  boxes: WageBox[];
}

/* What the W-2 does not hold. Deferrals, life insurance and tips come from boxes 12 and 7. */
export interface W2Earnings {
  grossPay: number;
  plus?: W2EarningsLine[];
  less?: W2EarningsLine[];
}

export interface SummaryColumn {
  box: WageBox;
  title: string;
  amount: number;
}

export interface SummaryRow {
  label: string;
  /* One for each column; undefined where the row does not apply. */
  cells: Array<number | undefined>;
}

/*
 * Deferrals that are in Social Security wages but not in box 1, nor in box 16. A state
 * that taxes some of them needs a line of its own in `plus`.
 */
const DEFERRALS: Record<string, string> = {
  D: "401(k)",
  E: "403(b)",
  F: "SEP",
  G: "457(b)",
  H: "501(c)(18)(D) plan",
  S: "SIMPLE plan",
};

const EVERY_BOX: WageBox[] = ["box1", "box3", "box5", "box16"];

export function summaryColumns(w2: W2FactValue): SummaryColumn[] {
  const titles = {
    box1: "Wages",
    box3: "Social Security",
    box5: "Medicare",
    box16: `${w2.box15 ?? "State"} wages`,
  };
  return EVERY_BOX.flatMap((box) => {
    const amount = w2[box];
    return amount === undefined ? [] : [{ box, title: titles[box], amount }];
  });
}

/* A summary that does not end at the boxes would test nothing. */
function checkTotals(w2: W2FactValue, columns: SummaryColumn[], totals: number[]) {
  columns.forEach(({ box, amount }, index) => {
    if (Math.abs(totals[index] - amount) > 0.005)
      throw new Error(`${w2.employerName}: the summary adds up to ${totals[index]} in ${box}`);
  });
}

export function earningsRows(w2: W2FactValue, earnings: W2Earnings): SummaryRow[] {
  const { box7 = 0, box12 = [] } = w2;
  const columns = summaryColumns(w2);
  const totals = columns.map(() => earnings.grossPay);
  const rows: SummaryRow[] = [{ label: "Gross pay", cells: [...totals] }];
  const add = (sign: 1 | -1, { label, amount, boxes }: W2EarningsLine) => {
    const cells = columns.map(({ box }) => (boxes.includes(box) ? amount : undefined));
    cells.forEach((cell, index) => (totals[index] += sign * (cell ?? 0)));
    rows.push({ label: `${sign === 1 ? "Plus" : "Less"} ${label}`, cells });
  };
  earnings.plus?.forEach((line) => add(1, line));
  earnings.less?.forEach((line) => add(-1, line));
  for (const { code, amount } of box12)
    if (code in DEFERRALS) {
      const label = `${DEFERRALS[code]} (Box 12, code ${code})`;
      add(-1, { label, amount, boxes: ["box1", "box16"] });
    }
  for (const { code, amount } of box12)
    if (code === "C")
      add(1, { label: "group-term life (Box 12, code C)", amount, boxes: EVERY_BOX });
  if (box7 > 0) add(-1, { label: "Social Security tips (Box 7)", amount: box7, boxes: ["box3"] });
  checkTotals(w2, columns, totals);
  return rows;
}
