/*
 * Form 8883, one copy per section 338 fact. An original statement fills Parts
 * I to V; a supplemental statement fills Parts I to IV and VI
 * (irs-8883-inst-2025::sec::supplemental-form-8883::b01, ::part-vi::b01). The
 * arithmetic is in lines.ts, the reading of the facts in figures.ts.
 * MANUAL EDIT: hand-written.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { formatDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { ISODate, SSN, isoDate } from "../../values.js";
import type { OriginalStatementLines, SupplementalStatementLines } from "../8594/lines.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8883Statement } from "./figures.js";
import type { Form8883FilingInfo } from "./filingInfo.js";
import { FORM_ROWS, REASON_ROWS, type FormRow } from "./lines.js";
import { no, partIVBindings, yes } from "./partIV.js";
import type { Form8883 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form8883]: BindingFn<Form8883, Form8883FilingInfo, K> }>;
type AnyBinding = (form: unknown, info: Form8883FilingInfo) => unknown;
type Fact = Form8883Statement["fact"];

const MORE_REASON_ROWS =
  "The reasons fill more than the 2 rows of line 12; the rest goes on an attached sheet, and the engine writes no attached sheet.";
const SPOUSE_NOT_ON_RETURN =
  "The fact names the spouse as the shareholder, but the return is not a joint return, so the spouse's SSN is not on it.";

/* Line 9 and line 11 field ids name the rows in lower case: class_i … class_vi_vii. */
const ROW_IDS: Record<FormRow, string> = {
  I: "class_i",
  II: "class_ii",
  III: "class_iii",
  IV: "class_iv",
  V: "class_v",
  VI_VII: "class_vi_vii",
};

function statementOf(info: Form8883FilingInfo): Form8883Statement | undefined {
  return info.form8883Statements?.[info.form8883CopyIndex ?? 0];
}

/* Parts I to IV: the form-wide gap, else the statement's own answer. */
function partI(
  read: (statement: Form8883Statement, info: Form8883FilingInfo) => unknown,
): AnyBinding {
  return (_, info) => {
    if (info.form8883Gap) return unsupported(info.form8883Gap);
    const statement = statementOf(info);
    return statement === undefined ? undefined : read(statement, info);
  };
}

/* Part V: blank on a supplemental statement; the statement's gap on an original one. */
function partV(read: (lines: OriginalStatementLines) => unknown): AnyBinding {
  return partI((statement) => {
    if (statement.fact.supplemental !== undefined) return undefined;
    if (statement.gap !== undefined) return unsupported(statement.gap);
    return statement.original === undefined ? undefined : read(statement.original);
  });
}

/* Part VI: blank on an original statement; the statement's gap on a supplemental one. */
function partVI(
  read: (lines: SupplementalStatementLines, statement: Form8883Statement) => unknown,
): AnyBinding {
  return partI((statement) => {
    if (statement.fact.supplemental === undefined) return undefined;
    if (statement.gap !== undefined) return unsupported(statement.gap);
    return statement.supplemental === undefined
      ? undefined
      : read(statement.supplemental, statement);
  });
}

/* Line 9: each row's fair market value and allocation (irs-8883-inst-2025::sec::line-9::b01). */
function line9Bindings(): Record<string, AnyBinding> {
  const out: Record<string, AnyBinding> = {};
  for (const row of FORM_ROWS) {
    out[`1.line.9_${ROW_IDS[row]}_col_a`] = partV((lines) => lines.fairMarketValue[row]);
    out[`1.line.9_${ROW_IDS[row]}_col_b`] = partV((lines) => lines.allocation[row]);
  }
  out["1.line.9_total_col_a"] = partV((lines) => lines.totalFairMarketValue);
  out["1.line.9_total_col_b"] = partV((lines) => lines.totalAllocation);
  return out;
}

/* Line 11: each row as previously reported, its increase or (decrease), and redetermined (the first column plus the second). */
function line11Bindings(): Record<string, AnyBinding> {
  const out: Record<string, AnyBinding> = {};
  for (const row of FORM_ROWS) {
    const prefix = `1.line.11_${ROW_IDS[row]}`;
    out[`${prefix}_col_a`] = partVI((lines) => lines.previouslyReported[row]);
    out[`${prefix}_col_b`] = partVI((lines) => lines.change[row]);
    out[`${prefix}_col_c`] = partVI((lines) => lines.redetermined[row]);
  }
  out["1.line.11_total_col_a"] = partVI((lines) => lines.totalPreviouslyReported);
  out["1.line.11_total_col_c"] = partVI((lines) => lines.totalRedetermined);
  return out;
}

