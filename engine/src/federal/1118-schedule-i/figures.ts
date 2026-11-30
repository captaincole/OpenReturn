/*
 * Every copy of Schedule I (Form 1118) at once: one copy for each category
 * with a Schedule I fact, laid out as the catalog's short field ids. "Use a
 * separate Schedule I (Form 1118) for each applicable category of income"
 * (irs-1118-schi-form-2025::sec::face-header::b01).
 */

import type {
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118ScheduleIFact,
  Form1118ScheduleIRow,
} from "../../facts/index.js";
import {
  PART_I_COLUMNS,
  PART_I_LINES,
  partIIILines,
  partIILines,
  partILine,
  partITotals,
  type PartILine,
} from "./lines.js";

export type ScheduleICell = string | number | undefined;
export type ScheduleICells = Record<string, ScheduleICell>;

export interface ScheduleICopy {
  /* The Schedule I fact (corporate_ftc.schedule_i.<slug>). */
  key: string;
  /* The Form 1118 category fact it is attached to (corporate_ftc.category.<slug>). */
  categoryKey: string;
  cells: ScheduleICells;
  /* Part II line 4: to Schedule G, line B, of the same category's Form 1118. */
  reduction: number | undefined;
  /* Part III line 3: part of Schedule B, Part II, line 5, of the same category's Form 1118. */
  carryoverUsed: number | undefined;
  /* Why every line but the header is unsupported. */
  gap?: string;
}

const LETTERS = ["a", "b", "c", "d", "e", "f"] as const;
const CALENDAR_YEAR = "25";
const SECTION_863B = "863(b)";

const TOO_MANY_LINES = `Part I has more lines than the ${PART_I_LINES} the form prints; the rest go on an attached page, which the engine does not write.`;
const TWO_863B_LINES =
  'Part I has more than one line of section 863(b) income, and "For section 863(b) income, use a single line" (irs-1118-schi-form-2025::sec::face-part-i::b01); the engine does not merge stated lines.';

/* "MM/DD" and "YY" of a "YYYY-MM-DD" date. */
const monthDay = (date: string) => `${date.slice(5, 7)}/${date.slice(8, 10)}`;
const twoDigitYear = (date: string) => date.slice(2, 4);

/*
 * The header. Name and number are Form 1118's; "On line a, enter the same
 * separate category code as that shown on the Form 1118 to which this
 * Schedule I is attached. If applicable, on line b or c, enter the same
 * country code" (irs-1118-schi-form-2025::sec::specific-instructions::b01).
 */
export function headerCells(
  filer: Form1118FilerValue,
  category: Form1118CategoryValue,
): ScheduleICells {
  const fiscal = filer.fiscalYear;
  return {
    "0.header.calendar_year": fiscal === undefined ? CALENDAR_YEAR : undefined,
    "0.header.tax_year_begin_date": fiscal && monthDay(fiscal.beginning),
    "0.header.tax_year_begin_year": fiscal && twoDigitYear(fiscal.beginning),
    "0.header.tax_year_end_date": fiscal && monthDay(fiscal.ending),
    "0.header.tax_year_end_year": fiscal && twoDigitYear(fiscal.ending),
    "0.header.name_of_corporation": filer.name.trim(),
    "0.header.employer_identification_number": filer.identifyingNumber.trim(),
    "0.header.a_separate_category_code": category.code,
    "0.header.b_sanctioned_country_code": category.code === "901j" ? category.country : undefined,
    "0.header.c_rbt_treaty_country_code": category.code.startsWith("RBT")
      ? category.country
      : undefined,
  };
}

/*
 * Columns 1(a) and 1(b): "For section 863(b) income, leave column 1(a)
 * blank" and "enter '863(b)' instead of a two-letter code"
 * (irs-1118-schi-form-2025::sec::part-i::b01).
 */
function identityOf(row: Form1118ScheduleIRow): { col1a?: string; col1b?: string } {
  if (row.section863b === true) return { col1b: SECTION_863B };
  return { col1a: row.identifyingNumber?.trim() || undefined, col1b: row.country?.trim() };
}

function lineCells(prefix: string, line: PartILine): ScheduleICells {
  const cells: ScheduleICells = {};
  for (const column of PART_I_COLUMNS) {
    cells[`${prefix}_col_${column.slice("col".length)}`] = line[column];
  }
  return cells;
}

/* Why the copy cannot print on the form, if it cannot. */
export function scheduleIGap(rows: readonly Form1118ScheduleIRow[]): string | undefined {
  if (rows.length > PART_I_LINES) return TOO_MANY_LINES;
  if (rows.filter((row) => row.section863b === true).length > 1) return TWO_863B_LINES;
  return undefined;
}

export const PART_II_IDS = {
  line1: "1.part2.1_combined_foreign_oil_gas_income",
  line2: "1.part2.2_line_1_times_highest_rate",
  line3: "1.part2.3_total_taxes_part1",
  line4: "1.part2.4_reduction",
} as const;

export const PART_III_IDS = {
  line1: "1.part3.1_excess_907a_limitation",
  line2: "1.part3.2_carryover_oil_gas_tax",
  line3: "1.part3.3_smaller_of_lines_1_2",
} as const;

/* One copy: the header, Part I lines A to F and totals, Part II and Part III. */
export function scheduleICopy(
  schedule: Form1118ScheduleIFact,
  filer: Form1118FilerValue,
  category: Form1118CategoryValue,
): ScheduleICopy {
  const header = headerCells(filer, category);
  const base = { key: schedule.key, categoryKey: schedule.categoryKey };
  const gap = scheduleIGap(schedule.value.rows);
  if (gap !== undefined) {
    return { ...base, cells: header, reduction: undefined, carryoverUsed: undefined, gap };
  }
  const lines = schedule.value.rows.map(partILine);
  const totals = partITotals(lines);
  const partII = partIILines(totals, schedule.value.recapture);
  const partIII = partIIILines(partII, schedule.value.carryover);
  const cells: ScheduleICells = { ...header };
  schedule.value.rows.forEach((row, index) => {
    const prefix = `0.part1.${LETTERS[index]}`;
    const identity = identityOf(row);
    cells[`${prefix}_col_1a`] = identity.col1a;
    cells[`${prefix}_col_1b`] = identity.col1b;
    Object.assign(cells, lineCells(prefix, lines[index]));
  });
  Object.assign(cells, lineCells("0.part1.total", totals));
  for (const [line, id] of Object.entries(PART_II_IDS)) {
    cells[id] = partII[line as keyof typeof PART_II_IDS];
  }
  for (const [line, id] of Object.entries(PART_III_IDS)) {
    cells[id] = partIII[line as keyof typeof PART_III_IDS];
  }
  return { ...base, cells, reduction: partII.line4, carryoverUsed: partIII.line3 };
}
