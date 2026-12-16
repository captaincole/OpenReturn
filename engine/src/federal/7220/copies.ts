/*
 * The copies of Form 7220 a return files. "If applicable, file a separate
 * Form 7220 for each facility for which you're claiming increased credit or
 * deduction amounts" (irs-7220-inst-2025::sec::purpose-of-form::b01): one
 * for each facility fact, in the order recorded, each followed by the copies
 * that hold its rows beyond a table's last row. Each copy is a set of cells
 * keyed by the catalog field after "form-7220."; bindings.ts reads them.
 */

import { getPwaFacilityFacts, type PwaFacilityFact } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import type { Cells } from "../3468/cells.js";
import { descriptionLines, inPartI, partICells } from "./partI.js";
import { PART_II, PART_III, PART_IV, PART_V } from "./parts.js";
import { facilityPlan, facilityRows, STRANDED_PENALTY } from "./plan.js";
import { pagesFor, tableCells, type TableLayout, type TableRow } from "./table.js";

export interface Form7220Copy {
  /* The facility fact. */
  key: string;
  /* 0: the facility's own form; n: its nth attached copy for rows beyond the tables (DECISION 7220-1). */
  page: number;
  cells: Cells;
  /* An answer the facility's form needs is missing (plan.ts); only the facility's own form says so. */
  waiting: boolean;
  /* Line 10 No: the facility's own form needs the signed statement (requiredAttachments.ts). */
  noAlterationsStatement: boolean;
  description?: string;
}

/*
 * DECISION (2026-12-16, by the author, 7220-1): rows beyond a table go on
 * attached copies of the whole form, and the facility's own form adds their
 * totals on its "attached Parts" line.
 * - The instructions: "Complete as many copies of Part II as necessary" (and
 *   of Parts III, IV and V) (irs-7220-inst-2025::sec::part-ii::b02,
 *   ::part-iii-apprenticeship::b01, ::part-iv-corrections-and-penalties::b01,
 *   ::part-v-good-faith-effort-exception::b01).
 * - The form: line 19 "If applicable, enter any total from any attached Parts
 *   II" and line 20 "Totals for all items" (irs-7220-face-2025::sec::face-part-ii::b01;
 *   lines 17 and 18 of Parts III and IV, lines 19 and 20 of Part V).
 * Neither says how a copy of one part is printed. The engine prints the next
 * rows on a copy of the form whose header and line 2a name the facility, with
 * the rest of Part I blank; the copy's own total line is the total of its rows,
 * and the facility's own form puts the sum of those totals on its attached
 * line and adds it into its total line. So the facility's own total line is
 * every row, which is the amount Form 4255 takes.
 */
const TABLES: ReadonlyArray<{ layout: TableLayout; part: keyof ReturnType<typeof facilityRows> }> =
  [
    { layout: PART_II, part: "partII" },
    { layout: PART_III, part: "partIII" },
    { layout: PART_IV, part: "partIV" },
    { layout: PART_V, part: "partV" },
  ];

function tablesOnPage(rows: ReturnType<typeof facilityRows>, page: number): Cells {
  const cells: Cells = {};
  for (const { layout, part } of TABLES) {
    const partRows: TableRow[] = rows[part];
    if (partRows.length === 0 || page >= pagesFor(partRows.length, layout)) continue;
    Object.assign(cells, tableCells(layout, partRows, page));
  }
  return cells;
}

/* A stated penalty that Part IV does not report (plan.ts) shows as a gap on its total line. */
const strandedCell = (plan: ReturnType<typeof facilityPlan>): Cells =>
  plan.strandedPenalty ? { "3.part4.line18_col_f": unsupported(STRANDED_PENALTY) } : {};

/* The copies of one facility: its own form, then one for each further page of rows. */
export function facilityCopies(fact: PwaFacilityFact): Form7220Copy[] {
  const value = fact.value;
  const plan = facilityPlan(value);
  const rows = facilityRows(value, plan);
  const pages = Math.max(...TABLES.map(({ layout, part }) => pagesFor(rows[part].length, layout)));
  const own: Form7220Copy = {
    key: fact.key,
    page: 0,
    cells: { ...partICells(value, plan), ...tablesOnPage(rows, 0), ...strandedCell(plan) },
    waiting: plan.waiting,
    noAlterationsStatement: value.alterationsOrRepairs === false,
    description: value.description,
  };
  const attached = Array.from({ length: pages - 1 }, (_, index) => ({
    key: fact.key,
    page: index + 1,
    cells: { ...inPartI(descriptionLines(value.description)), ...tablesOnPage(rows, index + 1) },
    waiting: false,
    noAlterationsStatement: false,
    description: value.description,
  }));
  return [own, ...attached];
}

/* Every copy of the return, facility by facility. */
export const form7220Copies = (inputs: ResolverInputs): Form7220Copy[] =>
  getPwaFacilityFacts(inputs.facts).flatMap(facilityCopies);
