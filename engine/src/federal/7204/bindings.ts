/*
 * Form 7204 rules: the header from the return, the reason box from Form 1116's
 * basis, line 1 from the tax year, and item 6 from the contested tax fact and
 * the stated foreign taxes it names (lines.ts). Items 2 to 5 and the
 * signatures are printed text, not fields.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form7204Contest, Form7204FilingInfo } from "./filingInfo.js";
import {
  TAX_YEAR_END,
  cityLine,
  isRemittanceDate,
  line6aOf,
  line6eDates,
  line6eTotal,
  reasonBoxes,
  streetLine,
} from "./lines.js";
import type { Form7204 } from "./types.js";

type Bindings = FormSpec<Form7204, Form7204FilingInfo>["bindings"];
type Answer<T> = (form: unknown, info: Form7204FilingInfo) => T | Unsupported | undefined;

/* The copy this form prints; undefined when no contest files. */
const contestOf = (info: Form7204FilingInfo): Form7204Contest | undefined =>
  info.form7204Contests?.[info.form7204CopyIndex ?? 0];

/* The form prints: a contest files it, or the decision files it with a gap. */
const prints = (info: Form7204FilingInfo): boolean =>
  info.form7204Gap !== undefined || contestOf(info) !== undefined;

/* A line about the return, not the contest: filled whenever the form prints. */
function returnLine<T>(pick: (info: Form7204FilingInfo) => T | undefined): Answer<T> {
  return (_, info) => (prints(info) ? pick(info) : undefined);
}

/* A line of item 6: a gap for the form or the copy, blank while its answer is missing. */
function contestLine<T>(
  pick: (contest: Form7204Contest) => T | Unsupported | undefined,
  answers: readonly string[] = [],
): Answer<T> {
  return (_, info) => {
    if (info.form7204Gap) return unsupported(info.form7204Gap);
    const contest = contestOf(info);
    if (contest === undefined) return undefined;
    if (contest.gap) return unsupported(contest.gap);
    return answers.some((name) => contest.missing.includes(name)) ? undefined : pick(contest);
  };
}

const LINE_6A_OVERFLOW = (rows: number) =>
  `The line 6a description needs ${rows} rows and the form has 2; the engine writes no continuation statement.`;

/* Line 6a, row `row` (0 or 1) (irs-7204-inst-2025::sec::line-6a::b01). */
const line6aRow = (row: number): Answer<string> =>
  contestLine(
    (contest) => {
      const line6a = line6aOf(contest.value.description as string);
      return line6a.kind === "overflow"
        ? unsupported(LINE_6A_OVERFLOW(line6a.rowsNeeded))
        : line6a.rows[row];
    },
    ["description"],
  );

const NOT_A_DATE = (key: string, date: string) =>
  `Line 6e asks for each remittance date as mm/dd/yyyy (irs-7204-face-2025::sec::face-page-1::b06); the stated foreign tax ${key} has the date "${date}": record each remittance as its own stated foreign tax with its date.`;

/* Line 6e: the remittances, once every named stated foreign tax is recorded (irs-7204-inst-2025::sec::line-6e::b01). */
const line6e = (pick: (currency: string, contest: Form7204Contest) => string | Unsupported) =>
  contestLine(
    (contest) =>
      contest.remittanceWaiting ? undefined : pick(contest.value.currency as string, contest),
    ["foreignTaxKeys", "currency"],
  );

const DATES_OVERFLOW = (count: number) =>
  `Line 6e lists ${count} remittance dates, more than its one continuation row holds; the engine writes no continuation statement.`;

const line6eDatesOf = (currency: string, contest: Form7204Contest): string | Unsupported => {
  const undated = contest.remittances.find((each) => !isRemittanceDate(each.date));
  if (undated !== undefined) return unsupported(NOT_A_DATE(undated.factKey, undated.date));
  return (
    line6eDates(currency, contest.remittances) ??
    unsupported(DATES_OVERFLOW(contest.remittances.length))
  );
};

function headerBindings(): Record<string, Answer<unknown>> {
  const joint = (info: Form7204FilingInfo) => info.filingStatus === "married_filing_jointly";
  return {
    // "Name(s) of consenting taxpayer(s)": both spouses on a joint return (line-6e::b01, "Joint returns").
    "0.header.consenting_taxpayer_names": returnLine((info) => namesOnReturn(info)),
    // "The identifying number of an individual is the social security number" (specific-instructions::b01).
    "0.header.identifying_number": returnLine((info) => info.taxpayerSSN),
    "0.header.spouse_ssn": returnLine((info) => (joint(info) ? info.spouseSSN : undefined)),
    "0.header.street_address": returnLine((info) =>
      streetLine(info.homeAddressLine1, info.homeAddressApt),
    ),
    "0.header.city_state_zip": returnLine((info) =>
      cityLine(info.homeAddressCity, info.homeAddressState, info.homeAddressZip),
    ),
    // The reason boxes (specific-instructions::b01): Form 1116's basis, box (k) or (j).
    "0.header.reason_accrual_basis": returnLine(
      (info) => reasonBoxes(info.form7204ClaimAccrued === true).accrual,
    ),
    "0.header.reason_cash_basis": returnLine(
      (info) => reasonBoxes(info.form7204ClaimAccrued === true).cash,
    ),
    // Line 1 (line-1::b01): the 2025 return's year end (lines.ts TAX_YEAR_END).
    "0.line.1_tax_year_ended_month": returnLine(() => TAX_YEAR_END.month),
    "0.line.1_tax_year_ended_day": returnLine(() => TAX_YEAR_END.day),
    "0.line.1_tax_year_ended_year": returnLine(() => TAX_YEAR_END.year),
  };
}

function itemSixBindings(): Record<string, Answer<unknown>> {
  return {
    "0.line.6a_contest_description_1": line6aRow(0),
    "0.line.6a_contest_description_2": line6aRow(1),
    // Line 6b (line-6b::b01): the payor that remits the tax, stated.
    "0.line.6b_payor_name": contestLine((contest) => contest.value.payorName, ["payorName"]),
    "0.line.6b_payor_ein_or_reference_id": contestLine(
      (contest) => contest.value.payorIdNumber,
      ["payorIdNumber"],
    ),
    // Line 6c (line-6c::b01): the stated reference ID, else year and month of line 1, country code, counter (lines.ts).
    "0.line.6c_contested_tax_reference_id": (form, info) => {
      const contest = contestOf(info);
      if (!info.form7204Gap && !contest?.gap && contest?.referenceIdGap) {
        return unsupported(contest.referenceIdGap);
      }
      return contestLine((entry) => entry.referenceId, ["country"])(form, info);
    },
    // Line 6d (line-6d::b01): the two-letter code from IRS.gov/CountryCodes, stated.
    "0.line.6d_country_code": contestLine((contest) => contest.value.country, ["country"]),
    "0.line.6e_amount_remitted_local_currency": line6e((currency, contest) =>
      line6eTotal(currency, contest.remittances),
    ),
    "0.line.6e_remittance_details_continued": line6e(line6eDatesOf),
  };
}

export function register(): void {
  defineForm<Form7204, Form7204FilingInfo>("form-7204", {
    bindings: {
      // The lines are built from helpers, so the records' keys are strings.
      ...(headerBindings() as Bindings),
      ...(itemSixBindings() as Bindings),
    },

    // The SSN widgets (text, maxLength 11) keep the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
      "0.header.spouse_ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
