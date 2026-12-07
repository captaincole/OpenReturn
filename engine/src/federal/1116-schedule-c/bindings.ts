/*
 * Schedule C (Form 1116), Foreign Tax Redeterminations: one copy for each
 * category (plan.ts). The rows are data and each part has one function that
 * names its fields, so the 256 fields come from the tables below.
 *
 * MANUAL EDIT: every binding here is written by hand.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import type { ForeignIncomeCategory } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form1116ScheduleCFilingInfo } from "./filingInfo.js";
import type { Subtotal } from "./lines.js";
import {
  isGap,
  type Gap,
  type PartIIIRow,
  type PartIVRow,
  type PartVRow,
  type PayorRow,
  type ScheduleCCopy,
  type YearBlock,
} from "./plan.js";
import type { Form1116ScheduleC } from "./types.js";

type Info = Form1116ScheduleCFilingInfo;
type Value = string | number | boolean | undefined;
type Binding = (form: unknown, info: Info) => Value | Unsupported;

const FORM_ID = "form-1116-schedule-c";
const CALENDAR_YEAR_LAST_TWO_DIGITS = "25";
const YEAR_LETTERS = ["a", "b"] as const;
const PAYOR_NUMBERS = [1, 2, 3] as const;
const CONTEST_NUMBERS = [1, 2, 3, 4, 5] as const;

/*
 * Part III column 5 and Part IV columns 2 and 4 are the earlier year's return
 * figured again: "you must file an amended return for the tax year with respect
 * to which the U.S. tax liability is adjusted" (irs-1116-schc-inst-2025::sec::who-must-file::b01).
 */
const CREDIT_AFTER_GAP =
  "Part III column 5 is the earlier year's foreign tax credit figured again with the redetermined taxes (irs-1116-schc-inst-2025::sec::part-iii::b01): the engine figures only the 2025 return and prepares no amended return.";
const US_TAX_GAP =
  "Part IV is the earlier year's U.S. tax figured again with the redetermined credit, and its difference (irs-1116-schc-inst-2025::sec::part-iv::b01): the engine figures only the 2025 return and prepares no amended return.";

const files = (info: Info) => info.mustFile?.[FORM_ID]?.value === true;
const copyOf = (info: Info): ScheduleCCopy | undefined =>
  info.form1116ScheduleC?.[info.form1116ScheduleCCopyIndex ?? 0];
const yes = (value: boolean) => (value ? true : undefined);
const dollars = (amount: number | undefined) => roundDollars(amount);

/* A field of one part: unsupported when the part is a gap, blank with no copy. */
function partField<P>(
  partOf: (copy: ScheduleCCopy) => P | Gap,
  pick: (part: P) => Value | Unsupported,
): Binding {
  return (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    const part = partOf(copy);
    return isGap(part) ? unsupported(part.gap) : pick(part);
  };
}

const CATEGORY_BOXES: Record<string, ForeignIncomeCategory> = {
  "0.header.box_a_section_951a": "section_951a",
  "0.header.box_b_foreign_branch": "foreign_branch",
  "0.header.box_c_passive": "passive",
  "0.header.box_d_general": "general",
  "0.header.box_e_section_901j": "section_901j",
  "0.header.box_f_treaty_resourced": "treaty_resourced",
  "0.header.box_g_lump_sum": "lump_sum",
};

/* The checkbox and lines h and i (specific-instructions::b01): one box on each schedule. */
function headerBindings(): Record<string, Binding> {
  const countryOf =
    (category: ForeignIncomeCategory): Binding =>
    (_, info) => {
      const copy = copyOf(info);
      return copy?.category === category ? copy.categoryCountry : undefined;
    };
  const boxes = Object.entries(CATEGORY_BOXES).map(([fieldId, category]) => [
    fieldId,
    ((_, info) => yes(copyOf(info)?.category === category)) as Binding,
  ]);
  return {
    "0.header.calendar_year": (_, info) =>
      files(info) ? CALENDAR_YEAR_LAST_TWO_DIGITS : undefined,
    // A calendar-year return leaves the other tax year's spaces blank.
    "0.header.tax_year_beginning": () => undefined,
    "0.header.tax_year_beginning_year": () => undefined,
    "0.header.tax_year_ending": () => undefined,
    "0.header.tax_year_ending_year": () => undefined,
    "0.header.taxpayer_name": (_, info) => (files(info) ? namesOnReturn(info) : undefined),
    "0.header.identifying_number": (_, info) => (files(info) ? info.taxpayerSSN : undefined),
    ...Object.fromEntries(boxes),
    "0.header.h_sanctioned_country_code": countryOf("section_901j"),
    "0.header.i_treaty_country_code": countryOf("treaty_resourced"),
  };
}

