/*
 * Form 8275-R rules: each content line prints a stated answer of this copy's
 * regulation disclosure (facts/kinds/regulationDisclosure.ts), and column (f)
 * reads the engine line an item names (amount.ts). The layout of Parts I, II
 * and IV is in lines.ts.
 */

import { defineForm, type FormAccessor, type FormSpec } from "../../defineForm.js";
import type { RegulationDisclosureAnswers, RegulationDisclosureItem } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { isGap, itemAmount } from "./amount.js";
import type { Form8275RFilingInfo } from "./filingInfo.js";
import {
  PART_IV_ROWS,
  PRINTED_LINES,
  dateBoxes,
  entityNameAndAddress,
  layOut,
  type LayoutItem,
  type PrintedLine,
} from "./lines.js";
import type { Form8275R } from "./types.js";

type Bindings = FormSpec<Form8275R, Form8275RFilingInfo>["bindings"];
type Accessor = FormAccessor<Form8275R>;
type Answer<T> = (form: Accessor, info: Form8275RFilingInfo) => T | Unsupported | undefined;

/* The disclosure this copy prints; undefined on a copy with none. */
const disclosureOf = (info: Form8275RFilingInfo): RegulationDisclosureAnswers | undefined =>
  info.form8275RDisclosures?.[info.form8275RCopyIndex ?? 0]?.value;

/* A content line of this copy: a gap when the decision files the form with no disclosure. */
function content<T>(
  pick: (
    value: RegulationDisclosureAnswers,
    form: Accessor,
    info: Form8275RFilingInfo,
  ) => T | Unsupported | undefined,
): Answer<T> {
  return (form, info) => {
    if (info.form8275RGap) return unsupported(info.form8275RGap);
    const value = disclosureOf(info);
    return value === undefined ? undefined : pick(value, form, info);
  };
}

/* Whether a form is on this return, for a line that column (f) names. */
const filesOf = (info: Form8275RFilingInfo) => (formId: string) =>
  info.mustFile?.[formId]?.value === true;

const PASS_THROUGH = "pass-through";
const PASS_THROUGH_LABEL = "Pass-through item: ";

/*
 * Column (b): "Identify the item by name. If any item you disclose is from a
 * pass-through entity, you must identify the item as such"
 * (irs-8275r-inst-2025::sec::part-i::b01). On a copy with Part III every item
 * is from the entity, so a name that does not say so takes the label; a name
 * too long for the box continues in Part IV (lines.ts).
 */
function columnBName(
  item: Partial<RegulationDisclosureItem>,
  value: RegulationDisclosureAnswers,
): string | undefined {
  const name = item.itemName;
  if (name === undefined || value.passThroughEntity === undefined) return name;
  return name.toLowerCase().includes(PASS_THROUGH) ? name : `${PASS_THROUGH_LABEL}${name}`;
}

const layoutItem = (
  item: Partial<RegulationDisclosureItem>,
  value: RegulationDisclosureAnswers,
  amount?: number,
): LayoutItem => ({
  regulationSection: item.regulationSection,
  itemName: columnBName(item, value),
  description: item.description,
  formOrSchedule: item.formOrSchedule,
  lineNumber: item.lineNumber,
  explanation: item.explanation,
  amount,
});

/* Line `line` (1 to 6) of Parts I and II; undefined past the last item. */
const printedLine = (value: RegulationDisclosureAnswers, line: number): PrintedLine | undefined =>
  layOut(value.items.map((item) => layoutItem(item, value))).lines[line - 1];

/* A text box of line `line`: blank past the last item. */
const lineText = (
  line: number,
  pick: (printed: PrintedLine) => string | undefined,
): Answer<string> =>
  content((value) => {
    const printed = printedLine(value, line);
    return printed === undefined ? undefined : pick(printed);
  });

function partILine(line: number): Record<string, Answer<unknown>> {
  const prefix = `0.part1.${line}_`;
  return {
    [`${prefix}regulation_section_col_a`]: lineText(line, (printed) => printed.columnA),
    [`${prefix}item_or_group_col_b`]: lineText(line, (printed) => printed.columnB),
    [`${prefix}detailed_description_col_c`]: lineText(line, (printed) => printed.columnC[0]),
    [`${prefix}description_continued_col_c`]: lineText(line, (printed) => printed.columnC[1]),
    [`${prefix}form_or_schedule_col_d`]: lineText(line, (printed) => printed.columnD),
    [`${prefix}line_no_col_e`]: lineText(line, (printed) => printed.columnE),
    // Column (f): "the amount of the item(s)" (part-i::b02), stated or read (amount.ts).
    [`${prefix}amount_col_f`]: content((value, form, info) => {
      const item = value.items[line - 1];
      return item === undefined ? undefined : itemAmount(form, item, filesOf(info));
    }),
  };
}

