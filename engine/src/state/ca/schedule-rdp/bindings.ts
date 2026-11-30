/*
 * California RDP Adjustments Worksheet — Recalculated Federal Adjusted Gross
 * Income (FTB Pub. 737, pages 9 and 10). Every amount field reads one cell of
 * the worksheet (worksheet.ts), built from this filing's own computed return,
 * the other partner's stated return and the stated adjustments.
 */

import { defineForm, type FormAccessor, type FormSpec } from "../../../defineForm.js";
import { formatDollars } from "../../../money.js";
import type { ScheduleRdpFilingInfo } from "./filingInfo.js";
import type { RdpColumn } from "./lines.js";
import { rdpCell } from "./results.js";
import { AMOUNT_ROWS, SECTION_A_BOXES, TOTALS, type RdpTotal } from "./rows.js";
import type { ScheduleRdp } from "./types.js";

type Bindings = FormSpec<ScheduleRdp, ScheduleRdpFilingInfo>["bindings"];
type Bind = (form: FormAccessor<unknown>, info: ScheduleRdpFilingInfo) => unknown;

const cellBinding =
  (line: string, column: RdpColumn): Bind =>
  (form, info) =>
    rdpCell(form, info, line, column);

/* Each line's columns, as the form prints them: column C only where the form has a box. */
function amountBindings(): Record<string, Bind> {
  const bindings: Record<string, Bind> = {};
  for (const row of AMOUNT_ROWS) {
    const columns: RdpColumn[] = row.columnC === "none" ? ["a", "b", "d"] : ["a", "b", "c", "d"];
    for (const column of columns) {
      bindings[`${row.field}_col_${column}`] = cellBinding(row.line, column);
    }
  }
  // Lines 2a to 6a: the TP1 box is column A's amount, the TP2 box column B's.
  for (const box of SECTION_A_BOXES) {
    bindings[`${box.field}_tp1`] = cellBinding(box.line, "a");
    bindings[`${box.field}_tp2`] = cellBinding(box.line, "b");
  }
  for (const total of Object.keys(TOTALS) as RdpTotal[]) {
    const columns: RdpColumn[] = TOTALS[total].columnC ? ["a", "b", "c", "d"] : ["a", "b", "d"];
    for (const column of columns) {
      bindings[`${TOTALS[total].field}_col_${column}`] = cellBinding(total, column);
    }
  }
  return bindings;
}

/*
 * "Name(s) as shown on return": on a joint California return, both partners
 * (the spouse facts hold the other partner); the SSN is the first one on the return.
 */
function namesOnCaliforniaReturn(info: ScheduleRdpFilingInfo): string | undefined {
  const { taxpayerFirstName, taxpayerLastName, spouseFirstName, spouseLastName } = info;
  if (!taxpayerFirstName || !taxpayerLastName) return undefined;
  const taxpayer = `${taxpayerFirstName} ${taxpayerLastName}`;
  if (info.scheduleRdp?.mode !== "joint") return taxpayer;
  return spouseFirstName && spouseLastName
    ? `${taxpayer} & ${spouseFirstName} ${spouseLastName}`
    : undefined;
}

/*
 * "If the amount is less than zero (negative), enter the result in
 * parentheses. For example: (12,345)" (ftb-pub-737-2025::sec::column-c::b01).
 */
const inParentheses = (value: unknown): string =>
  typeof value === "number" && value < 0
    ? `(${formatDollars(-value)})`
    : formatDollars(value as number);

type Formatters = FormSpec<ScheduleRdp, ScheduleRdpFilingInfo>["formatters"];

export function register(): void {
  const amounts = amountBindings();
  defineForm<ScheduleRdp, ScheduleRdpFilingInfo>("schedule-rdp", {
    bindings: {
      "0.header.name": (_, info) => namesOnCaliforniaReturn(info),
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      ...(amounts as Bindings),
    },
    formatters: Object.fromEntries(
      Object.keys(amounts).map((field) => [field, inParentheses]),
    ) as Formatters,
  });
}
