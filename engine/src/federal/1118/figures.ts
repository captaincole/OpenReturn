/*
 * Every copy of Form 1118 at once: Schedule H first (its shares feed each
 * copy's Schedule A column 14 and Part II line 8b), then one copy for each
 * category, then Part III on the copy with the largest Part II line 14.
 */

import type {
  Form1118CategoryFact,
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118Grouping,
  Form1118ScheduleHValue,
} from "../../facts/index.js";
import { atLeast, sumOrBlank } from "../../money.js";
import { PART_III_IDS, namedCells, type Cells } from "./cells.js";
import { copyFigures, type CopyFigures } from "./copy.js";
import { GROUPINGS, PRODUCT_LINES, dollars, totalOf, type Row } from "./lines.js";
import type { CategoryLinks } from "./links.js";
import { adjustedTaxableIncomeOf } from "./scheduleB.js";
import { deductionShares, section245AGap } from "./scheduleHDeductions.js";
import { researchLine2bGap, researchLines } from "./scheduleHResearch.js";

export interface Form1118Figures {
  /* The summary copy (the largest line 14) first. */
  copies: CopyFigures[];
  /* Part III and Schedule H, printed on the summary copy only. */
  summaryCells: Cells;
  /* Why Part III and Schedule H are unsupported. */
  summaryGap?: string;
  /* Whether Form 1118 elects a foreign tax credit (false for Schedule A + Schedule J-only filings). */
  electsCredit?: boolean;
  /* Schedule B, Part II, line 8c (taxable income adjusted by line 8b), shared with Schedule J. */
  adjustedTaxableIncome?: number;
}

interface ScheduleHFigures {
  cells: Cells;
  /* Schedule A column 14 of each grouping: Part I line 6x(7) column (b), Part II line 3x(2) column (f), Part III line 2x(2) column (g). */
  byGrouping: (number | undefined)[];
  section245AExpenses: number | undefined;
}

const EXPANDED =
  'Schedule H has more than two product lines or more than five categories, and then it "must be expanded" as a computer-generated schedule (irs-1118-inst-2025::sec::schedule-h::b01), which the engine does not print.';

/* Why Schedule H cannot print on the form, if it cannot. */
export function scheduleHGap(schedule: Form1118ScheduleHValue | undefined): string | undefined {
  if (schedule === undefined) return undefined;
  const products = schedule.productLines ?? [];
  const lists = [
    schedule.groupings,
    ...products.map((product) => product.byGrouping),
    schedule.assets?.byGrouping ?? [],
    schedule.otherDeductions?.byGrouping ?? [],
  ];
  const tooBig = products.length > PRODUCT_LINES || lists.some((list) => list.length > GROUPINGS);
  const misaligned = lists.slice(1).some((list) => list.length > schedule.groupings.length);
  if (tooBig || misaligned) return EXPANDED;
  return researchLine2bGap(products) ?? section245AGap(schedule);
}

function scheduleHFigures(schedule: Form1118ScheduleHValue | undefined): ScheduleHFigures {
  if (schedule === undefined) return { cells: {}, byGrouping: [], section245AExpenses: undefined };
  const research = researchLines(schedule.productLines ?? [], schedule.groupings);
  const deductions = deductionShares(schedule.assets, schedule.otherDeductions, schedule.groupings);
  return {
    cells: { ...research.cells, ...deductions.cells },
    byGrouping: schedule.groupings.map((_, index) =>
      sumOrBlank(research.byGrouping[index], deductions.byGrouping[index]),
    ),
    section245AExpenses: deductions.section245AExpenses,
  };
}

/* The Schedule H grouping of a category: the same code, and the same country for 901j and RBT codes. */
const groupingMatches = (grouping: Form1118Grouping, category: Form1118CategoryValue) =>
  grouping.code === category.code &&
  (category.code !== "901j" && !category.code.startsWith("RBT")
    ? true
    : grouping.country === category.country);