/* Line 12: the reason's rows (::part-vi::b01, "Give the reason(s)"); the last row is a gap when more is left. */
function line12Bindings(): Record<string, AnyBinding> {
  const out: Record<string, AnyBinding> = {};
  for (let index = 0; index < REASON_ROWS; index++) {
    out[`1.line.12_reason_increase_decrease_${index + 1}`] = partVI((_, statement) => {
      const rows = statement.reasonRows ?? [];
      if (index === REASON_ROWS - 1 && rows.length > REASON_ROWS)
        return unsupported(MORE_REASON_ROWS);
      return rows[index];
    });
  }
  return out;
}

/*
 * Line 1b (irs-8883-inst-2025::sec::line-1b::b01): "If the form is filed by an
 * individual U.S. shareholder for a foreign target, enter the shareholder's
 * social security number (SSN)." The shareholder is the taxpayer, or on a joint
 * return the spouse the fact names; blank while a joint return's fact names
 * no one.
 */
function shareholderSSN(fact: Fact, info: Form8883FilingInfo) {
  const joint = info.filingStatus === "married_filing_jointly";
  if (fact.owner === "spouse") return joint ? info.spouseSSN : unsupported(SPOUSE_NOT_ON_RETURN);
  if (joint && fact.owner === undefined) return undefined;
  return info.taxpayerSSN;
}

const usDate = (date: string | undefined) =>
  date === undefined ? undefined : ISODate.usSlash(isoDate(date));

/* Part I to III (::line-1a::b01 to ::line-3c::b01). */
const identifyingBindings: Record<string, AnyBinding> = {
  // Line 1a: "Enter the name as shown on your income tax return."
  "0.line.1a_filer_name": (_, info) => namesOnReturn(info),
  "0.line.1b_filer_identifying_number": partI((statement, info) =>
    shareholderSSN(statement.fact, info),
  ),
  "0.line.1c_old_target": partI(
    (statement) => statement.fact.targetRole === "old_target" || undefined,
  ),
  "0.line.1c_new_target": partI(
    (statement) => statement.fact.targetRole === "new_target" || undefined,
  ),
  "0.line.1d_form_8023_filed_yes": partI((statement) => yes(statement.fact.form8023Filed)),
  "0.line.1d_form_8023_filed_no": partI((statement) => no(statement.fact.form8023Filed)),
  "0.line.1d_form_8023_date_filed": partI((statement) =>
    statement.fact.form8023Filed ? usDate(statement.fact.form8023DateFiled) : undefined,
  ),
  "0.line.2a_other_party_name": partI((statement) => statement.fact.otherParty.name),
  "0.line.2b_other_party_identifying_number": partI(
    (statement) => statement.fact.otherParty.identifyingNumber,
  ),
  "0.line.2_other_party_address": partI((statement) => statement.fact.otherParty.address),
  "0.line.2_other_party_city_state_zip": partI(
    (statement) => statement.fact.otherParty.cityStateZip,
  ),
  // Part III: completed when Part I is not the target, as for a U.S. shareholder of a foreign target (::part-iii::b01).
  "0.line.3a_target_name_address": partI(
    ({ fact }) => `${fact.target.name}, ${fact.target.address}`,
  ),
  "0.line.3b_target_ein": partI(({ fact }) => fact.target.ein),
  "0.line.3c_target_state_country": partI(({ fact }) => fact.target.stateOrCountry),
  "0.line.4a_acquisition_date": partI(({ fact }) => usDate(fact.acquisitionDate)),
};

/* The increase or (decrease) column prints a decrease in parentheses, as its heading does. */
function signed(value: number | undefined): string {
  if (value === undefined) return "";
  return value < 0 ? `(${formatDollars(-value)})` : formatDollars(value);
}

const signedFormatters = Object.fromEntries(
  FORM_ROWS.map((row) => [`1.line.11_${ROW_IDS[row]}_col_b`, signed]),
);

const lineBindings = {
  ...identifyingBindings,
  ...partIVBindings(partI),
  ...line9Bindings(),
  // Line 10 (::part-vi::b01): "For example, enter '2017 Form 1120.'"
  "1.line.10_original_filing_year_form": partVI(
    (_, statement) => statement.fact.supplemental?.originalReturns,
  ),
  ...line11Bindings(),
  ...line12Bindings(),
};

export function register(): void {
  defineForm<Form8883, Form8883FilingInfo>("form-8883", {
    bindings: lineBindings as Bindings,
    formatters: {
      // The SSN widget keeps the dashes.
      "0.line.1b_filer_identifying_number": (value) =>
        SSN.format(value as unknown as Parameters<typeof SSN.format>[0]),
      ...signedFormatters,
    } as Partial<{ [K in keyof Form8883]: (value: unknown) => string }>,
  });
}
