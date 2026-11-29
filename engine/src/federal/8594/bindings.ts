/*
 * Form 8594, one copy per acquisition fact. An original statement fills Parts
 * I and II; a supplemental statement fills Parts I and III
 * (irs-8594-inst-2025::sec::specific-instructions::b01). The arithmetic is in
 * lines.ts, the reading of the facts in figures.ts.
 * MANUAL EDIT: hand-written.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { formatDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { ISODate, SSN, isoDate } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8594Statement } from "./figures.js";
import type { Form8594FilingInfo } from "./filingInfo.js";
import {
  FORM_ROWS,
  REASON_ROWS,
  type FormRow,
  type OriginalStatementLines,
  type SupplementalStatementLines,
} from "./lines.js";
import type { Form8594 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form8594]: BindingFn<Form8594, Form8594FilingInfo, K> }>;
type AnyBinding = (form: unknown, info: Form8594FilingInfo) => unknown;

/* The face of line 6: "If 'Yes,' attach a statement that specifies (a) the type of agreement and (b) the maximum amount of consideration" (irs-8594-face-2025::sec::face-part-ii::b01). */
const LINE_6_STATEMENT =
  "Line 6 is Yes: the form asks for an attached statement of the type of agreement and its maximum consideration (irs-8594-inst-2025::sec::line-6::b01), and the engine writes no attached statement.";
const MORE_REASON_ROWS =
  "The reasons fill more than the 18 rows of line 9; the rest goes on an attached sheet, and the engine writes no attached sheet.";

/* Line 4 and line 8 field ids name the rows in lower case: class_i … class_vi_vii. */
const ROW_IDS: Record<FormRow, string> = {
  I: "class_i",
  II: "class_ii",
  III: "class_iii",
  IV: "class_iv",
  V: "class_v",
  VI_VII: "class_vi_vii",
};

/* The statement this copy prints. */
function statementOf(info: Form8594FilingInfo): Form8594Statement | undefined {
  return info.form8594Statements?.[info.form8594CopyIndex ?? 0];
}

/* Part I and the header: the form-wide gap, else the fact's own answer. */
function partI(read: (statement: Form8594Statement) => unknown): AnyBinding {
  return (_, info) => {
    if (info.form8594Gap) return unsupported(info.form8594Gap);
    const statement = statementOf(info);
    return statement === undefined ? undefined : read(statement);
  };
}

/* Part II: blank on a supplemental statement; the statement's gap on an original one. */
function partII(
  read: (lines: OriginalStatementLines, statement: Form8594Statement) => unknown,
): AnyBinding {
  return partI((statement) => {
    if (statement.fact.supplemental !== undefined) return undefined;
    if (statement.gap !== undefined) return unsupported(statement.gap);
    return statement.original === undefined ? undefined : read(statement.original, statement);
  });
}

/* Lines 5 and 6, the parties' answers: on an original statement only, whatever line 4 holds. */
function partIIAnswer(read: (fact: Form8594Statement["fact"]) => unknown): AnyBinding {
  return partI((statement) =>
    statement.fact.supplemental === undefined ? read(statement.fact) : undefined,
  );
}

/* Part III: blank on an original statement; the statement's gap on a supplemental one. */
function partIII(
  read: (lines: SupplementalStatementLines, statement: Form8594Statement) => unknown,
): AnyBinding {
  return partI((statement) => {
    if (statement.fact.supplemental === undefined) return undefined;
    if (statement.gap !== undefined) return unsupported(statement.gap);
    return statement.supplemental === undefined
      ? undefined
      : read(statement.supplemental, statement);
  });
}

const yes = (answer: boolean | undefined) => (answer === true ? true : undefined);
const no = (answer: boolean | undefined) => (answer === false ? true : undefined);

/* Line 4: each row's fair market value and allocation (irs-8594-inst-2025::sec::line-4::b01). */
function line4Bindings(): Record<string, AnyBinding> {
  const out: Record<string, AnyBinding> = {};
  for (const row of FORM_ROWS) {
    out[`0.line.4_${ROW_IDS[row]}_fmv`] = partII((lines) => lines.fairMarketValue[row]);
    out[`0.line.4_${ROW_IDS[row]}_allocation`] = partII((lines) => lines.allocation[row]);
  }
  out["0.line.4_total_fmv"] = partII((lines) => lines.totalFairMarketValue);
  out["0.line.4_total_allocation"] = partII((lines) => lines.totalAllocation);
  return out;
}

/* Line 8: each row as previously reported, its increase or (decrease), and redetermined (the redetermined column adds the first two). */
function line8Bindings(): Record<string, AnyBinding> {
  const out: Record<string, AnyBinding> = {};
  for (const row of FORM_ROWS) {
    const prefix = `1.line.8_${ROW_IDS[row]}`;
    out[`${prefix}_previously_reported`] = partIII((lines) => lines.previouslyReported[row]);
    out[`${prefix}_increase_decrease`] = partIII((lines) => lines.change[row]);
    out[`${prefix}_redetermined`] = partIII((lines) => lines.redetermined[row]);
  }
  out["1.line.8_total_previously_reported"] = partIII((lines) => lines.totalPreviouslyReported);
  out["1.line.8_total_redetermined"] = partIII((lines) => lines.totalRedetermined);
  return out;
}