/* Part III lines 1 to 6: the line 14 of each copy, by its code (irs-1118-face-2025::sec::face-part-iii::b01). */
const PART_III_LINE_OF_CODE: Readonly<Record<string, string>> = {
  "951A": "1",
  FB: "2",
  PAS: "3",
  GEN: "4",
  "901j": "5",
  "RBT PAS": "6",
  "RBT GEN": "6",
  "RBT FB": "6",
  "RBT 951A": "6",
};

/*
 * Part III (irs-1118-inst-2025::sec::part-iii-summary-of-separate-credits::b01,
 * ::line-9-2::b01): line 8 is the smaller of Part II line 10 and line 7;
 * line 10 subtracts the boycott reduction and is never below 0 (QUESTIONS.md).
 */
export function partIIILines(copies: readonly CopyFigures[], filer: Form1118FilerValue): Row {
  const lines: Row = {};
  for (const line of ["1", "2", "3", "4", "5", "6"]) {
    lines[line] = totalOf(
      copies.filter((copy) => PART_III_LINE_OF_CODE[copy.code] === line).map((copy) => copy.line14),
    );
  }
  const line7 = (totalOf(Object.values(lines)) as number | undefined) ?? 0;
  const line8 = Math.min(dollars(filer.usIncomeTax) ?? 0, line7);
  const line9 = dollars(filer.boycottReduction);
  return { ...lines, "7": line7, "8": line8, "9": line9, "10": atLeast(0, line8 - (line9 ?? 0)) };
}

/* The summary copy first: "Complete Part III only on the Form 1118 with the largest amount entered on Part II, line 14" (::part-iii-summary-of-separate-credits::b01). A tie keeps the order recorded. */
function summaryFirst(copies: CopyFigures[]): CopyFigures[] {
  const largest = copies.reduce(
    (best, copy, index) => ((copy.line14 ?? -1) > (copies[best].line14 ?? -1) ? index : best),
    0,
  );
  return [copies[largest], ...copies.filter((_, index) => index !== largest)];
}

export interface Form1118FiguresOptions {
  electsCredit?: boolean;
  summaryGap?: string;
}

export function form1118Figures(
  filer: Form1118FilerValue,
  categories: readonly Form1118CategoryFact[],
  scheduleH: Form1118ScheduleHValue | undefined,
  links?: ReadonlyMap<string, CategoryLinks>,
  options?: Form1118FiguresOptions,
): Form1118Figures {
  const electsCredit = options?.electsCredit ?? filer.electsCredit !== false;
  const hGap = scheduleHGap(scheduleH);
  const hLines = hGap === undefined ? scheduleHFigures(scheduleH) : undefined;
  const adjustedTaxableIncome = adjustedTaxableIncomeOf(filer, hLines?.section245AExpenses).line8c;
  const copies = categories.map(({ key, value }) => {
    const index =
      scheduleH?.groupings.findIndex((grouping) => groupingMatches(grouping, value)) ?? -1;
    const apportioned = index < 0 ? undefined : hLines?.byGrouping[index];
    const copy = copyFigures(
      key,
      value,
      filer,
      { apportioned, section245AExpenses: hLines?.section245AExpenses },
      links?.get(key),
      electsCredit,
    );
    return hGap === undefined ? copy : { ...copy, gap: copy.gap ?? hGap };
  });
  const ordered = summaryFirst(copies);
  const copyGap = ordered.find((copy) => copy.gap !== undefined)?.gap;
  // A copy whose line 14 is a gap leaves Part III without that credit.
  const creditGap = ordered.find((copy) => copy.creditGap !== undefined)?.creditGap;
  const summaryGap =
    hGap ?? copyGap ?? creditGap ?? (electsCredit ? options?.summaryGap : undefined);
  if (summaryGap !== undefined) {
    return { copies: ordered, summaryCells: {}, summaryGap, electsCredit, adjustedTaxableIncome };
  }
  const partIII = electsCredit ? namedCells(PART_III_IDS, partIIILines(ordered, filer)) : {};
  return {
    copies: ordered,
    summaryCells: { ...partIII, ...hLines?.cells },
    electsCredit,
    adjustedTaxableIncome,
  };
}
