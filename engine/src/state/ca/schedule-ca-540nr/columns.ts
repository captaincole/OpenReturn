/*
 * Schedule CA (540NR) Part II columns D and E.
 *
 * Column D: "Subtract the amounts in column B from the amounts in column A.
 * Add the amounts in column C to the result"; lines 9b1 to 9b3 take column B
 * "as a negative number"
 * (ca-540nr-sched-ca-inst-2025::sec::column-d-total-amounts-using-california-law::b01,
 * ::line-9b1-through-line-9b3::b01).
 *
 * Column E: the California amount of each line, as the taxpayer states it
 * (facts/kinds/caCaliforniaAmounts.ts; ::column-e-california-amounts::b01),
 * except the lines the instructions figure (figuredColumnE.ts). The totals add the lines: line 10 (::line-10-total-3::b01), line 26
 * (::line-26-2::b01) and line 27, "Subtract line 26 from Section B, line 10
 * in column E" (::line-27-total-2::b01).
 */

import { readIfPrinted, type FormAccessor } from "../../../defineForm.js";
import { caCaliforniaAmountKey, type CaStatedAmountLine } from "../../../facts/index.js";
import { numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { columnD } from "../540nr/lines.js";
import { figuredColumnE, type ColumnE, type ColumnEContext } from "./figuredColumnE.js";
import type { ScheduleCa540NRFilingInfo } from "./filingInfo.js";
import { TOTALS, type PartIILine, type TotalLine } from "./partIILines.js";
import type { ScheduleCa540NR } from "./types.js";

type Form = FormAccessor<ScheduleCa540NR>;
type Info = ScheduleCa540NRFilingInfo;

export type { PartIILine, TotalLine } from "./partIILines.js";

const NEGATIVE_LINES: readonly string[] = ["b9b1", "b9b2", "b9b3"];

/* The page of each line: the catalog puts all five columns of a line on one page. */
const PAGE_ONE: readonly string[] = [
  "b3",
  "b4",
  "b5",
  "b6",
  "b8b",
  "b8c",
  "b8e",
  "b8g",
  "b8h",
  "b8i",
  "b8j",
  "b8k",
  "b8l",
  "b8m",
  "b8p",
  "b8q",
  "b8r",
  "b8s",
  "b8t",
  "b8u",
  "b8v",
  "b8z",
  "b9a",
];
const PAGE_THREE: readonly string[] = ["c24k", "c24z", "c25", "c26", "c27"];

export function pageOf(line: PartIILine): string {
  if (PAGE_ONE.includes(line)) return "1";
  if (PAGE_THREE.includes(line)) return "3";
  return line.startsWith("b9b") || line === "b10" || line.startsWith("c") ? "2" : "0";
}

export const fieldOf = (line: PartIILine, column: string) =>
  `${pageOf(line)}.line.${line}_${column}`;

/*
 * Column D of a line: blank when columns A, B and C hold no amount ("If you do
 * not have an entry for a line, leave it blank", ca-540nr-booklet-2025::sec::before-you-begin::b02).
 * Line 27 is the exception: at $0 it is a total AGI of $0, which Part IV line
 * 3 divides by (schedule-ca-540nr-F15), so a $0 column there is an entry.
 */
export function columnDOf(form: Form, line: PartIILine): number | undefined {
  // A column the line lacks on the form (line 1i has no column A) is blank.
  const read = (column: string) => numberOrBlank(readIfPrinted(form, fieldOf(line, column)));
  const [federal, subtractions, additions] = ["federal", "subtractions", "additions"].map(read);
  const columns = [federal, subtractions, additions];
  const noEntry =
    line === "c27"
      ? columns.every((amount) => amount === undefined)
      : columns.every((amount) => !amount);
  if (noEntry) return undefined;
  if (NEGATIVE_LINES.includes(line)) return -sum(subtractions);
  return columnD(sum(federal), sum(subtractions), sum(additions));
}

const isTotal = (line: PartIILine): line is TotalLine => line in TOTALS || line === "c27";

/* A line with an amount in column B or column C: a California difference. */
const hasAdjustment = (form: Form, line: PartIILine) =>
  ["subtractions", "additions"].some(
    (column) => !!numberOrBlank(readIfPrinted(form, fieldOf(line, column))),
  );

const contextOf = (form: Form, info: Info): ColumnEContext => ({
  info,
  columnE: (line) => columnEOf(form, info, line),
  columnD: (line) => columnDOf(form, line),
  hasAdjustment: (line) => hasAdjustment(form, line),
});

/*
 * A line of the taxpayer's amounts: the figure the instructions give for it
 * in this case (figuredColumnE.ts), then Schedule R line 18b when Schedule R
 * targets the line (fromScheduleR), else the stated amount. With none, a line
 * with no column D amount is blank; a line the form asks for waits for its
 * answer; any other line is a gap, because a blank would read as no
 * California income.
 */
function statedLine(form: Form, info: Info, line: CaStatedAmountLine): ColumnE {
  const figured = figuredColumnE(line, contextOf(form, info));
  if (figured !== undefined) return figured;
  const scheduleR = fromScheduleR(form, info, line);
  if (scheduleR !== undefined) return scheduleR;
  const stated = info.californiaAmounts?.[line];
  if (stated !== undefined) return { kind: "amount", value: roundDollars(stated) };
  const total = columnDOf(form, line);
  if (total === undefined || total === 0) return { kind: "blank" };
  if (info.californiaAmountLinesAsked?.includes(line)) return { kind: "waits" };
  return {
    kind: "gap",
    gap: unsupported(
      `Column E of line ${line} is the taxpayer's California amount (fact ${caCaliforniaAmountKey(line)}); the engine does not ask for it on this line yet.`,
    ),
  };
}

const SCHEDULE_R_LINE_18B = "schedule-r-ca.0.line.18b_business_income_apportioned_ca";

/*
 * A line that Schedule R (California) targets: "Nonresidents or part-year
 * residents should enter the amount from line 18b on Schedule CA (540NR),
 * Part II, Section B, line 3 or line 5, column E"
 * (ca-100-sched-r-inst-2025::sec::b-individuals::b01). Reads Schedule R copy 0
 * line 18b through the form accessor when copy 0 targets this line (so
 * gapsOnRead carries form-level gaps too), propagates any gap or incomplete
 * state regardless of residency or other businesses, transfers line 18b onto
 * line 3 when every Schedule C on a nonresident return has a Schedule R, and
 * emits a named gap when column E disagrees or cannot be verified against
 * line 18b (decision schedule-r-ca-3, in schedule-r-ca/resolveInfo.ts).
 */
function fromScheduleR(form: Form, info: Info, line: CaStatedAmountLine): ColumnE | undefined {
  const entry = info.scheduleRCaColumnE?.[line];
  if (entry === undefined) return undefined;
  const firstCopy = entry.hasFirstCopy ? form[SCHEDULE_R_LINE_18B] : undefined;
  if (entry.kind === "gap") return { kind: "gap", gap: unsupported(entry.reason) };
  if (entry.kind === "waits") return { kind: "waits" };
  if (entry.hasFirstCopy && typeof firstCopy !== "number") return { kind: "waits" };
  const stated = info.californiaAmounts?.[line];
  if (stated === undefined) return { kind: "amount", value: entry.value };
  const rounded = roundDollars(stated);
  if (rounded === entry.value) return { kind: "amount", value: entry.value };
  return {
    kind: "gap",
    gap: unsupported(
      `Column E of line ${line} is stated as ${rounded} (fact ${caCaliforniaAmountKey(line)}), but Schedule R (California) line 18b apportions ${entry.value} of the business income to California; the two must agree.`,
    ),
  };
}

/* A total: the first gap of its lines, else blank while one waits, else their sum. */
function totalLine(form: Form, info: Info, line: TotalLine): ColumnE {
  if (line === "c27") {
    const income = columnEOf(form, info, "b10");
    const adjustments = columnEOf(form, info, "c26");
    const parts = [income, adjustments];
    const gap = parts.find((part) => part.kind === "gap");
    if (gap) return gap;
    if (parts.some((part) => part.kind === "waits")) return { kind: "waits" };
    if (parts.every((part) => part.kind === "blank")) return { kind: "blank" };
    return { kind: "amount", value: amountOf(income) - amountOf(adjustments) };
  }
  const parts = TOTALS[line].map((part: PartIILine) => columnEOf(form, info, part));
  const gap = parts.find((part) => part.kind === "gap");
  if (gap) return gap;
  if (parts.some((part) => part.kind === "waits")) return { kind: "waits" };
  if (parts.every((part) => part.kind === "blank")) return { kind: "blank" };
  return { kind: "amount", value: sum(...parts.map(amountOf)) };
}

const amountOf = (part: ColumnE) => (part.kind === "amount" ? part.value : 0);

export function columnEOf(form: Form, info: Info, line: PartIILine): ColumnE {
  return isTotal(line) ? totalLine(form, info, line) : statedLine(form, info, line);
}

/* The field value of a column E result. */
export function columnEValue(part: ColumnE): number | Unsupported | undefined {
  if (part.kind === "amount") return part.value;
  return part.kind === "gap" ? part.gap : undefined;
}
