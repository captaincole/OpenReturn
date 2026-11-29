/*
 * Form 8082 rules for a notice of inconsistent treatment: Part I from the
 * notice and its K-1, Part II from each item (lines.ts), Part III from the
 * explanations. The administrative adjustment request (box 1(b) and items A
 * to E) is the partnership's own filing, which the engine does not prepare.
 */

import { defineForm, type FormAccessor, type FormSpec } from "../../defineForm.js";
import { datePartsOf, scheduleReceived, type InconsistentItem } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { EIN, SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8082Copy, Form8082FilingInfo } from "./filingInfo.js";
import {
  ENTITY_BOX,
  FIRST_PART_II_LINE,
  PART_II_LINES,
  YOUR_TAX_YEAR_BEGIN,
  YOUR_TAX_YEAR_END,
  amountText,
  columnAOf,
  columnBOf,
  columnC,
  columnD,
  columnE,
  dateBoxesOf,
  itemsOnCopy,
  partIIIParagraphs,
  partIIIText,
  type DateBoxes,
  type NoticeLines,
} from "./lines.js";
import type { Form8082 } from "./types.js";

type Bindings = FormSpec<Form8082, Form8082FilingInfo>["bindings"];
type Accessor = FormAccessor<Form8082>;
type Answer<T> = (form: Accessor, info: Form8082FilingInfo) => T | Unsupported | undefined;

/* The copy this form prints; undefined when no notice files. */
const copyOf = (info: Form8082FilingInfo): Form8082Copy | undefined =>
  info.form8082Copies?.[info.form8082CopyIndex ?? 0];

/* A content line of this copy: a gap when the decision files no notice, or the notice cannot file. */
function answer<T>(pick: (copy: Form8082Copy) => T | Unsupported | undefined): Answer<T> {
  return (_, info) => {
    if (info.form8082Gap) return unsupported(info.form8082Gap);
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    return copy.notice.gap ? unsupported(copy.notice.gap) : pick(copy);
  };
}

const linesOf = (copy: Form8082Copy): NoticeLines => ({
  value: copy.notice.value,
  k1: copy.notice.k1,
  k1Waiting: copy.notice.k1Waiting,
});

function headerBindings(): Record<string, Answer<unknown>> {
  const files = (info: Form8082FilingInfo) =>
    info.form8082Gap !== undefined || copyOf(info) !== undefined;
  return {
    // "Name(s) shown on return" (irs-8082-face-2025::sec::face-header::b01).
    "0.header.taxpayer_name": (_, info) => (files(info) ? namesOnReturn(info) : undefined),
    // The number of the partner, shareholder or beneficiary the K-1 names; the taxpayer's otherwise.
    "0.header.identifying_number": (_, info) => {
      if (!files(info)) return undefined;
      const spouse = copyOf(info)?.notice.spouseOwnsK1 === true;
      return spouse ? info.spouseSSN : info.taxpayerSSN;
    },
  };
}

/* The Yes and No boxes of items A, B, C1, C2 and E (face-part-i::b01, ::b02). */
const AAR_ITEMS = [
  "a_revoke_pr_designate_successor",
  "b_adjustments_result_in_iu",
  "c1_section_6227b2_election",
  "c2_adjustments_not_resulting_iu",
  "e_applying_modifications_to_iu",
];

/*
 * Line 1: box (a), "Notice of inconsistent treatment (go to line 2)"
 * (irs-8082-inst-2025::sec::part-i-general-information::b01). Box (b) and
 * items A to E are a BBA partnership's AAR, filed by its partnership
 * representative (who-must-file::b03): an individual's notice leaves them
 * blank, so they are not gaps.
 */
function lineOneBindings(): Record<string, Answer<unknown>> {
  const blank: Answer<boolean> = () => undefined;
  const aarItems = AAR_ITEMS.flatMap((item) => [`0.line.1b_${item}_yes`, `0.line.1b_${item}_no`]);
  return {
    "0.line.1a_notice_inconsistent_treatment": answer(() => true),
    ...Object.fromEntries(["0.line.1b_bba_aar", ...aarItems].map((field) => [field, blank])),
  };
}

/* Line 6 or 7: one box of a date, beginning or ending. */
const dateBox = (date: (copy: Form8082Copy) => DateBoxes | undefined, box: keyof DateBoxes) =>
  answer((copy) => date(copy)?.[box]);

const DATE_BOXES: Array<keyof DateBoxes> = ["month", "day", "year"];

