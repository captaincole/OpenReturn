/*
 * Form 8838 rules: the header comes from the return; line 1 is figured from
 * the date of the transfer (lines.ts); item 5 prints the stated answers of
 * this copy's gain recognition agreement (facts/kinds/gainRecognitionAgreement.ts).
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import type {
  GainRecognitionAgreementFact,
  GainRecognitionAgreementFactValue,
} from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8838FilingInfo } from "./filingInfo.js";
import {
  LINE_5B_ROW_CHARACTERS,
  LINE_5C_ROW_CHARACTERS,
  itemRowsOf,
  line1Of,
  transferDateText,
  transfereeText,
  type PrintedDate,
} from "./lines.js";
import type { Form8838 } from "./types.js";

type Bindings = FormSpec<Form8838, Form8838FilingInfo>["bindings"];
type Answer<T> = (form: unknown, info: Form8838FilingInfo) => T | Unsupported | undefined;
type AgreementAnswers = Partial<GainRecognitionAgreementFactValue>;

/* The agreement this copy prints; undefined on a copy with none. */
const agreementOf = (info: Form8838FilingInfo): GainRecognitionAgreementFact | undefined =>
  info.form8838Agreements?.[info.form8838CopyIndex ?? 0];

const files = (info: Form8838FilingInfo): boolean =>
  info.form8838Agreements !== undefined || info.form8838Gap !== undefined;

/* A line of this copy's agreement: a gap when the decision files the form with no agreement. */
function answer<T>(pick: (value: AgreementAnswers) => T | Unsupported | undefined): Answer<T> {
  return (_, info) => {
    if (info.form8838Gap) return unsupported(info.form8838Gap);
    const agreement = agreementOf(info);
    return agreement === undefined ? undefined : pick(agreement.value);
  };
}

/* A header line from the return, printed on a filed form only. */
const fromReturn =
  (pick: (info: Form8838FilingInfo) => string | undefined): Answer<string> =>
  (_, info) =>
    files(info) ? pick(info) : undefined;

/* "Number, street, and room or suite no.": "Include the suite, room, or other unit number after the street address" (specific-instructions::b01). */
function streetOf(info: Form8838FilingInfo): string | undefined {
  const { homeAddressLine1: street, homeAddressApt: apt } = info;
  if (!street) return undefined;
  return apt ? `${street} ${apt}` : street;
}

function cityStateZipOf(info: Form8838FilingInfo): string | undefined {
  const { homeAddressCity: city, homeAddressState: state, homeAddressZip: zip } = info;
  return city && state && zip ? `${city}, ${state} ${zip}` : undefined;
}

function headerBindings(): Record<string, Answer<unknown>> {
  return {
    // "The identifying number of an individual is the social security number" (specific-instructions::b01).
    "0.header.identifying_number": fromReturn((info) => info.taxpayerSSN),
    // A joint return names both spouses: both consent and both sign (line-5::b01).
    "0.header.consenting_taxpayer_names": fromReturn(namesOnReturn),
    // "Social security number of spouse (only if a joint income tax return was filed)" (face-page-1::b01).
    "0.header.spouse_ssn": fromReturn((info) =>
      info.filingStatus === "married_filing_jointly" ? info.spouseSSN : undefined,
    ),
    "0.header.street_address": fromReturn(streetOf),
    "0.header.city_state_zip": fromReturn(cityStateZipOf),
  };
}

/*
 * One box of line 1: a part of one of its two dates, or a gap. A transfer in
 * another year keeps both dates off; a stated expiration date before the
 * minimum keeps only the expiration date off.
 */
function line1Box(date: "taxYearEnded" | "expiration", part: keyof PrintedDate): Answer<string> {
  return answer((value) => {
    if (value.transferDate === undefined) return undefined;
    const line1 = line1Of(value.transferDate, value.agreedExpirationDate);
    if (line1.kind === "other_year") {
      return unsupported(
        `The transfer is in ${line1.transferYear}, not 2025: a new or successor gain recognition agreement (Regulations section 1.367(a)-8(f)(2), (k)), whose dates the engine does not figure.`,
      );
    }
    if (date === "taxYearEnded") return line1.taxYearEnded[part];
    if (line1.kind === "before_minimum") {
      const { month, day, year } = line1.minimum;
      return unsupported(
        `The stated expiration date is before ${month} ${day}, ${year}, the close of the eighth tax year after the transfer that the instructions require (line-1::b01).`,
      );
    }
    return line1.expiration[part];
  });
}

function line1Bindings(): Record<string, Answer<unknown>> {
  return {
    "0.line.1_tax_year_ended_month": line1Box("taxYearEnded", "month"),
    "0.line.1_tax_year_ended_day": line1Box("taxYearEnded", "day"),
    "0.line.1_tax_year_ended_year": line1Box("taxYearEnded", "year"),
    "0.line.1_assess_by_month": line1Box("expiration", "month"),
    "0.line.1_assess_by_day": line1Box("expiration", "day"),
    "0.line.1_assess_by_year": line1Box("expiration", "year"),
  };
}

/*
 * Row `row` (1 based) of an item laid out over its rows. Text that needs more
 * rows than the item has makes every row a gap: the engine writes no attached
 * statement (QUESTIONS.md, "Long text has no attached statement").
 */
function itemRow(
  item: string,
  widths: readonly number[],
  textOf: (value: AgreementAnswers) => string | undefined,
  row: number,
): Answer<string> {
  return answer((value) => {
    const text = textOf(value);
    if (text === undefined) return undefined;
    const laid = itemRowsOf(text, widths);
    if (laid.kind === "overflow") {
      return unsupported(
        `Item ${item} needs ${laid.rowsNeeded} rows and the form has ${widths.length}; the engine writes no attached statement.`,
      );
    }
    return laid.rows[row - 1];
  });
}

const transfereeOf = (value: AgreementAnswers): string | undefined =>
  value.transfereeName === undefined
    ? undefined
    : transfereeText(value.transfereeName, value.transfereeIdentifyingNumber);

function line5Bindings(): Record<string, Answer<unknown>> {
  const rows5b = LINE_5B_ROW_CHARACTERS.map((_, index) => [
    `0.line.5b_property_description_${index + 1}`,
    itemRow("5b", LINE_5B_ROW_CHARACTERS, (value) => value.propertyDescription, index + 1),
  ]);
  const rows5c = LINE_5C_ROW_CHARACTERS.map((_, index) => [
    `0.line.5c_transferee_name_id_${index + 1}`,
    itemRow("5c", LINE_5C_ROW_CHARACTERS, transfereeOf, index + 1),
  ]);
  return {
    // For a successor transferor, "the information required in lines a, b, and c refers to the initial transfer" (line-5::b01).
    "0.line.5a_date_of_transfer": answer((value) =>
      value.transferDate === undefined ? undefined : transferDateText(value.transferDate),
    ),
    ...Object.fromEntries(rows5b),
    ...Object.fromEntries(rows5c),
  };
}

const formatSsn = (value: unknown) => SSN.format(value as Parameters<typeof SSN.format>[0]);

export function register(): void {
  defineForm<Form8838, Form8838FilingInfo>("form-8838", {
    bindings: {
      // The rows of items 5b and 5c are built in a loop, so the records' keys are strings.
      ...(headerBindings() as Bindings),
      ...(line1Bindings() as Bindings),
      ...(line5Bindings() as Bindings),
    },

    // The number widgets (text, maxLength 11) keep the dashes.
    formatters: {
      "0.header.identifying_number": formatSsn,
      "0.header.spouse_ssn": formatSsn,
    },
  });
}
