/*
 * Page 1 above Schedule A: the identifying information every category
 * completes (the chart, irs-5471-inst-2025::sec::schedule-a::b01). A dormant
 * corporation's summary filing completes only the filer's name and address,
 * items A to C, the tax years and items 1a to 1d
 * (irs-5471-inst-2025::sec::dormant-foreign-corporations::b01).
 */

import {
  FOREIGN_CORPORATION_FILER_CATEGORIES,
  type ForeignCorporationFactValue,
  type ForeignCorporationOtherFiler,
} from "../../facts/index.js";
import { amountOf, copyOf, overflowGap, percentText, type Bindings, type Fn } from "./copy.js";
import {
  validatedEin,
  validatedPreviousReferenceIds,
  validatedReferenceId,
  type Form5471Copy,
} from "./corporations.js";
import type { Form5471FilingInfo } from "./filingInfo.js";
import { checkedCategories } from "./lines.js";
import {
  FILER_TAX_YEAR_BEGINNING,
  FILER_TAX_YEAR_ENDING,
  filerName,
  filerSsn,
  monthAndDay,
  nameAndAddress,
  usDate,
  yearDigits,
} from "./printed.js";

/* A field of the copy: blank with no copy. */
const fromCopy =
  (pick: (copy: Form5471Copy, info: Form5471FilingInfo) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/* A field the summary filing of a dormant corporation leaves blank. */
const fromFullCopy = (pick: (fact: ForeignCorporationFactValue) => unknown): Fn =>
  fromCopy((copy) => (copy.fact.dormantSummaryFiling === true ? undefined : pick(copy.fact)));

/* Item B: one box per category; 5a stays blank next to 4 (lines.ts checkedCategories). */
function categoryBindings(): Bindings {
  const out: Record<string, Fn> = {};
  for (const category of FOREIGN_CORPORATION_FILER_CATEGORIES) {
    out[`0.header.b_category_${category}`] = fromCopy((copy) =>
      checkedCategories(copy.fact.categories).has(category) ? true : undefined,
    );
  }
  return out as Bindings;
}

/* Item H prints four persons. */
const ITEM_H_ROWS = 4;

/* One Item H row, or the gap on the last row when more persons than rows are stated. */
function otherFiler(
  fact: ForeignCorporationFactValue,
  row: number,
  pick: (person: ForeignCorporationOtherFiler) => unknown,
) {
  const persons = fact.otherFilers ?? [];
  if (row === ITEM_H_ROWS && persons.length > ITEM_H_ROWS) {
    return overflowGap("persons in item H", persons.length, ITEM_H_ROWS);
  }
  const person = persons[row - 1];
  return person === undefined ? undefined : pick(person);
}

const checkedRole = (role: boolean | undefined) => (role === true ? true : undefined);

/* Item H (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b01): the persons this return also files for. */
function itemHBindings(): Bindings {
  const out: Record<string, Fn> = {};
  for (let row = 1; row <= ITEM_H_ROWS; row++) {
    const field = (name: string, pick: (person: ForeignCorporationOtherFiler) => unknown) => {
      out[`0.header.h_row${row}_${name}`] = fromFullCopy((fact) => otherFiler(fact, row, pick));
    };
    field("name_col_1", (person) => person.name);
    field("address_col_2", (person) => person.address);
    field("identifying_number_col_3", (person) => person.identifyingNumber);
    field("shareholder_col_4", (person) => checkedRole(person.shareholder));
    field("officer_col_4", (person) => checkedRole(person.officer));
    field("director_col_4", (person) => checkedRole(person.director));
  }
  return out as Bindings;
}

export const headerBindings: Bindings = {
  // The corporation's annual accounting period (::identifying-information::b01).
  "0.header.accounting_period_beginning": fromCopy((copy) =>
    monthAndDay(copy.fact.periodBeginning),
  ),
  "0.header.accounting_period_beginning_year": fromCopy((copy) =>
    yearDigits(copy.fact.periodBeginning),
  ),
  "0.header.accounting_period_ending": fromCopy((copy) => monthAndDay(copy.fact.periodEnding)),
  "0.header.accounting_period_ending_year": fromCopy((copy) => yearDigits(copy.fact.periodEnding)),
  // Name and address of the filer (::name-of-person-filing-this-return::b01); a joint return has one address.
  "0.header.filer_name": fromCopy((copy, info) => filerName(copy, info)),
  "0.header.a_identifying_number": fromCopy((copy, info) => filerSsn(copy, info)),
  "0.header.filer_street_address": fromCopy((_, info) => info.homeAddressLine1),
  "0.header.filer_room_suite": fromCopy((_, info) => info.homeAddressApt),
  "0.header.filer_city": fromCopy((_, info) => info.homeAddressCity),
  "0.header.filer_state": fromCopy((_, info) => info.homeAddressState),
  "0.header.filer_zip": fromCopy((_, info) => info.homeAddressZip),
  ...categoryBindings(),
  // Item C (::item-c-percentage-of-voting-stock-owned::b01).
  "0.header.c_voting_stock_percentage": fromCopy((copy) =>
    percentText(copy.fact.votingStockPercentage),
  ),
  "0.header.filer_tax_year_beginning": fromCopy(() => monthAndDay(FILER_TAX_YEAR_BEGINNING)),
  "0.header.filer_tax_year_beginning_year": fromCopy(() => yearDigits(FILER_TAX_YEAR_BEGINNING)),
  "0.header.filer_tax_year_ending": fromCopy(() => monthAndDay(FILER_TAX_YEAR_ENDING)),
  "0.header.filer_tax_year_ending_year": fromCopy(() => yearDigits(FILER_TAX_YEAR_ENDING)),
  // Items D to G (::item-d-final-year::b01, ::item-e-excepted-specified-foreign-financial::b01, ::item-g-alternative-information-code::b01).
  "0.header.d_final_form_5471": fromFullCopy((fact) =>
    fact.finalReturn === true ? true : undefined,
  ),
  "0.header.e_excepted_foreign_financial_assets": fromFullCopy((fact) =>
    fact.exceptedForeignFinancialAssets === true ? true : undefined,
  ),
  "0.header.f_alternative_information": fromFullCopy((fact) =>
    fact.alternativeInformationCode === undefined ? undefined : true,
  ),
  "0.header.g_alternative_information_code": fromFullCopy(
    (fact) => fact.alternativeInformationCode,
  ),
  ...itemHBindings(),
  // Lines 1a to 1h (::item-h-person-s-on-whose-behalf-this::b03 to b08).
  "0.line.1a_foreign_corporation_name_address": fromCopy((copy) => nameAndAddress(copy)),
  "0.line.1b1_foreign_corporation_ein": fromCopy((copy) => validatedEin(copy.fact.ein)),
  "0.line.1b2_reference_id_number": fromCopy((copy) => validatedReferenceId(copy.fact.referenceId)),
  "0.line.1b3_previous_reference_id_numbers": fromCopy((copy) =>
    validatedPreviousReferenceIds(copy.fact.previousReferenceIds),
  ),
  "0.line.1c_country_of_incorporation": fromCopy((copy) => copy.fact.country),
  "0.line.1d_date_of_incorporation": fromCopy((copy) => usDate(copy.fact.incorporationDate)),
  "0.line.1e_principal_place_of_business": fromFullCopy((fact) => fact.principalPlaceOfBusiness),
  "0.line.1f_principal_business_activity_code": fromFullCopy((fact) => fact.businessActivityCode),
  "0.line.1g_principal_business_activity": fromFullCopy((fact) => fact.businessActivity),
  "0.line.1h_functional_currency_code": fromFullCopy((fact) => fact.functionalCurrency),
  // Line 2: the corporation's U.S. agent, a U.S. return if one was filed, its agent abroad and its books.
  "0.line.2a_us_branch_office_or_agent": fromFullCopy((fact) => fact.usBranchOrAgent),
  "0.line.2b_i_us_taxable_income_or_loss": fromFullCopy((fact) =>
    amountOf(fact.usIncomeTaxReturn?.taxableIncomeOrLoss),
  ),
  "0.line.2b_ii_us_income_tax_paid": fromFullCopy((fact) =>
    amountOf(fact.usIncomeTaxReturn?.incomeTaxPaid),
  ),
  "0.line.2c_statutory_or_resident_agent": fromFullCopy((fact) => fact.statutoryAgent),
  "0.line.2d_custodian_of_books_and_records": fromFullCopy((fact) => fact.booksCustodian),
};