/* Part II line `line`: the explanation of the same item, over three rows. */
function partIILine(line: number): Record<string, Answer<unknown>> {
  const prefix = `0.part2.${line}_`;
  const row = (index: number) => lineText(line, (printed) => printed.explanation[index]);
  return {
    [`${prefix}detailed_explanation`]: row(0),
    [`${prefix}explanation_continued_2`]: row(1),
    [`${prefix}explanation_continued_3`]: row(2),
  };
}

/*
 * Part IV row `row` (1 to 28): what lines 1 to 6 cannot hold, then the items
 * past line 6 with their amounts. Text that needs more than 28 rows makes every
 * row a gap: the engine writes no continuation sheet (QUESTIONS.md item 2).
 */
const partIVRow = (row: number): Answer<string> =>
  content((value, form, info) => {
    const items: LayoutItem[] = [];
    for (const [index, item] of value.items.entries()) {
      const amount = index < PRINTED_LINES ? undefined : itemAmount(form, item, filesOf(info));
      if (isGap(amount)) return amount;
      items.push(layoutItem(item, value, amount));
    }
    const partIV = layOut(items).partIV;
    if (partIV.kind === "overflow") {
      return unsupported(
        `Part IV needs ${partIV.rowsNeeded} rows and the form has ${PART_IV_ROWS}; the engine writes no continuation sheet.`,
      );
    }
    return partIV.rows[row - 1];
  });

const entity = (
  pick: (
    entity: NonNullable<RegulationDisclosureAnswers["passThroughEntity"]>,
  ) => string | undefined,
): Answer<string> =>
  content((value) => (value.passThroughEntity ? pick(value.passThroughEntity) : undefined));

/* Part III line 3: one box of a date; blank until the date is stated. */
const dateBox = (
  which: "taxYearBegin" | "taxYearEnd",
  part: "month" | "day" | "year",
): Answer<string> =>
  entity((answers) => {
    const date = answers[which];
    return date === undefined ? undefined : dateBoxes(date)[part];
  });

/* Part III: "Complete this part only if you are making adequate disclosure for a pass-through item" (face-part-iii::b01). */
function partIIIBindings(): Record<string, Answer<unknown>> {
  return {
    "0.part3.1_entity_name_address_zip": entity((answers) =>
      answers.name && answers.address
        ? entityNameAndAddress(answers.name, answers.address)
        : undefined,
    ),
    "0.part3.2_entity_identifying_number": entity((answers) => answers.identifyingNumber),
    "0.part3.3_entity_tax_year_begin_month": dateBox("taxYearBegin", "month"),
    "0.part3.3_entity_tax_year_begin_day": dateBox("taxYearBegin", "day"),
    "0.part3.3_entity_tax_year_begin_year": dateBox("taxYearBegin", "year"),
    "0.part3.3_entity_tax_year_end_month": dateBox("taxYearEnd", "month"),
    "0.part3.3_entity_tax_year_end_day": dateBox("taxYearEnd", "day"),
    "0.part3.3_entity_tax_year_end_year": dateBox("taxYearEnd", "year"),
    // "If the pass-through entity filed its return electronically using e-file, enter 'e-file'" (line-4::b01): stated.
    "0.part3.4_entity_irs_service_center": entity((answers) => answers.serviceCenter),
  };
}

function headerBindings(): Record<string, Answer<unknown>> {
  return {
    "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
    // A joint return shows the SSN listed first on Form 1040, the taxpayer's.
    "0.header.identifying_number": (_, info) => info.taxpayerSSN,
    // "If Form 8275-R relates to an information return for a foreign entity (for example, Form 5471)" (face-header::b01).
    "0.header.foreign_entity_name": content((value) => value.foreignEntity?.name),
    "0.header.foreign_entity_ein": content((value) => value.foreignEntity?.ein),
    // "the same reference ID number for the foreign entity that is entered on the information return" (specific-instructions::b01).
    "0.header.foreign_entity_reference_id": content((value) => value.foreignEntity?.referenceId),
  };
}

const lineNumbers = Array.from({ length: PRINTED_LINES }, (_, index) => index + 1);
const partIVRows = Array.from({ length: PART_IV_ROWS }, (_, index) => index + 1);

export function register(): void {
  defineForm<Form8275R, Form8275RFilingInfo>("form-8275-r", {
    bindings: {
      // Lines and rows are built in loops, so the records' keys are strings.
      ...(headerBindings() as Bindings),
      ...(Object.assign({}, ...lineNumbers.map(partILine)) as Bindings),
      ...(Object.assign({}, ...lineNumbers.map(partIILine)) as Bindings),
      ...(partIIIBindings() as Bindings),
      ...(Object.fromEntries(
        partIVRows.map((row) => [`1.part4.explanations_row${row}`, partIVRow(row)]),
      ) as Bindings),
    },

    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
