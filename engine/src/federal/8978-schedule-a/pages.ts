/*
 * The printed Schedules A (Form 8978): one for each Form 8978, with the same
 * source box and the same columns ("Include a Schedule A for each Form 8978",
 * irs-8978-inst-2025::sec::example-3-completing-forms-8978-and-schedules-a-for::b03),
 * and more of them when a part has more rows than the schedule prints ("If
 * all of the adjustments from Forms 8986 cannot fit on one Schedule A ...,
 * multiple Schedules A can be attached", ::completing-form-8978-and-schedule-a::b03).
 */

import type { PartnerAdjustmentSource, ScheduleALine } from "../../facts/index.js";
import { stepsOf, sum } from "../../money.js";
import type { Form8978Copy } from "../8978/plan.js";
import type { ScheduleARow } from "./rows.js";

/* Each part prints lines a through g (the form face, irs-8978-scha-face-2025::sec::face-page-1::b01). */
export const ROWS_PER_PART = 7;

export const PARTS: readonly ScheduleALine[] = ["income", "deductions", "credits"];

/* A printed line: the Adjustments and Tracking Number columns, and an amount in each column it uses. */
export interface PrintedLine {
  description: string;
  trackingNumber?: string;
  /* Indexed by column, (a) = 0; undefined where the line has no amount. */
  amounts: Array<number | undefined>;
}

export interface ScheduleAPage {
  source: PartnerAdjustmentSource;
  /* The years of columns (a) to (d) that the Form 8978 uses. */
  taxYears: number[];
  lines: Record<ScheduleALine, PrintedLine[]>;
  /* Lines 2, 4 and 6 of each column used; undefined in a column whose year fact is missing. */
  totals: Array<Record<ScheduleALine, number> | undefined>;
}

const sameItem = (line: PrintedLine, row: ScheduleARow, column: number) =>
  line.description === row.description &&
  line.trackingNumber === row.trackingNumber &&
  line.amounts[column] === undefined;

/*
 * The printed lines of one part, column (a) first. A row with the same
 * description and tracking number as a line above it, in a column that line
 * leaves blank, shares the line: Bill "enters ... the capital gain/loss
 * adjustments ... on Schedule A (Form 8978), line[] ... 1b", his 2021 and
 * 2022 amounts on one line (::example-2-completing-form-8978-and-schedule-a-for::b02).
 */
export function printedLines(
  columns: ReadonlyArray<ReadonlyArray<ScheduleARow>>,
  part: ScheduleALine,
): PrintedLine[] {
  const lines: PrintedLine[] = [];
  columns.forEach((rows, column) => {
    for (const row of rows.filter((each) => each.part === part)) {
      const shared = lines.find((line) => sameItem(line, row, column));
      if (shared !== undefined) {
        shared.amounts[column] = row.amount;
        continue;
      }
      const amounts = columns.map(() => undefined as number | undefined);
      amounts[column] = row.amount;
      lines.push({ description: row.description, trackingNumber: row.trackingNumber, amounts });
    }
  });
  return lines;
}

/* The schedules a part's lines fill, at least one: each seven lines or part of seven. */
export const pageCount = (lines: Record<ScheduleALine, PrintedLine[]>): number =>
  Math.max(1, ...PARTS.map((part) => stepsOf(lines[part].length, ROWS_PER_PART)));

/* Lines 2, 4 and 6 of a column: the amounts of the page's lines in that column; 0 with none. */
const pageTotal = (lines: ReadonlyArray<PrintedLine>, column: number): number =>
  sum(...lines.map((line) => line.amounts[column] ?? 0));

/* The Schedules A of one Form 8978 copy. */
export function pagesOf(copy: Form8978Copy): ScheduleAPage[] {
  const columns = copy.columns.map((column) => column.rows);
  const all = {
    income: printedLines(columns, "income"),
    deductions: printedLines(columns, "deductions"),
    credits: printedLines(columns, "credits"),
  };
  const pages: ScheduleAPage[] = [];
  for (let page = 0; page < pageCount(all); page += 1) {
    const slice = (part: ScheduleALine) =>
      all[part].slice(page * ROWS_PER_PART, (page + 1) * ROWS_PER_PART);
    const lines = {
      income: slice("income"),
      deductions: slice("deductions"),
      credits: slice("credits"),
    };
    const totals = copy.columns.map((column, index) =>
      column.rowsComplete
        ? {
            income: pageTotal(lines.income, index),
            deductions: pageTotal(lines.deductions, index),
            credits: pageTotal(lines.credits, index),
          }
        : undefined,
    );
    pages.push({
      source: copy.source,
      taxYears: copy.columns.map((column) => column.taxYear),
      lines,
      totals,
    });
  }
  return pages;
}
