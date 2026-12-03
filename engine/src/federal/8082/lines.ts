/*
 * Form 8082 as a notice of inconsistent treatment: what each line prints.
 * The form has one piece of arithmetic, column (e) = column (d) less column
 * (c) (irs-8082-inst-2025::sec::lines-8-through-11-inconsistent-treatment::b05).
 * Every other line is a stated answer of one notice
 * (facts/kinds/inconsistentTreatment.ts), a box of the entity's K-1, or the
 * return's header. This file has no engine state: bindings.ts passes it the
 * notice and the K-1's boxes.
 */

import type {
  InconsistentEntityType,
  InconsistentItem,
  K1Box,
  K1BoxRef,
  NotReceivedDocument,
  ParsedInconsistentTreatment,
} from "../../facts/index.js";
import { columnBBoxesOf, scheduleReceived, treatmentOnly } from "../../facts/index.js";
import { formatDollars, roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { fitRows, wrapRows } from "../8275/lines.js";

/* Part II has four lines, 8 through 11; more items go on more Forms 8082 (how-many-forms-to-complete::b01). */
export const FIRST_PART_II_LINE = 8;
export const PART_II_LINES = 4;

/*
 * Column (a) is a box 165 points wide and 30 high at the form's 8-point font:
 * three rows of about 37 characters (4.4 points each). The rest of a longer
 * description continues in Part III.
 */
export const COLUMN_A_ROWS = 3;
export const COLUMN_A_ROW_CHARACTERS = 37;

/*
 * Part III is one box 540 points wide and 684 high at 8 points: rows of 120
 * characters, and the 54 rows the page prints. The engine writes no
 * continuation sheet, so text that needs more rows is a gap.
 */
export const PART_III_ROWS = 54;
export const PART_III_ROW_CHARACTERS = 120;

/* Line 7, "Your tax year": the engine prepares calendar-year 2025 returns. */
export const TAX_YEAR = "2025";
export const YOUR_TAX_YEAR_BEGIN: DateBoxes = { month: "01", day: "01", year: TAX_YEAR };
export const YOUR_TAX_YEAR_END: DateBoxes = { month: "12", day: "31", year: TAX_YEAR };

/* The MM, DD and YYYY boxes of a date on lines 6 and 7. */
export interface DateBoxes {
  month: string;
  day: string;
  year: string;
}

export const dateBoxesOf = (parts: [string, string, string] | undefined): DateBoxes | undefined =>
  parts === undefined ? undefined : { year: parts[0], month: parts[1], day: parts[2] };

/* The Part II items printed on the copy whose first item is `firstItem`. */
export const itemsOnCopy = <T>(items: readonly T[], firstItem: number): T[] =>
  items.slice(firstItem, firstItem + PART_II_LINES);

/* The index of the first item of each copy: one copy for every four items, at least one. */
export function copyStartsOf(itemCount: number): number[] {
  const starts = [0];
  for (let start = PART_II_LINES; start < itemCount; start += PART_II_LINES) starts.push(start);
  return starts;
}

/* An amount as text: whole dollars; "Use parentheses around all amounts that are negative" (::b05). */
export const amountText = (amount: number): string =>
  amount < 0 ? `(${formatDollars(-amount)})` : formatDollars(amount);

/* What the form reads from the entity's K-1 fact. */
export interface K1Boxes {
  /* The entity's name and form, for a gap's reason ("Rhuidean Tile, Inc. (S corporation)"). */
  title: string;
  boxes: readonly K1Box[];
}

/* The notice and its K-1, as one copy's lines see them. */
export interface NoticeLines {
  value: ParsedInconsistentTreatment;
  /* The named K-1's boxes; undefined with no K-1 named, and while the named K-1 is not recorded. */
  k1?: K1Boxes;
  /* A K-1 is named and not recorded yet: the lines that read it wait. */
  k1Waiting: boolean;
}

const boxName = (ref: K1BoxRef) =>
  ref.code ? `box ${ref.box} code ${ref.code}` : `box ${ref.box}`;

/*
 * The amount the K-1 prints in one box, rounded: exactly one row with an
 * amount. A box the K-1 does not print, prints twice or prints as a statement
 * only is a gap: the form cannot tell which amount the item is.
 */
export function k1BoxAmount(k1: K1Boxes, ref: K1BoxRef): number | Unsupported {
  const rows = k1.boxes.filter((row) => row.box === ref.box && row.code === ref.code);
  const amount = rows.length === 1 ? rows[0].amount : undefined;
  if (amount !== undefined) return roundDollars(amount);
  return unsupported(
    `${k1.title}: the K-1 does not print one amount in ${boxName(ref)}, so Form 8082 cannot read the amount of the item that names it.`,
  );
}

type Amount = number | Unsupported | undefined;

const stated = (amount: number | undefined): Amount =>
  amount === undefined ? undefined : roundDollars(amount);

/*
 * Column (c): "the amount as shown on the Schedule K-1 ... you received"; 0
 * when the entity filed no return, gave no schedule, or left the item out
 * (lines-8-through-11-inconsistent-treatment::b03). An item that names a K-1
 * box reads it, so the amount has one source; otherwise the stated amount.
 */
export function columnC(notice: NoticeLines, item: Partial<InconsistentItem>): Amount {
  if (!scheduleReceived(notice.value) || item.omitted === true) return 0;
  if (notice.value.k1Key !== undefined && item.k1Box !== undefined) {
    if (notice.k1Waiting || notice.k1 === undefined) return undefined;
    return k1BoxAmount(notice.k1, item.k1Box);
  }
  return stated(item.amountShown);
}

const NO_K1_ON_RETURN =
  "The engine holds no Schedule K-1 for this entity, so the return does not show the amount this line reports.";

/*
 * Column (d): "the amount you're reporting as the correct amount" (::b05);
 * blank when only "Treatment of item" is checked (::b03). With no schedule,
 * the K-1 fact holds the estimate the return reports, and the named box is
 * read. With no K-1 fact the return holds nothing for the entity: a gap, so
 * the form never shows an amount the return does not report.
 */
export function columnD(notice: NoticeLines, item: Partial<InconsistentItem>): Amount {
  if (treatmentOnly(notice.value, item)) return undefined;
  if (notice.value.k1Key === undefined) return unsupported(NO_K1_ON_RETURN);
  if (scheduleReceived(notice.value)) return stated(item.amountReported);
  if (notice.k1Waiting || notice.k1 === undefined || item.k1Box === undefined) return undefined;
  return k1BoxAmount(notice.k1, item.k1Box);
}

/* Column (e): column (d) less column (c), each rounded first; blank while either is blank. */
export function columnE(asShown: Amount, reported: Amount): Amount {
  if (typeof reported !== "number") return reported;
  if (typeof asShown !== "number") return asShown;
  return reported - asShown;
}

/* Column (b), from the notice's answers. */
export const columnBOf = (notice: NoticeLines, item: Partial<InconsistentItem>) =>
  columnBBoxesOf(notice.value, item);

const COLUMN_A_WIDTHS = Array.from({ length: COLUMN_A_ROWS }, () => COLUMN_A_ROW_CHARACTERS);

/* Column (a): up to three rows; the rest goes to Part III. */
export function columnAOf(item: Partial<InconsistentItem>): string | undefined {
  return item.description === undefined
    ? undefined
    : fitRows(item.description, COLUMN_A_WIDTHS).rows.join("\n");
}

/* The kind of entity as the Part III explanation names it (part-iii-explanations::b01). */
const RETURN_KIND: Record<InconsistentEntityType, string> = {
  bba_partnership: "Partnership",
  s_corporation: "S corporation",
  estate: "Estate",
  trust: "Trust",
  remic: "REMIC",
};

/* Each schedule as the Part III explanation names it (part-iii-explanations::b01). */
const DOCUMENT_NAME: Record<NotReceivedDocument, string> = {
  schedule_k1: "Schedule K-1",
  schedule_k3: "Schedule K-3",
  schedule_q: "Schedule Q",
  foreign_trust_statement: "Foreign trust statement",
};

/* "A", "A and B", "A, B, and C": the second and later names start in lower case only for the trust statement. */
function namesOf(documents: readonly NotReceivedDocument[]): string {
  const names = documents.map((document, index) => {
    const name = DOCUMENT_NAME[document];
    return index > 0 && document === "foreign_trust_statement" ? name.toLowerCase() : name;
  });
  if (names.length <= 2) return names.join(" and ");
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

/*
 * The schedules not received: the stated ones, else the entity's own schedule
 * when none arrived (Schedule Q for a REMIC, Schedule K-1 otherwise).
 */
function documentsNotReceived(
  value: ParsedInconsistentTreatment,
  entityType: InconsistentEntityType | undefined,
): readonly NotReceivedDocument[] {
  if (value.documentsNotReceived !== undefined) return value.documentsNotReceived;
  if (value.k1Status !== "not_received") return [];
  return entityType === "remic" ? ["schedule_q"] : ["schedule_k1"];
}

/*
 * The explanation the instructions give word for word (part-iii-explanations::b01):
 * "Partnership (S corporation, Estate, Trust, or REMIC) return not filed", or
 * "Schedule K-1 (Schedule K-3, Schedule Q, and/or foreign trust statement)
 * not received", with the entity's kind and the schedules not received.
 */
export function statusExplanation(
  value: ParsedInconsistentTreatment,
  entityType: InconsistentEntityType | undefined,
): string | undefined {
  if (value.k1Status === "return_not_filed") {
    return entityType === undefined ? undefined : `${RETURN_KIND[entityType]} return not filed.`;
  }
  const documents = documentsNotReceived(value, entityType);
  return documents.length === 0 ? undefined : `${namesOf(documents)} not received.`;
}

/* "Line 8: ", "Lines 8 through 10: ", or nothing for a copy with no Part II line. */
function linesPrefix(count: number): string {
  if (count === 0) return "";
  const last = FIRST_PART_II_LINE + count - 1;
  return count === 1
    ? `Line ${FIRST_PART_II_LINE}: `
    : `Lines ${FIRST_PART_II_LINE} through ${last}: `;
}

/* What one Part II line sends to Part III: the rest of column (a), then its explanation. */
function itemParagraphs(item: Partial<InconsistentItem>, line: number): string[] {
  const rest = item.description ? fitRows(item.description, COLUMN_A_WIDTHS).rest : "";
  return [
    ...(rest === "" ? [] : [`Line ${line}, column (a), continued: ${rest}`]),
    ...(item.explanation === undefined ? [] : [`Line ${line}: ${item.explanation}`]),
  ];
}

/*
 * Part III's paragraphs on one copy: the status explanation for the copy's
 * lines, then each line's own, each after its Part II item number ("Enter the
 * Part II item number before each explanation", face-part-iii::b01), then, on
 * the first copy, the explanations of items that are not monetary amounts.
 */
export function partIIIParagraphs(
  value: ParsedInconsistentTreatment,
  entityType: InconsistentEntityType | undefined,
  firstItem: number,
): string[] {
  const items = itemsOnCopy(value.items, firstItem);
  const status = statusExplanation(value, entityType);
  return [
    ...(status === undefined ? [] : [`${linesPrefix(items.length)}${status}`]),
    ...items.flatMap((item, index) => itemParagraphs(item, FIRST_PART_II_LINE + index)),
    ...(firstItem === 0 ? value.otherExplanations : []),
  ];
}

/* Part III as printed: the rows, one line break between them; a gap when they do not fit. */
export function partIIIText(paragraphs: readonly string[]): string | Unsupported | undefined {
  const rows = paragraphs.flatMap((paragraph) =>
    wrapRows(paragraph, () => PART_III_ROW_CHARACTERS),
  );
  if (rows.length === 0) return undefined;
  if (rows.length > PART_III_ROWS) {
    return unsupported(
      `Part III needs ${rows.length} rows and the form has ${PART_III_ROWS}; the engine writes no continuation sheet.`,
    );
  }
  return rows.join("\n");
}

/* Line 2: the box of each kind of entity (face-part-i::b02). */
export const ENTITY_BOX: Record<InconsistentEntityType, string> = {
  s_corporation: "0.line.2a_s_corporation",
  estate: "0.line.2b_estate",
  trust: "0.line.2c_trust",
  remic: "0.line.2d_remic",
  bba_partnership: "0.line.2e_bba_partnership",
};
