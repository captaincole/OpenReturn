/*
 * Form 8886 rules: one copy for each reportable transaction the return
 * discloses (federal/index.ts). The header comes from the return; every
 * other line prints a stated answer of this copy's transaction
 * (facts/kinds/reportableTransaction.ts). Lines 5 and 6 are in
 * entitiesAndAdvisors.ts, page 2 in factsAndParties.ts, the layout in lines.ts.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import {
  initialYearsOf,
  needsPublishedGuidance,
  type ReportableTransactionType,
} from "../../facts/index.js";
import { SSN } from "../../values.js";
import { answer, checked, files, tooManyEntries, type Answer } from "./copy.js";
import { entityAndAdvisorBindings } from "./entitiesAndAdvisors.js";
import { factsAndPartiesBindings } from "./factsAndParties.js";
import type { Form8886FilingInfo } from "./filingInfo.js";
import {
  FORM_TAX_YEAR,
  LINE_1B_MAX_YEARS,
  TAX_RETURN_FORM,
  namesShownOnReturn,
  statementNumber,
} from "./lines.js";
import type { Form8886 } from "./types.js";

type Bindings = FormSpec<Form8886, Form8886FilingInfo>["bindings"];
type Info = Form8886FilingInfo;

/* "Name(s) shown on return (individuals enter last name, first name, middle initial)" (irs-8886-face-2025::sec::face-page-1::b01). */
function headerName(info: Info): string | undefined {
  const taxpayer = {
    first: info.taxpayerFirstName,
    middleInitial: info.taxpayerMiddleInitial,
    last: info.taxpayerLastName,
  };
  const spouse =
    info.filingStatus === "married_filing_jointly"
      ? {
          first: info.spouseFirstName,
          middleInitial: info.spouseMiddleInitial,
          last: info.spouseLastName,
        }
      : undefined;
  return namesShownOnReturn(taxpayer, spouse);
}

/* A header line from the return: blank on a return that files no Form 8886. */
const fromReturn =
  <T>(pick: (info: Info) => T | undefined): Answer<T> =>
  (_, info) =>
    files(info) ? pick(info) : undefined;

/* Item A: the statement number of this copy among all the Forms 8886 (lines.ts). */
const statement = (part: "number" | "of"): Answer<number> =>
  answer((_, info) => {
    const count = info.form8886Transactions?.length ?? 0;
    return statementNumber(info.form8886CopyIndex ?? 0, count)?.[part];
  });

function headerBindings(): Record<string, Answer<unknown>> {
  return {
    "0.header.taxpayer_name": fromReturn(headerName),
    // The identifying number of the first person on the return, the taxpayer.
    "0.header.identifying_number": fromReturn((info) => info.taxpayerSSN),
    "0.header.street_address": fromReturn((info) =>
      info.homeAddressApt
        ? `${info.homeAddressLine1} ${info.homeAddressApt}`
        : info.homeAddressLine1,
    ),
    "0.header.city": fromReturn((info) => info.homeAddressCity),
    "0.header.state": fromReturn((info) => info.homeAddressState),
    "0.header.zip": fromReturn((info) => info.homeAddressZip),
    "0.header.a_statement_number": statement("number"),
    "0.header.a_statement_count": statement("of"),
    // Item B: "Enter the form number and year of the tax return with which this Form 8886 is filed" (item-b::b01).
    "0.header.b_tax_return_form_number": fromReturn(() => TAX_RETURN_FORM),
    "0.header.b_tax_return_year": fromReturn(() => String(FORM_TAX_YEAR)),
    // The engine prepares an original return, never an amended one (QUESTIONS.md item 4).
    "0.header.b_amended_return_yes": () => undefined,
    "0.header.b_amended_return_no": fromReturn(() => true),
    // Item C: "Check all the box(es) that apply" (item-c::b01).
    "0.header.c_initial_year_filer": answer((value) => checked(value.initialYearFiler)),
    "0.header.c_protective_disclosure": answer((value) => checked(value.protectiveDisclosure)),
  };
}

/* Line 2: "Check the box(es) for all categories that apply to the transaction being reported" (line-2::b01). */
const typeBox = (type: ReportableTransactionType): Answer<true> =>
  answer((value) => checked(value.types?.includes(type)));

function lineBindings(): Record<string, Answer<unknown>> {
  return {
    // Line 1a: "Enter the name, if any, by which the transaction is known" (line-1a::b01).
    "0.line.1a_reportable_transaction_name": answer((value) => value.name),
    /*
     * Line 1b: "Enter the first year that you participated in this transaction
     * in year format (YYYY). If you are reporting for more than one
     * transaction, enter all initial years in the space provided. If additional
     * space is needed, write 'See Additional List' and attach a list"
     * (line-1b::b01). The engine writes no additional list, so more distinct
     * years than the box holds make line 1b a gap.
     */
    "0.line.1b_initial_year_participated": answer((value) => {
      const years = initialYearsOf(value);
      if (years === undefined) return undefined;
      if (years.length > LINE_1B_MAX_YEARS) {
        return tooManyEntries("1b", years.length, LINE_1B_MAX_YEARS, "initial years");
      }
      return years.join(", ");
    }),
    // Line 1c: "Enter the 9-digit and/or 11-digit number provided to you" (line-1c::b01): blank when none came.
    "0.line.1c_transaction_registration_number": answer((value) => value.registrationNumber),
    "0.line.2a_listed": typeBox("listed"),
    "0.line.2b_confidential": typeBox("confidential"),
    "0.line.2c_contractual_protection": typeBox("contractual_protection"),
    "0.line.2d_loss": typeBox("loss"),
    "0.line.2e_transaction_of_interest": typeBox("transaction_of_interest"),
    // Line 3: "If you checked box 2a or 2e, enter the published guidance number" (face-page-1::b02, line-3::b01).
    "0.line.3_published_guidance_number": answer((value) =>
      needsPublishedGuidance(value.types) ? value.publishedGuidance : undefined,
    ),
    // Line 4: "the number of 'same as or substantially similar' transactions reported on this form" (face-page-1::b02).
    "0.line.4_substantially_similar_transactions": answer((value) => value.similarTransactions),
  };
}

export function register(): void {
  defineForm<Form8886, Form8886FilingInfo>("form-8886", {
    bindings: {
      // Lines 5 to 8 are built in loops, so the records' keys are strings.
      ...(headerBindings() as Bindings),
      ...(lineBindings() as Bindings),
      ...(entityAndAdvisorBindings() as Bindings),
      ...(factsAndPartiesBindings() as Bindings),
    },

    // The number widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