function dateLineBindings(
  line: string,
  begin: (copy: Form8082Copy) => DateBoxes | undefined,
  end: (copy: Form8082Copy) => DateBoxes | undefined,
): Record<string, Answer<unknown>> {
  return Object.fromEntries(
    DATE_BOXES.flatMap((box) => [
      [`0.line.${line}_begin_${box}`, dateBox(begin, box)],
      [`0.line.${line}_end_${box}`, dateBox(end, box)],
    ]),
  );
}

/* Lines 2 through 7: "Generally, the information for these lines can be found on Schedule K-1" (lines-2-through-6::b01). */
function entityBindings(): Record<string, Answer<unknown>> {
  const entityBoxes = Object.entries(ENTITY_BOX).map(([type, field]) => [
    field,
    answer((copy) =>
      copy.notice.entityType === undefined ? undefined : copy.notice.entityType === type,
    ),
  ]);
  return {
    ...Object.fromEntries(entityBoxes),
    "0.line.3_pass_through_entity_ein": answer((copy) => copy.notice.entityEin),
    "0.line.4_pass_through_entity_name_address": answer(
      (copy) => copy.notice.value.entityNameAndAddress,
    ),
    // An entity that filed no return has no service center.
    "0.line.5_irs_center_entity_filed": answer((copy) =>
      copy.notice.value.k1Status === "return_not_filed" ? undefined : copy.notice.value.irsCenter,
    ),
    ...dateLineBindings(
      "6_entity_tax_year",
      (copy) => dateBoxesOf(datePartsOf(copy.notice.value.entityTaxYearBegin)),
      (copy) => dateBoxesOf(datePartsOf(copy.notice.value.entityTaxYearEnd)),
    ),
    ...dateLineBindings(
      "7_your_tax_year",
      () => YOUR_TAX_YEAR_BEGIN,
      () => YOUR_TAX_YEAR_END,
    ),
  };
}

/* Part II line `line` (8 to 11): the copy's item in that place. */
function partIILineBindings(line: number): Record<string, Answer<unknown>> {
  const at = (pick: (item: Partial<InconsistentItem>, notice: NoticeLines) => unknown) =>
    answer<unknown>((copy) => {
      const item = itemsOnCopy(copy.notice.value.items, copy.firstItem)[line - FIRST_PART_II_LINE];
      return item === undefined ? undefined : pick(item, linesOf(copy));
    });
  return {
    [`0.line.${line}_item_description_col_a`]: at((item) => columnAOf(item)),
    [`0.line.${line}_inconsistency_amount_col_b`]: at(
      (item, notice) => columnBOf(notice, item).amount,
    ),
    [`0.line.${line}_inconsistency_treatment_col_b`]: at(
      (item, notice) => columnBOf(notice, item).treatment,
    ),
    [`0.line.${line}_amount_as_shown_col_c`]: at((item, notice) => columnC(notice, item)),
    [`0.line.${line}_amount_you_report_col_d`]: at((item, notice) => columnD(notice, item)),
    [`0.line.${line}_amount_of_change_col_e`]: at((item, notice) =>
      columnE(columnC(notice, item), columnD(notice, item)),
    ),
  };
}

/*
 * Part III: "Explain in detail the reasons you're reporting an inconsistent
 * or corrected amount or item" (part-iii-explanations::b01). It waits while
 * the entity's status, or an explanation of this copy's items, is not stated.
 */
const partIII: Answer<string> = answer((copy) => {
  const { value, entityType } = copy.notice;
  const items = itemsOnCopy(value.items, copy.firstItem);
  const unexplained = scheduleReceived(value) && items.some((item) => !item.explanation);
  if (value.k1Status === undefined || unexplained) return undefined;
  return partIIIText(partIIIParagraphs(value, entityType, copy.firstItem));
});

const LINES = Array.from({ length: PART_II_LINES }, (_, index) => FIRST_PART_II_LINE + index);

const AMOUNT_FIELDS = LINES.flatMap((line) =>
  ["amount_as_shown_col_c", "amount_you_report_col_d", "amount_of_change_col_e"].map(
    (column) => `0.line.${line}_${column}`,
  ),
);

export function register(): void {
  defineForm<Form8082, Form8082FilingInfo>("form-8082", {
    bindings: {
      // The lines are built in loops, so the records' keys are strings.
      ...(headerBindings() as Bindings),
      ...(lineOneBindings() as Bindings),
      ...(entityBindings() as Bindings),
      ...(Object.assign({}, ...LINES.map(partIILineBindings)) as Bindings),
      "1.part3.explanations": partIII,
    },

    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
      "0.line.3_pass_through_entity_ein": (value) =>
        EIN.format(value as Parameters<typeof EIN.format>[0]),
      ...Object.fromEntries(
        AMOUNT_FIELDS.map((field) => [field, (value: unknown) => amountText(value as number)]),
      ),
    },
  });
}
