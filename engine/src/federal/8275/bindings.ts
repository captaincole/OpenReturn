/*
 * Form 8275 rules: each content line prints a stated answer of this copy's
 * disclosure statement (facts/kinds/disclosureStatement.ts), and column (f)
 * reads the return's line when the item names one. The layout of Parts I, II
 * and IV is in lines.ts.
 */

import { defineForm, readIfPrinted, type FormAccessor, type FormSpec } from "../../defineForm.js";
import type { DisclosureStatementFact, ParsedDisclosureStatement } from "../../facts/index.js";
import { datePartsOf, nineDigitsOf } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { EIN, SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8275FilingInfo } from "./filingInfo.js";
import {
  E_FILE,
  PART_II_ROWS,
  PART_IV_ROWS,
  PRINTED_LINES,
  columnCOf,
  dateBoxesOf,
  partIIRowOf,
  partIVOf,
  shortColumnOf,
  type DateBoxes,
  type Item,
  type ShortColumn,
} from "./lines.js";
import type { Form8275 } from "./types.js";

type Bindings = FormSpec<Form8275, Form8275FilingInfo>["bindings"];
type Accessor = FormAccessor<Form8275>;
type Answer<T> = (form: Accessor, info: Form8275FilingInfo) => T | Unsupported | undefined;

/* The statement this copy prints; undefined on a copy with none. */
const statementOf = (info: Form8275FilingInfo): DisclosureStatementFact | undefined =>
  info.form8275Statements?.[info.form8275CopyIndex ?? 0];

/* A line of this copy's statement: a gap when the decision files the form with no statement. */
function answer<T>(
  pick: (value: ParsedDisclosureStatement, form: Accessor) => T | Unsupported | undefined,
): Answer<T> {
  return (form, info) => {
    if (info.form8275Gap) return unsupported(info.form8275Gap);
    const statement = statementOf(info);
    return statement === undefined ? undefined : pick(statement.value, form);
  };
}

/* Printed line `line` (1 to 6) of Parts I and II: the statement's item in that place. */
const itemAt = (value: ParsedDisclosureStatement, line: number): Item | undefined =>
  value.items[line - 1];

/*
 * Column (f): "the amount of the item(s)" (irs-8275-inst-2025::sec::part-i::b01).
 * An item that names a line of the return reads it, so the amount has one
 * source; a line that holds no amount is a gap, since the item says it is there.
 */
export function amountOf(
  form: Accessor,
  item: Item,
  line: number,
): number | Unsupported | undefined {
  if (item.amountField !== undefined) {
    // The taxpayer names the line, so the id can be one that no form has: it reads as a blank.
    const read = readIfPrinted(form, item.amountField);
    return typeof read === "number"
      ? read
      : unsupported(
          `Form 8275 line ${line} names ${item.amountField} as its amount, and that line holds no amount on this return.`,
        );
  }
  return item.amount === undefined ? undefined : roundDollars(item.amount);
}

const LINES = Array.from({ length: PRINTED_LINES }, (_, index) => index + 1);

const SHORT_COLUMN_FIELDS: Array<[ShortColumn, string]> = [
  ["a", "rev_rul_rev_proc_col_a"],
  ["b", "item_or_group_col_b"],
  ["d", "form_or_schedule_col_d"],
  ["e", "line_no_col_e"],
];

function partILineBindings(line: number): Record<string, Answer<unknown>> {
  const at = (pick: (item: Item, form: Accessor) => unknown) =>
    answer<unknown>((value, form) => {
      const item = itemAt(value, line);
      return item === undefined ? undefined : pick(item, form);
    });
  const shortColumns = SHORT_COLUMN_FIELDS.map(([column, name]) => [
    `0.part1.${line}_${name}`,
    at((item) => shortColumnOf(item, column)),
  ]);
  return {
    ...Object.fromEntries(shortColumns),
    [`0.part1.${line}_detailed_description_col_c`]: at((item) => columnCOf(item)),
    [`0.part1.${line}_amount_col_f`]: at((item, form) => amountOf(form, item, line)),
  };
}

function partIIBindings(): Record<string, Answer<unknown>> {
  const rows = Array.from({ length: PART_II_ROWS }, (_, index) => index + 1);
  const entries = LINES.flatMap((line) =>
    rows.map((row) => [
      `0.part2.${line}_detailed_explanation_row${row}`,
      answer((value) => {
        const item = itemAt(value, line);
        return item === undefined ? undefined : partIIRowOf(item, row);
      }),
    ]),
  );
  return Object.fromEntries(entries);
}

