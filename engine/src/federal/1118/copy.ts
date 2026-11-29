/*
 * One copy of Form 1118: one separate category, its Schedules A to G and its
 * Part II (irs-1118-inst-2025::sec::how-to-complete-form-1118::b01: "Complete
 * a separate Schedule A; Schedule B, Parts I and II; Schedules C through G
 * ... for each applicable separate category of income").
 */

import type { Form1118CategoryValue, Form1118FilerValue } from "../../facts/index.js";
import { sumOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import {
  PART_II_IDS,
  SCHEDULE_G_IDS,
  headerCells,
  letteredCells,
  namedCells,
  numberedCells,
  type Cells,
} from "./cells.js";
import { scheduleCLine, scheduleDLines, scheduleELines } from "./deemedPaid.js";
import {
  SCHEDULE_A_ROWS,
  SCHEDULE_C_ROWS,
  SCHEDULE_D_ROWS,
  SCHEDULE_E_ROWS,
  columnTotal,
  totalOf,
  type Cell,
  type Row,
} from "./lines.js";
import { scheduleALine, scheduleATotals } from "./scheduleA.js";
import {
  partIILines,
  partILine,
  partITotals,
  scheduleGLines,
  type LinkedTaxes,
} from "./scheduleB.js";

export interface CopyFigures {
  key: string;
  code: Form1118CategoryValue["code"];
  /* Part II line 14, for Part III and the order of the copies. */
  line14: number | undefined;
  cells: Cells;
  /* Why every line of this copy is unsupported. */
  gap?: string;
}

const tooMany = (table: string, printed: number) =>
  `${table} has more lines than the ${printed} the form prints; the rest go on an attached page, which the engine does not write.`;

/* The table that has more lines than the form prints, if any. */
function rowCountGap(category: Form1118CategoryValue): string | undefined {
  const counts: Array<[string, number, number]> = [
    ["Schedule A", category.rows.length, SCHEDULE_A_ROWS],
    ["Schedule C", category.scheduleC?.length ?? 0, SCHEDULE_C_ROWS],
    ["Schedule D, Part I", category.scheduleD?.corporations.length ?? 0, SCHEDULE_D_ROWS],
    ["Schedule D, Part II", category.scheduleD?.inclusions.length ?? 0, SCHEDULE_D_ROWS],
    ["Schedule E, Part I", category.scheduleE?.distributions.length ?? 0, SCHEDULE_E_ROWS],
    ["Schedule E, Part II", category.scheduleE?.tiers?.length ?? 0, SCHEDULE_E_ROWS],
  ];
  const over = counts.find(([, count, printed]) => count > printed);
  return over === undefined ? undefined : tooMany(over[0], over[2]);
}

const NO_LINE =
  "A foreign corporation on Schedule C or E has no Schedule A line with its identifying number in column 1(a), and the instructions put its taxes on that line's Schedule B, Part I line (irs-1118-inst-2025::sec::schedule-b::b06).";
const NO_951A_LINE =
  "Schedule D has a tax deemed paid but Schedule A has no line with code 951A, the line that takes it (irs-1118-face-2025::sec::face-part-ii-2::b01).";
const TWO_GROUPS =
  "Schedule E lines of this corporation with taxes in column 14 name more than one PTEP group, and column 2(b)(2) holds one code.";

/*
 * Column 2(b)(2): "Enter the PTEP group code associated with the column 2(a)
 * line amount" (irs-1118-inst-2025::sec::schedule-b::b05), the group of the
 * Schedule E lines whose column 14 is on this line. The catalog types these
 * boxes as amounts, so a code cannot print in them (QUESTIONS.md).
 */
function ptepGroupCell(groups: readonly Cell[]): Cell {
  if (groups.length === 0) return undefined;
  if (groups.length > 1) return unsupported(TWO_GROUPS);
  return unsupported(
    `Column 2(b)(2) holds the PTEP group code ${String(groups[0])}, but the catalog types its boxes as amounts, so a code cannot print there; the catalog needs these boxes as text.`,
  );
}

/* Schedules C, D and E, and what each Schedule A line takes from them. */
function deemedPaidOf(category: Form1118CategoryValue) {
  const scheduleC = (category.scheduleC ?? []).map((row) => ({
    ...scheduleCLine(row),
    id: row.identifyingNumber,
  }));
  const scheduleD =
    category.scheduleD === undefined ? undefined : scheduleDLines(category.scheduleD);
  const scheduleE =
    category.scheduleE === undefined ? undefined : scheduleELines(category.scheduleE);
  const distributions = category.scheduleE?.distributions ?? [];
  const ids = new Set(
    category.rows.map((row) => row.identifyingNumber).filter((id) => id !== undefined),
  );
  const has951A = category.rows.some((row) => row.aggregateCode === "951A");
  const unmatched =
    scheduleC.some((line) => !ids.has(line.id)) ||
    distributions.some((row) => !ids.has(row.identifyingNumber));
  const gap = unmatched
    ? NO_LINE
    : scheduleD !== undefined && scheduleD.deemedPaid > 0 && !has951A
      ? NO_951A_LINE
      : undefined;
  /*
   * DECISION (2026-11-29, by the author, 1118-3): the section 78 gross-up of
   * Schedule A column 3(b) on a CFC's line is Schedule C column 10 for that
   * CFC. Text A: "the gross-up is the taxes deemed paid as reported in the
   * total of Schedule C, column 7"
   * (irs-1118-inst-2025::sec::code-aggregate-foreign-source-income::b06).
   * Text B: Schedule C's only total is "Total (add amounts in column 10)",
   * column 10 is "Tax Deemed Paid (multiply column 7 by column 9)" and
   * column 7 is the CFC's "Total Eligible Current Year Taxes"
   * (irs-1118-face-2025::sec::face-part-iii::b02, ::b03). The gross-up is the tax
   * deemed paid, which is column 10; column 7 has no total and holds the
   * CFC's taxes before the inclusion ratio.
   */
  const linesOf = (id: string | undefined) =>
    scheduleE?.partI.filter((_, index) => distributions[index].identifyingNumber === id) ?? [];
  const linked = (
    id: string | undefined,
    is951A: boolean,
  ): { grossUp: number | undefined; taxes: LinkedTaxes } => {
    const fromC = totalOf(
      scheduleC.filter((line) => line.id === id).map((line) => line.deemedPaid),
    );
    const fromE = linesOf(id);
    const withheld = fromE.filter((line) => typeof line["14"] === "number" && line["14"] > 0);
    const groups = [...new Set(withheld.map((line) => line["5"]))];
    const fromD = is951A ? scheduleD : undefined;
    return {
      grossUp: sumOrBlank(fromC, fromD?.grossUp),
      taxes: {
        ptepWithholding: totalOf(fromE.map((line) => line["14"])),
        ptepGroup: ptepGroupCell(groups),
        deemedPaid: sumOrBlank(fromC, totalOf(fromE.map((line) => line["11"])), fromD?.deemedPaid),
      },
    };
  };
  return { scheduleC, scheduleD, scheduleE, gap, linked };
}

function scheduleCells(deemed: ReturnType<typeof deemedPaidOf>): Cells {
  const { scheduleC, scheduleD, scheduleE } = deemed;
  const cRows = scheduleC.map((line) => line.row);
  return {
    ...numberedCells(
      "2.sched_c",
      cRows,
      cRows.length === 0 ? {} : { "10": columnTotal(cRows, "10") },
    ),
    ...(scheduleD && numberedCells("3.sched_d_part1", scheduleD.partI, scheduleD.partITotals)),
    ...(scheduleD && numberedCells("3.sched_d_part2", scheduleD.partII)),
    ...(scheduleE && numberedCells("4.sched_e_part1", scheduleE.partI, scheduleE.totals)),
    ...(scheduleE && numberedCells("5.sched_e_part2", scheduleE.partII)),
  };
}

/* Everything one copy prints but Part III and Schedule H. */
export function copyFigures(
  key: string,
  category: Form1118CategoryValue,
  filer: Form1118FilerValue,
  shares: { apportioned: number | undefined; section245AExpenses: number | undefined },
): CopyFigures {
  const base = { key, code: category.code, cells: headerCells(filer, category) };
  const countGap = rowCountGap(category);
  if (countGap !== undefined) return { ...base, line14: undefined, gap: countGap };
  const deemed = deemedPaidOf(category);
  if (deemed.gap !== undefined) return { ...base, line14: undefined, gap: deemed.gap };
  const links = category.rows.map((row) =>
    deemed.linked(row.identifyingNumber, row.aggregateCode === "951A"),
  );
  const aLines = category.rows.map((row, index) => scheduleALine(row, links[index].grossUp));
  const aTotals = scheduleATotals(aLines, shares.apportioned, category.netOperatingLoss);
  const bLines = category.rows.map((row, index) =>
    partILine(row.taxes, filer.method, links[index].taxes),
  );
  const bTotals = partITotals(bLines);
  const gLines = scheduleGLines(category.reductions, deemed.scheduleE?.totals);
  const partII: Row = partIILines(
    category,
    {
      taxesPaid: bTotals["2j"] as number | undefined,
      deemedPaid: bTotals["3"] as number | undefined,
      reductions: gLines.total as number | undefined,
      foreignIncome: aTotals["17"] as number | undefined,
      section245AExpenses: shares.section245AExpenses,
    },
    filer,
  );
  const cells: Cells = {
    ...base.cells,
    ...letteredCells("0.sched_a", aLines, aTotals),
    "1.sched_b_part1.1_credit_paid": filer.method === "paid",
    "1.sched_b_part1.1_credit_accrued": filer.method === "accrued",
    ...letteredCells("1.sched_b_part1", bLines, bTotals),
    ...namedCells(PART_II_IDS, partII),
    ...scheduleCells(deemed),
    ...namedCells(SCHEDULE_G_IDS, gLines),
  };
  return { ...base, cells, line14: partII["14"] as number };
}
