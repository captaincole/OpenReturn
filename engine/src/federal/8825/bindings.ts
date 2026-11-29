/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { nineDigitsOf } from "../../facts/index.js";
import { formatDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { EIN } from "../../values.js";
import type { Form8825Figures, Form8825FilingInfo, Form8825Property } from "./filingInfo.js";
import { EXPENSE_LINES, PROPERTIES_PER_PAGE, type ExpenseKey } from "./lines.js";
import type { Form8825 } from "./types.js";

/*
 * MANUAL EDIT: every field. Page 1 (catalog page 0) prints properties A to D and
 * lines 20a to 23 once; each page 2 (catalog page 1) prints four more
 * properties, with the letters the filer writes (irs-8825-inst-2025::sec::general-instructions::b01:
 * "Complete lines 1 through 19 for each property. Complete lines 20a through 23
 * on page 1 only once"). The amounts are in lines.ts; spec.ts adds a page 2
 * copy for each four properties past the eighth.
 */

type Bindings = Partial<{ [K in keyof Form8825]: BindingFn<Form8825, Form8825FilingInfo, K> }>;
type Value = string | number | undefined | Unsupported;
type Fn = (form: unknown, info: Form8825FilingInfo) => Value;

const SLOTS = ["a", "b", "c", "d"] as const;

/* The two pages name some lines differently in the catalog. */
const PAGE_ONE_NAMES: Record<string, string> = {
  "4": "4_auto_and_travel",
  "13": "13_wages_and_salaries",
  "18": "18_total_rental_expenses",
};
const PAGE_TWO_NAMES: Record<string, string> = {
  "4": "4_auto_travel",
  "13": "13_wages_salaries",
  "18": "18_total_expenses",
};
const SHARED_NAMES: Record<string, string> = {
  "2a": "2a_gross_rents",
  "2b": "2b_other_income",
  "2c": "2c_total_rental_income",
  "3": "3_advertising",
  "5": "5_cleaning_maintenance",
  "6": "6_commissions",
  "7": "7_insurance",
  "8": "8_interest",
  "9": "9_legal_professional_fees",
  "10": "10_real_estate_taxes",
  "11": "11_repairs",
  "12": "12_utilities",
  "14": "14_depreciation",
  "17": "17_other_deductions",
  "19": "19_income_loss",
};

/* The form's figures, or the gap that makes every line unsupported. */
const figured =
  (pick: (figures: Form8825Figures, info: Form8825FilingInfo) => Value): Fn =>
  (_, info) => {
    if (info.form8825Gap !== undefined) return unsupported(info.form8825Gap);
    return info.form8825 === undefined ? undefined : pick(info.form8825, info);
  };

/* The property in a slot (0–3) of a page: page 1 holds A–D; copy k's page 2 the 4 after 4 + 4k. */
function propertyAt(
  figures: Form8825Figures,
  info: Form8825FilingInfo,
  page: number,
  slot: number,
): Form8825Property | undefined {
  const pageStart = page === 0 ? 0 : PROPERTIES_PER_PAGE * (1 + (info.form8825CopyIndex ?? 0));
  return figures.properties[pageStart + slot];
}

const inProperty = (page: number, slot: number, pick: (property: Form8825Property) => Value): Fn =>
  figured((figures, info) => {
    const property = propertyAt(figures, info, page, slot);
    return property === undefined ? undefined : pick(property);
  });

/* Line 1, one row: columns (a) to (e) (irs-8825-inst-2025::sec::line-1::b01, ::b02, ::allowable-codes-for-other-information::b01). */
function lineOneRow(page: number, slot: number): Record<string, Fn> {
  const row = `${page}.line.1_property_${SLOTS[slot]}`;
  const fields: Record<string, Fn> = {
    [`${row}_address_col_a`]: inProperty(page, slot, (property) => property.address),
    [`${row}_type_code_col_b`]: inProperty(page, slot, (property) => property.typeText),
    [`${row}_other_info_code_col_c`]: inProperty(page, slot, (property) => property.otherInfoText),
    [`${row}_fair_rental_days_col_d`]: inProperty(
      page,
      slot,
      (property) => property.fairRentalDays,
    ),
    [`${row}_personal_use_days_col_e`]: inProperty(
      page,
      slot,
      (property) => property.personalUseDays,
    ),
  };
  // Page 2 rows and columns carry no printed letter: the filer writes it.
  if (page === 1) {
    fields[`${row}_letter`] = inProperty(page, slot, (property) => property.letter);
    fields[`1.line.properties_header_col_${SLOTS[slot]}`] = inProperty(
      page,
      slot,
      (property) => property.letter,
    );
  }
  return fields;
}

/* Lines 2a to 19 of one property column (face-page-1::b01, ::b02; lines.ts). */
function propertyColumnFields(page: number, slot: number): Record<string, Fn> {
  const names = { ...SHARED_NAMES, ...(page === 0 ? PAGE_ONE_NAMES : PAGE_TWO_NAMES) };
  const id = (line: string) => `${page}.line.${names[line]}_col_${SLOTS[slot]}`;
  const of = (pick: (property: Form8825Property) => Value) => inProperty(page, slot, pick);
  const fields: Record<string, Fn> = {
    [id("2a")]: of((property) => property.column.line2a),
    [id("2b")]: of((property) => property.column.line2b),
    [id("2c")]: of((property) => property.column.line2c),
    [id("18")]: of((property) => property.column.line18),
    [id("19")]: of((property) => property.column.line19),
  };
  for (const { line, key } of EXPENSE_LINES) {
    fields[id(line)] = of((property) => property.column.expenses[key as ExpenseKey]);
  }
  return fields;
}

/* Line 22b, three rows of name and EIN; more sources than rows is a gap. */
function sourceRows(): Record<string, Fn> {
  const fields: Record<string, Fn> = {};
  [0, 1, 2].forEach((index) => {
    const row = `0.line.22b_entity_${index + 1}`;
    const source = (pick: (source: Form8825Figures["sources"][number]) => string): Fn =>
      figured((figures, info) => {
        if (info.form8825SourcesGap !== undefined) return unsupported(info.form8825SourcesGap);
        const entry = figures.sources[index];
        return entry === undefined ? undefined : pick(entry);
      });
    fields[`${row}_name`] = source((entry) => entry.name.trim());
    fields[`${row}_ein`] = source((entry) => nineDigitsOf(entry.ein) ?? "");
  });
  return fields;
}

/* Lines 20a to 23, once, on page 1 (face-page-1::b02, ::b03; lines.ts). */
function totalsFields(): Record<string, Fn> {
  return {
    "0.header.name": figured((figures) => figures.name),
    "0.header.employer_identification_number": figured((figures) => figures.ein),
    "0.line.20a_total_rental_income": figured((figures) => figures.totals.line20a),
    "0.line.20b_total_rental_expenses": figured((figures) => figures.totals.line20b),
    "0.line.21_net_gain_loss_form_4797": figured((figures) => figures.totals.line21),
    "0.line.22a_net_income_from_partnerships_estates_trusts": figured(
      (figures) => figures.totals.line22a,
    ),
    "0.line.23_net_rental_income_loss": figured((figures) => figures.totals.line23),
    ...sourceRows(),
  };
}

function allFields(): Record<string, Fn> {
  const fields: Record<string, Fn> = { ...totalsFields() };
  for (const page of [0, 1]) {
    for (const slot of [0, 1, 2, 3]) {
      Object.assign(fields, lineOneRow(page, slot), propertyColumnFields(page, slot));
    }
  }
  return fields;
}

const formatEin = (value: unknown): string => EIN.format(value as Parameters<typeof EIN.format>[0]);

/* Line 20b's box ends in the form's printed ")": a trailing space keeps the last digit clear of it. */
const beforeClosingParenthesis = (value: unknown): string => `${formatDollars(value as number)} `;

export function register(): void {
  defineForm<Form8825, Form8825FilingInfo>("form-8825", {
    // The fields are built in loops, so the record's keys are strings.
    bindings: allFields() as Bindings,
    formatters: {
      "0.header.employer_identification_number": formatEin,
      "0.line.20b_total_rental_expenses": beforeClosingParenthesis,
      "0.line.22b_entity_1_ein": formatEin,
      "0.line.22b_entity_2_ein": formatEin,
      "0.line.22b_entity_3_ein": formatEin,
    },
  });
}