/*
 * Part IV row `row` (1 to 27). An item after line 6 prints here with its
 * amount, so a gap in that amount makes the rows a gap. Text that needs more
 * than 27 rows makes every row a gap: the engine writes no continuation sheet
 * (specific-instructions::b01; QUESTIONS.md item 14). The rows wait while an
 * answer of the statement is missing.
 */
function partIVRow(row: number): Answer<string> {
  return (form, info) => {
    if (info.form8275Gap) return unsupported(info.form8275Gap);
    const statement = statementOf(info);
    if (statement === undefined || statement.missing.length > 0) return undefined;
    const items = statement.value.items;
    const amounts: number[] = [];
    for (const [index, item] of items.entries()) {
      const amount = index < PRINTED_LINES ? 0 : amountOf(form, item, index + 1);
      if (typeof amount !== "number") return amount;
      amounts.push(amount);
    }
    const partIV = partIVOf(items, amounts);
    if (partIV.kind === "overflow") {
      return unsupported(
        `Part IV needs ${partIV.rowsNeeded} rows and the form has ${PART_IV_ROWS}; the engine writes no continuation sheet.`,
      );
    }
    return partIV.rows[row - 1];
  };
}

function partIVBindings(): Record<string, Answer<string>> {
  const rows = Array.from({ length: PART_IV_ROWS }, (_, index) => index + 1);
  return Object.fromEntries(rows.map((row) => [`1.part4.explanations_row${row}`, partIVRow(row)]));
}

/* Part III line 3: one box of the entity's tax year, beginning or ending. */
const yearBox = (end: boolean, box: keyof DateBoxes): Answer<string> =>
  answer((value) => {
    const entity = value.passThroughEntity;
    const date = end ? entity?.taxYearEnd : entity?.taxYearBegin;
    return dateBoxesOf(datePartsOf(date))?.[box];
  });

/* Part III: "Complete this part only if you are making adequate disclosure for a pass-through item" (face-part-iii::b01). */
function partIIIBindings(): Record<string, Answer<unknown>> {
  return {
    "0.part3.1_pass_through_entity_name_address": answer(
      (value) => value.passThroughEntity?.nameAndAddress,
    ),
    "0.part3.2_pass_through_entity_id": answer((value) =>
      nineDigitsOf(value.passThroughEntity?.identifyingNumber),
    ),
    "0.part3.3_tax_year_begin_month": yearBox(false, "month"),
    "0.part3.3_tax_year_begin_day": yearBox(false, "day"),
    "0.part3.3_tax_year_begin_year": yearBox(false, "year"),
    "0.part3.3_tax_year_end_month": yearBox(true, "month"),
    "0.part3.3_tax_year_end_day": yearBox(true, "day"),
    "0.part3.3_tax_year_end_year": yearBox(true, "year"),
    "0.part3.4_pass_through_irs_center": answer((value) => {
      const entity = value.passThroughEntity;
      return entity?.efiled === true ? E_FILE : entity?.irsCenter;
    }),
  };
}

function headerBindings(): Record<string, Answer<unknown>> {
  const files = (info: Form8275FilingInfo) =>
    info.form8275Gap !== undefined || statementOf(info) !== undefined;
  return {
    "0.header.taxpayer_name": (_, info) => (files(info) ? namesOnReturn(info) : undefined),
    // The return's first number: the taxpayer's SSN, also on a joint return.
    "0.header.identifying_number": (_, info) => (files(info) ? info.taxpayerSSN : undefined),
    // "If Form 8275 relates to an information return for a foreign entity" (face-header::b01).
    "0.header.foreign_entity_name": answer((value) => value.foreignEntity?.name),
    "0.header.foreign_entity_ein": answer((value) => nineDigitsOf(value.foreignEntity?.ein)),
    // "the same reference ID number ... that is entered on the information return" (specific-instructions::b01).
    "0.header.foreign_entity_reference_id": answer((value) => value.foreignEntity?.referenceId),
  };
}

const formatEin = (value: unknown): string => EIN.format(value as Parameters<typeof EIN.format>[0]);

export function register(): void {
  defineForm<Form8275, Form8275FilingInfo>("form-8275", {
    bindings: {
      // The rows are built in loops, so the records' keys are strings.
      ...(headerBindings() as Bindings),
      ...(Object.assign({}, ...LINES.map(partILineBindings)) as Bindings),
      ...(partIIBindings() as Bindings),
      ...(partIIIBindings() as Bindings),
      ...(partIVBindings() as Bindings),
    },

    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
      "0.header.foreign_entity_ein": formatEin,
      "0.part3.2_pass_through_entity_id": formatEin,
    },
  });
}