/* The columns of a payor row, by the field-name suffix of each part. */
interface PayorColumns {
  id: string;
  prefix: string;
  partOf: (copy: ScheduleCCopy) => YearBlock[] | Gap;
  year: string;
  subtotal: readonly [string, string, string];
  row: Record<string, (row: PayorRow) => Value>;
}

const amount = (pick: (row: NonNullable<PayorRow["amounts"]>) => number) => (row: PayorRow) =>
  row.amounts === undefined ? undefined : pick(row.amounts);

const PART_I: PayorColumns = {
  id: "0.part1",
  prefix: "",
  partOf: (copy) => copy.partI,
  year: "col_1_us_tax_year",
  subtotal: ["col_10_tax_usd", "col_11_payor_tax_reported", "col_12_revised_tax_accrued"],
  row: {
    col_2a_payor_name: (row) => row.payorName,
    col_2b_payor_ein: (row) => row.payorId,
    col_3_country_code: (row) => row.country,
    col_4_date_tax_paid: (row) => row.date,
    col_5_foreign_tax_year: (row) => row.foreignTaxYearEnd,
    col_6_payor_income: amount((each) => each.col6),
    col_7_tax_local_currency: amount((each) => each.col7),
    col_8_tax_functional_currency: amount((each) => each.col8),
    col_9_conversion_rate: (row) => row.rate,
    col_10_tax_usd: amount((each) => each.col10),
    col_11_payor_tax_reported: amount((each) => each.col11),
    col_12_revised_tax_accrued: amount((each) => each.col12),
    col_13_contested_tax_ref_id: (row) => row.contestedTaxReferenceId,
  },
};

const PART_II: PayorColumns = {
  id: "1.part2",
  prefix: "row_",
  partOf: (copy) => copy.partII,
  year: "1_relation_back_year",
  subtotal: [
    "col_10_refund_us_dollars",
    "col_11_tax_reported_original_return",
    "col_12_revised_tax_paid",
  ],
  row: {
    "2a_payor_name": (row) => row.payorName,
    "2b_payor_ein": (row) => row.payorId,
    "3_country_code": (row) => row.country,
    "4_refund_date": (row) => row.date,
    "5_foreign_tax_year": (row) => row.foreignTaxYearEnd,
    "6_payor_income_subject_to_tax": amount((each) => each.col6),
    "7_tax_refunded_local_currency": amount((each) => each.col7),
    "8_refund_functional_currency": amount((each) => each.col8),
    "9_conversion_rate": (row) => row.rate,
    "10_refund_us_dollars": amount((each) => each.col10),
    "11_tax_reported_original_return": amount((each) => each.col11),
    "12_revised_tax_paid": amount((each) => each.col12),
    // "Check the box if the foreign tax redetermination is a result of the ... 2-year rule" (part-ii::b01).
    "13_two_year_rule": (row) => yes(row.twoYearRule),
  },
};

/* Part I or Part II: each relation back year A and B, its payors (1) to (3) and its subtotal. */
function payorBindings(part: PayorColumns): Record<string, Binding> {
  const out: Record<string, Binding> = {};
  YEAR_LETTERS.forEach((letter, yearIndex) => {
    const block = (blocks: YearBlock[]) => blocks[yearIndex];
    const base = `${part.id}.${part.prefix}${letter}`;
    out[`${base}_${part.year}`] = partField(part.partOf, (blocks) => block(blocks)?.yearEnd);
    const [col10, col11, col12] = part.subtotal;
    const subtotal = (pick: (total: Subtotal) => number) =>
      partField(part.partOf, (blocks) => {
        const total = block(blocks)?.subtotal;
        if (total === undefined) return undefined;
        return isGap(total) ? unsupported(total.gap) : pick(total);
      });
    out[`${base}_subtotal_${col10}`] = subtotal((total) => total.col10);
    out[`${base}_subtotal_${col11}`] = subtotal((total) => total.col11);
    out[`${base}_subtotal_${col12}`] = subtotal((total) => total.col12);
    PAYOR_NUMBERS.forEach((number, rowIndex) => {
      for (const [suffix, pick] of Object.entries(part.row)) {
        out[`${base}${number}_${suffix}`] = partField(part.partOf, (blocks) => {
          const row = block(blocks)?.rows[rowIndex];
          if (row === undefined) return undefined;
          return row.gap ? unsupported(row.gap.gap) : pick(row);
        });
      }
    });
  });
  return out;
}

