/*
 * Form 5713 Part I and Part II: the Yes/No questions of lines 8 to 13a and the
 * tables of lines 8, 9, 10 and 13b. The rows come from lines.ts; a table with
 * more rows than it prints is a named gap on its "more space" box.
 */

import {
  BOYCOTT_COOPERATION_CODES,
  controlledCorporationCooperated,
  type BoycottTable,
} from "../../facts/kinds/internationalBoycott.js";
import { unsupported } from "../../types.js";
import { reported, rowIdentifyingNumber, yesNo, type Rule } from "./answers.js";
import type { Form5713Report } from "./filingInfo.js";
import {
  LINE_13A_PARTS,
  LINE_13B_ROWS,
  TABLE_ROWS,
  anyAgreement,
  anyRequest,
  line13a,
  type OperationRow,
  type RequestRow,
  type RowActivity,
} from "./lines.js";

const ROW_LETTERS = "abcdefghijklmnop".split("");

/* The face of lines 8, 9, 10 (irs-5713-face-2025::sec::face-part-i::b01, b02) and 13b (face-part-ii::b02). */
const MORE_ROWS = (line: string, rows: number, printed: number) =>
  `Line ${line} has ${rows} rows and the table prints ${printed}: "If more space is needed, attach additional sheets using the exact format and check this box" (irs-5713-face-2025), and the engine writes no attached sheet.`;

/* Each Part I table: the line, its rows in the report, and the field id prefix of a row. */
const PART_I_TABLES: ReadonlyArray<{
  table: BoycottTable;
  line: string;
  rows: (report: Form5713Report) => OperationRow[];
  question: string;
  moreSpace: string;
  rowPrefix: (letter: string) => string;
}> = [
  {
    table: "listed_israel",
    line: "8",
    rows: (report) => report.line8Rows,
    question: "1.part1.8_boycott_of_israel",
    moreSpace: "1.part1.8_more_space_attached",
    rowPrefix: (letter) => `1.part1.${letter}`,
  },
  {
    table: "nonlisted_israel",
    line: "9",
    rows: (report) => report.line9Rows,
    question: "2.part1.9_nonlisted_boycott_ops",
    moreSpace: "2.part1.9_more_space_attached",
    rowPrefix: (letter) => `2.part1.9_${letter}`,
  },
  {
    table: "other_boycott",
    line: "10",
    rows: (report) => report.line10Rows,
    question: "2.part1.10_other_boycott_ops",
    moreSpace: "2.part1.10_more_space_attached",
    rowPrefix: (letter) => `2.part1.10_${letter}`,
  },
];

/* The "more space" box: a gap when the rows do not fit, else blank. */
function moreSpace(
  line: string,
  rows: (report: Form5713Report) => unknown[],
  printed: number,
): Rule {
  return reported((report) => {
    const count = rows(report).length;
    return count > printed ? unsupported(MORE_ROWS(line, count, printed)) : undefined;
  });
}

/*
 * Columns (1) to (5), the same in every table (irs-5713-inst-2025::sec::line-8::b01,
 * b02; line-13b::b01). Column (5) is for an IC-DISC ("IC-DISCs, enter the
 * product code"), and the filer is an individual, so it stays blank.
 */
function activityColumns<Row extends RowActivity>(
  prefix: string,
  row: (report: Form5713Report) => Row | undefined,
): Record<string, Rule> {
  const read = (pick: (each: Row, info: Parameters<Rule>[1]) => unknown): Rule =>
    reported((report, info) => {
      const each = row(report);
      return each === undefined ? undefined : pick(each, info);
    });
  return {
    [`${prefix}_col_1`]: read((each) => each.country),
    [`${prefix}_col_2`]: read((each, info) => rowIdentifyingNumber(info, each)),
    [`${prefix}_col_3`]: read((each) => each.activityCode),
    [`${prefix}_col_4`]: read((each) => each.activityDescription),
    [`${prefix}_col_5`]: () => undefined,
  };
}

