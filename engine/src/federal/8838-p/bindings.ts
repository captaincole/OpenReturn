/*
 * Form 8838-P rules: one copy for each section 721(c) contribution that files
 * this year (resolveInfo.ts). The header comes from the return; line 1 holds
 * the dates of lines.ts; line 5 prints the stated answers of the contribution
 * (facts/kinds/section721cContribution.ts, printed.ts). No amount is computed.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import type { Section721cDate } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8838PCopy, Form8838PFilingInfo } from "./filingInfo.js";
import type { Extension, LineOne } from "./lines.js";
import {
  LINE_5C_CHARACTERS,
  contributionDateText,
  dateBox,
  partnershipText,
  propertyRows,
  type DateBox,
} from "./printed.js";
import type { Form8838P } from "./types.js";

type Info = Form8838PFilingInfo;
type Value = string | Unsupported | undefined;
type Binding = (form: unknown, info: Info) => Value;
type Bindings = FormSpec<Form8838P, Form8838PFilingInfo>["bindings"];

/* The contribution this copy prints; the first copy is the first contribution's. */
const copyOf = (info: Info): Form8838PCopy | undefined =>
  info.form8838PCopies?.[info.form8838PCopyIndex ?? 0];

/* The form files on this return: a contribution to print, or the decision with none. */
const files = (info: Info): boolean =>
  info.form8838PCopies !== undefined || info.form8838PGap !== undefined;

/* A header line from the return: blank on a return that files no Form 8838-P. */
const fromReturn =
  (pick: (info: Info) => string | undefined): Binding =>
  (_, info) =>
    files(info) ? pick(info) : undefined;

/* A line of this copy's contribution: a gap when the decision files the form with no contribution. */
const fromCopy =
  (pick: (copy: Form8838PCopy) => Value): Binding =>
  (_, info) => {
    if (info.form8838PGap !== undefined) return unsupported(info.form8838PGap);
    const copy = copyOf(info);
    return copy === undefined ? undefined : pick(copy);
  };

/* One date box of one extension of line 1; blank when the extension does not apply this year. */
const extensionBox = (extension: keyof LineOne, date: keyof Extension, box: DateBox): Binding =>
  fromCopy((copy) => dateBox(copy.lineOne?.[extension]?.[date], box));

const extensionBindings = (prefix: string, extension: keyof LineOne): Record<string, Binding> => ({
  [`${prefix}_month`]: extensionBox(extension, "taxYearEnded", "month"),
  [`${prefix}_day`]: extensionBox(extension, "taxYearEnded", "day"),
  [`${prefix}_year`]: extensionBox(extension, "taxYearEnded", "year"),
});

const assessByBindings = (prefix: string, extension: keyof LineOne): Record<string, Binding> => ({
  [`${prefix}_month`]: extensionBox(extension, "assessBy", "month"),
  [`${prefix}_day`]: extensionBox(extension, "assessBy", "day"),
  [`${prefix}_year`]: extensionBox(extension, "assessBy", "year"),
});

/* A line 5 answer; blank while the contribution waits for an answer. */
const lineFive = (pick: (copy: Form8838PCopy, date: Section721cDate) => Value): Binding =>
  fromCopy((copy) => {
    const date = copy.contribution.value.contributionDate;
    return copy.lineOne === undefined || date === undefined ? undefined : pick(copy, date);
  });

const OVERFLOW = (line: string, rowsNeeded: number, rowCount: number): Unsupported =>
  unsupported(
    `The line ${line} text needs ${rowsNeeded} rows and the form has ${rowCount}; the engine writes no additional statement.`,
  );

/* Row 1 or 2 of line 5b. */
const propertyRow = (row: 1 | 2): Binding =>
  lineFive((copy) => {
    const laid = propertyRows(copy.contribution.value);
    return laid.kind === "overflow" ? OVERFLOW("5b", laid.rowsNeeded, 2) : laid.rows[row - 1];
  });

const partnershipLine: Binding = lineFive((copy) => {
  const text = partnershipText(copy.contribution.value);
  return text.length <= LINE_5C_CHARACTERS
    ? text
    : unsupported(
        `The line 5c text has ${text.length} characters and the row holds ${LINE_5C_CHARACTERS}; the engine writes no additional statement.`,
      );
});

function headerBindings(): Record<string, Binding> {
  return {
    // "The identifying number of an individual is the social security number" (specific-instructions::b01).
    "0.header.identifying_number": fromReturn((info) =>
      info.taxpayerSSN === undefined ? undefined : SSN.format(info.taxpayerSSN),
    ),
    // Both spouses on a joint return: both "must sign" (line-5c::b01).
    "0.header.consenting_taxpayer_names": fromReturn((info) => namesOnReturn(info)),
    // "Social security number of spouse (only if a joint income tax return was filed)" (face-page-1::b01).
    "0.header.spouse_ssn": fromReturn((info) =>
      info.filingStatus === "married_filing_jointly" && info.spouseSSN !== undefined
        ? SSN.format(info.spouseSSN)
        : undefined,
    ),
    // "Include the suite, room, or other unit number after the street address" (specific-instructions::b01).
    "0.header.street_address": fromReturn((info) =>
      info.homeAddressApt
        ? `${info.homeAddressLine1} ${info.homeAddressApt}`
        : info.homeAddressLine1,
    ),
    "0.header.city_state_zip": fromReturn((info) =>
      info.homeAddressCity && info.homeAddressState && info.homeAddressZip
        ? `${info.homeAddressCity}, ${info.homeAddressState} ${info.homeAddressZip}`
        : undefined,
    ),
  };
}

function lineBindings(): Record<string, Binding> {
  return {
    // Line 1a, gain deferral: the tax year of the contribution, then 96 months after its close (line-1a::b01).
    ...extensionBindings("0.line.1a_deferral_tax_year_end", "gainDeferral"),
    ...assessByBindings("0.line.1a_deferral_assess_by", "gainDeferral"),
    // Line 1a, book and tax allocation: this year, then 72 months after its close (lines.ts, DECISION 8838-p-1).
    ...extensionBindings("0.line.1a_allocation_year_end", "allocation"),
    ...assessByBindings("0.line.1a_allocation_assess_by", "allocation"),
    // Line 1b, gain recognized: the tax year of the contribution, then 60 months after its close (line-1b::b01).
    ...extensionBindings("0.line.1b_year_end", "recognizedGain"),
    ...assessByBindings("0.line.1b_assess_by", "recognizedGain"),
    "0.line.5a_date_of_contribution": lineFive((_, date) => contributionDateText(date)),
    "0.line.5b_property_description_line_1": propertyRow(1),
    "0.line.5b_property_description_line_2": propertyRow(2),
    "0.line.5c_partnership_name_and_id": partnershipLine,
  };
}

export function register(): void {
  defineForm<Form8838P, Form8838PFilingInfo>("form-8838-p", {
    // The line 1 boxes are built in loops, so the records' keys are strings.
    bindings: { ...headerBindings(), ...lineBindings() } as Bindings,
  });
}