/* Parts III and IV: Part III for relation back years, Part IV for relation back and other affected years. */
function changeBindings(): Record<string, Binding> {
  const out: Record<string, Binding> = {};
  YEAR_LETTERS.forEach((letter, index) => {
    const row = (pick: (each: PartIIIRow) => Value | Unsupported): Binding =>
      partField(
        (copy) => copy.partIII,
        (rows) => (rows[index] === undefined ? undefined : pick(rows[index])),
      );
    const III = `1.part3.row_${letter}`;
    out[`${III}_1_relation_back_year`] = row((each) => each.yearEnd);
    out[`${III}_2_redetermined_foreign_taxes`] = row((each) =>
      isGap(each.redetermined) ? unsupported(each.redetermined.gap) : each.redetermined,
    );
    out[`${III}_3_foreign_taxes_original_return`] = row((each) =>
      dollars(each.original?.foreignTaxesOnOriginalReturn),
    );
    out[`${III}_4_ftc_claimed_original_return`] = row((each) =>
      dollars(each.original?.creditOnOriginalReturn),
    );
    out[`${III}_5_ftc_after_redetermination`] = row(() => unsupported(CREDIT_AFTER_GAP));
    const rowIV = (pick: (each: PartIVRow) => Value | Unsupported): Binding =>
      partField(
        (copy) => copy.partIV,
        (rows) => (rows[index] === undefined ? undefined : pick(rows[index])),
      );
    const IV = `1.part4.row_${letter}`;
    out[`${IV}_1_tax_year`] = rowIV((each) => each.yearEnd);
    out[`${IV}_2_redetermined_us_tax`] = rowIV(() => unsupported(US_TAX_GAP));
    out[`${IV}_3_us_tax_original_return`] = rowIV((each) =>
      dollars(each.original?.usTaxOnOriginalReturn),
    );
    out[`${IV}_4_difference`] = rowIV(() => unsupported(US_TAX_GAP));
  });
  return out;
}

const PART_V_COLUMNS: Record<string, (row: PartVRow) => Value> = {
  relation_back_year: (row) => row.relationBackYearEnd,
  payor_name: (row) => row.payorName,
  reference_id_number: (row) => row.referenceId,
  country_code: (row) => row.country,
  provisional_credit_amount: (row) => row.provisionalCredit,
  // "Check the box in column 6 if the contest is still ongoing and ... in column 7 if the contest was resolved" (part-v::b01).
  contest_ongoing: (row) => yes(!row.resolved),
  contest_resolved: (row) => yes(row.resolved),
  date_contest_resolved: (row) => row.dateResolved,
  tax_refunded: (row) => row.taxRefunded,
  additional_tax_paid: (row) => row.additionalTaxPaid,
};

/* Part V: one row for each contested tax (part-v::b01, b02). */
function contestBindings(): Record<string, Binding> {
  const out: Record<string, Binding> = {};
  CONTEST_NUMBERS.forEach((number, index) => {
    for (const [suffix, pick] of Object.entries(PART_V_COLUMNS)) {
      out[`2.part5.row${number}_${suffix}`] = partField(
        (copy) => copy.partV,
        (rows) => (rows[index] === undefined ? undefined : pick(rows[index])),
      );
    }
  });
  return out;
}

export function register(): void {
  const bindings = {
    ...headerBindings(),
    ...payorBindings(PART_I),
    ...payorBindings(PART_II),
    ...changeBindings(),
    ...contestBindings(),
  };
  defineForm<Form1116ScheduleC, Info>(FORM_ID, {
    bindings: bindings as FormSpec<Form1116ScheduleC, Info>["bindings"],
    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