/* Line 9: the reason's rows (irs-8594-inst-2025::sec::part-iii-supplemental::b01); the last row is a gap when more is left. */
function line9Bindings(): Record<string, AnyBinding> {
  const out: Record<string, AnyBinding> = {};
  for (let index = 0; index < REASON_ROWS; index++) {
    out[`1.line.9_reason_row_${index + 1}`] = partIII((_, statement) => {
      const rows = statement.reasonRows ?? [];
      if (index === REASON_ROWS - 1 && rows.length > REASON_ROWS)
        return unsupported(MORE_REASON_ROWS);
      return rows[index];
    });
  }
  return out;
}

/* Line 3: the total consideration (line-3::b01); on a supplemental statement, as redetermined (QUESTIONS.md item 4). */
const line3: AnyBinding = partI((statement) => {
  if (statement.gap !== undefined) return unsupported(statement.gap);
  return statement.original?.line3 ?? statement.supplemental?.line3;
});

/* The increase or (decrease) column prints a decrease in parentheses, as the column's heading does. */
function signed(value: number | undefined): string {
  if (value === undefined) return "";
  return value < 0 ? `(${formatDollars(-value)})` : formatDollars(value);
}

const signedFormatters = Object.fromEntries(
  FORM_ROWS.map((row) => [`1.line.8_${ROW_IDS[row]}_increase_decrease`, signed]),
);

const lineBindings = {
  "0.header.taxpayer_name": (_: unknown, info: Form8594FilingInfo) => namesOnReturn(info),
  "0.header.identifying_number": (_: unknown, info: Form8594FilingInfo) => info.taxpayerSSN,
  // The header boxes (specific-instructions::b01): "check the box for Purchaser or Seller".
  "0.header.filer_is_purchaser": partI(
    (statement) => statement.fact.role === "purchaser" || undefined,
  ),
  "0.header.filer_is_seller": partI((statement) => statement.fact.role === "seller" || undefined),
  // Line 1 (line-1::b01): the other party's name, TIN and address.
  "0.line.1_other_party_name": partI((statement) => statement.fact.otherParty.name),
  "0.line.1_other_party_identifying_number": partI(
    (statement) => statement.fact.otherParty.identifyingNumber,
  ),
  "0.line.1_other_party_address": partI((statement) => statement.fact.otherParty.address),
  "0.line.1_other_party_city_state_zip": partI(
    (statement) => statement.fact.otherParty.cityStateZip,
  ),
  // Line 2 (line-2::b01): the date of the sale.
  "0.line.2_date_of_sale": partI((statement) =>
    ISODate.usSlash(isoDate(statement.fact.dateOfSale)),
  ),
  "0.line.3_total_sales_price": line3,
  ...line4Bindings(),
  // Line 5: the second question is answered only after a Yes to the first.
  "0.line.5_allocation_in_written_contract_yes": partIIAnswer((fact) =>
    yes(fact.allocationInWrittenDocument),
  ),
  "0.line.5_allocation_in_written_contract_no": partIIAnswer((fact) =>
    no(fact.allocationInWrittenDocument),
  ),
  "0.line.5_fmv_agreed_in_contract_yes": partIIAnswer((fact) =>
    fact.allocationInWrittenDocument ? yes(fact.fairMarketValuesAgreed) : undefined,
  ),
  "0.line.5_fmv_agreed_in_contract_no": partIIAnswer((fact) =>
    fact.allocationInWrittenDocument ? no(fact.fairMarketValuesAgreed) : undefined,
  ),
  // Line 6 (line-6::b01): completed by the purchaser and the seller.
  "0.line.6_license_covenant_or_agreement_yes": partIIAnswer((fact) =>
    fact.licenseOrAgreementWithSeller ? unsupported(LINE_6_STATEMENT) : undefined,
  ),
  "0.line.6_license_covenant_or_agreement_no": partIIAnswer((fact) =>
    no(fact.licenseOrAgreementWithSeller),
  ),
  // Line 7 (part-iii-supplemental::b01): "For example, enter '2021 Form 1040.'"
  "1.line.7_original_tax_year_and_form": partIII(
    (_, statement) => statement.fact.supplemental?.originalReturns,
  ),
  ...line8Bindings(),
  ...line9Bindings(),
};

export function register(): void {
  defineForm<Form8594, Form8594FilingInfo>("form-8594", {
    bindings: lineBindings as Bindings,
    formatters: {
      // The SSN widget (text, maxLength 11) keeps the dashes.
      "0.header.identifying_number": (value) =>
        SSN.format(value as unknown as Parameters<typeof SSN.format>[0]),
      ...signedFormatters,
    } as Partial<{ [K in keyof Form8594]: (value: unknown) => string }>,
  });
}