/* Lines 8, 9 and 10: "If 'Yes,' complete the following table" (irs-5713-face-2025). */
export function partIBindings(): Record<string, Rule> {
  const out: Record<string, Rule> = {};
  for (const each of PART_I_TABLES) {
    const printed = TABLE_ROWS[each.table];
    out[each.question] = reported((report) => yesNo(each.line, each.rows(report).length > 0));
    out[each.moreSpace] = moreSpace(each.line, each.rows, printed);
    ROW_LETTERS.slice(0, printed).forEach((letter, index) => {
      Object.assign(
        out,
        activityColumns(each.rowPrefix(letter), (report) => each.rows(report)[index]),
      );
    });
  }
  // Lines 11 and 12 read the line 13b rows: a request received, an agreement made (lines.ts).
  out["2.part1.11_requested_to_participate"] = reported((report) =>
    yesNo("11", anyRequest(report.line13bRows)),
  );
  /*
   * DECISION (2026-12-11, by the author, 5713-2): line 12 is Yes when line 7e
   * says a corporation the filer controls took part in a boycott, with no
   * agreement of the filer's own. The statute: "participation in or
   * cooperation with an international boycott by such corporation shall be
   * presumed to be such participation or cooperation by such person"
   * (usc-26-2025::sec::s999::e). The form asks only "did that corporation
   * participate in or cooperate with an international boycott"
   * (irs-5713-face-2025::sec::face-header::b04) and gives no line or statement
   * to rebut the presumption. The engine applies the presumption and records
   * no rebuttal, so the filer loses the same benefits as with an agreement of
   * the filer's own (participatesInBoycott, facts/kinds/internationalBoycott.ts).
   */
  out["2.part1.12_participated_in_boycott"] = reported((report) =>
    anyAgreement(report.line13bRows) || controlledCorporationCooperated(report.value)
      ? true
      : yesNo("12", false),
  );
  return out;
}

/*
 * DECISION (2026-11-29, by the author, 5713-1): line 13a is No, not blank, when
 * lines 11 and 12 are both No. The Part II instructions: "If no requests were
 * received and no agreements were entered into or in effect, enter 'No'"
 * (irs-5713-inst-2025::sec::part-ii::b01). The face: "If the answer to either
 * question 11 or 12 is 'Yes,' you must complete the rest of Form 5713"
 * (irs-5713-face-2025::sec::face-part-i::b03). The engine follows the
 * instruction: it names this very case, and a No on line 13a also meets the
 * face's note, which requires Part II after a Yes and forbids it nowhere. So
 * each line 13a box is No, which the PDF cannot print (NO_BOX), and the line
 * 13b table has no rows.
 */
const partII = (read: (rows: RequestRow[]) => unknown): Rule =>
  reported((report) => read(report.line13bRows));

/* Line 13b columns (6) to (9): the totals, and the type's code only beside a total above 0. */
function countColumns(prefix: string, index: number): Record<string, Rule> {
  const read = (pick: (row: RequestRow) => unknown): Rule =>
    partII((rows) => (rows[index] === undefined ? undefined : pick(rows[index])));
  return {
    [`${prefix}_col_6`]: read((row) => row.requests),
    [`${prefix}_col_7`]: read((row) => (row.requests > 0 ? row.code : undefined)),
    [`${prefix}_col_8`]: read((row) => row.agreements),
    [`${prefix}_col_9`]: read((row) => (row.agreements > 0 ? row.code : undefined)),
  };
}

/* Part II: line 13a's Requests and Agreements questions and the line 13b table. */
export function partIIBindings(): Record<string, Rule> {
  const out: Record<string, Rule> = {};
  for (const code of BOYCOTT_COOPERATION_CODES) {
    const part = LINE_13A_PARTS[code];
    const line = `13a(${part.split("").join(")(")})`;
    out[`3.part2.13a_${part}_requests`] = partII((rows) =>
      yesNo(`${line} Requests`, line13a(rows, code).requested),
    );
    out[`3.part2.13a_${part}_agreements`] = partII((rows) =>
      yesNo(`${line} Agreements`, line13a(rows, code).agreed),
    );
  }
  out["3.part2.13b_more_space_attached"] = moreSpace(
    "13b",
    (report) => report.line13bRows,
    LINE_13B_ROWS,
  );
  ROW_LETTERS.slice(0, LINE_13B_ROWS).forEach((letter, index) => {
    const prefix = `3.part2.13b_${letter}`;
    Object.assign(
      out,
      activityColumns(prefix, (report) => report.line13bRows[index]),
      countColumns(prefix, index),
    );
  });
  return out;
}
