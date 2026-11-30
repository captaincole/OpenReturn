import type { CfcStockOwner } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8992Amounts, PrintedRow, PrintedTotals } from "./lines.js";

/* One CFC: columns (a) and (b) and the printed amounts of columns (c) to (l). */
export interface Form8992ScheduleACfcRow extends PrintedRow {
  /* The fact key (cfc_tested_item.<slug>). */
  key: string;
  /* Column (a): the name, with any prior names in parentheses. */
  name: string;
  /* Column (b): the EIN as "12-3456789", or the reference ID. */
  identifier: string;
}

/* One CFC as far as it is known: while the schedule waits, columns (a) to (d) only. */
export interface Form8992ScheduleAListedRow extends PrintedRow {
  key: string;
  name?: string;
  identifier?: string;
}

/* The header and the rows as far as they are known; the complete figures are one too. */
export interface Form8992ScheduleAListing {
  shareholder: CfcStockOwner;
  rows: Form8992ScheduleAListedRow[];
  copies: number;
}

/*
 * The schedule, as Form 8992 reads it: the rows, line 1 of page 1 (every
 * CFC, continuation sheets included) and the Form 8992 amounts column (l) needs.
 */
export interface Form8992ScheduleAFigures {
  /* Whose CFC stock it is: the U.S. shareholder of the header. */
  shareholder: CfcStockOwner;
  rows: Form8992ScheduleACfcRow[];
  totals: PrintedTotals;
  /* Line 1 of each continuation sheet; index 0 is sheet 1 (rows 11 to 20, page 2). */
  sheetTotals: PrintedTotals[];
  form8992: Form8992Amounts;
  /* The copies spec.ts prints: copy 0 is page 1 and sheet 1; copy k is sheet k + 1. */
  copies: number;
}

export interface Form8992ScheduleAFilingInfo extends BaseFilingInfo {
  /* Undefined when the schedule does not file or waits for an answer. */
  form8992ScheduleA?: Form8992ScheduleAFigures;
  /* While it waits: columns (a) to (d) of each row whose CFC is known (Schedule I-1 gives them). */
  form8992ScheduleAWaiting?: Form8992ScheduleAListing;
  /* Why every line is unsupported. */
  form8992ScheduleAGap?: string;
  /* The copy the evaluator fills (spec.ts). */
  form8992ScheduleACopyIndex?: number;
}
