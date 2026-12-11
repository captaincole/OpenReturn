/*
 * Form 8865 pages 1 and 2 above Schedule A: the header, items A to H, lines 11
 * to 14 (items H11 to H14 of the instructions) and the signature area.
 */

import { currencyLabel } from "../../currency/currencies.js";
import type { ForeignPartnershipOtherFiler } from "../../facts/index.js";
import { unsupported } from "../../types.js";
import { namesOnReturn } from "../returnNames.js";
import {
  amountOf,
  blankForAnIndividual,
  checked,
  fromCopy,
  fromStatements,
  rowOf,
  yesNoBoxes,
  type Binding,
  type Value,
} from "./access.js";
import type { Form8865Copy } from "./copy.js";
import type { Form8865FilingInfo } from "./filingInfo.js";
import { SMALL_PARTNERSHIP_UNKNOWN } from "./lines.js";
import { US_DOLLAR } from "./translate.js";

/* The engine's returns are for the calendar year 2025 (item B: the filer's tax year). */
const FILER_YEAR = { begins: "01/01/2025", ends: "12/31/2025" };

/* "01/01" of "01/01/2025". */
const monthAndDay = (date: string): string => date.slice(0, 5);
/* "25" of "12/31/2025": the form prints "20" before it. */
const yearAfterTwenty = (date: string): string => date.slice(8, 10);

const partnershipYear = (copy: Form8865Copy) => copy.partnership.taxYear ?? FILER_YEAR;

/* The filer: the owner of the interest; on a joint return with no owner, both spouses. */
function filerName(copy: Form8865Copy, info: Form8865FilingInfo): string | undefined {
  if (copy.partnership.owner === "spouse") {
    const { spouseFirstName, spouseLastName } = info;
    return spouseFirstName && spouseLastName ? `${spouseFirstName} ${spouseLastName}` : undefined;
  }
  if (copy.partnership.owner === "taxpayer") {
    const { taxpayerFirstName, taxpayerLastName } = info;
    return taxpayerFirstName && taxpayerLastName
      ? `${taxpayerFirstName} ${taxpayerLastName}`
      : undefined;
  }
  return namesOnReturn(info);
}

/* "For individuals, use a social security number" (identifying-numbers-and-addresses::b01). */
const filerId = (copy: Form8865Copy, info: Form8865FilingInfo) =>
  copy.partnership.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;

/* "Filer's address (if you aren't filing this form with your tax return)" (face-page-1::b01). */
const filerAddress = (pick: (info: Form8865FilingInfo) => string | undefined): Binding =>
  fromCopy((_, info) => (info.mustFile?.["form-1040"]?.value === false ? pick(info) : undefined));

const header: Record<string, Binding> = {
  // "the tax year of the foreign partnership that ended with or within the tax year of the person filing" (tax-year::b01).
  "0.header.tax_year_beginning": fromCopy((copy) => monthAndDay(partnershipYear(copy).begins)),
  "0.header.tax_year_ending": fromCopy((copy) => monthAndDay(partnershipYear(copy).ends)),
  "0.header.tax_year_ending_year": fromCopy((copy) => yearAfterTwenty(partnershipYear(copy).ends)),
  "0.header.filer_name": fromCopy(filerName),
  "0.header.filer_identification_number": fromCopy(filerId),
  "0.header.filer_address_street": filerAddress((info) => info.homeAddressLine1),
  "0.header.filer_address_apt": filerAddress((info) => info.homeAddressApt),
  "0.header.filer_address_city": filerAddress((info) => info.homeAddressCity),
  "0.header.filer_address_state": filerAddress((info) => info.homeAddressState),
  "0.header.filer_address_country": blankForAnIndividual,
  "0.header.filer_address_zip": filerAddress((info) => info.homeAddressZip),
};

const itemsAToE: Record<string, Binding> = {
  // A: "Check the box for each category that describes the person filing the form" (item-a-category-of-filer::b01).
  "0.line.a_category_1": fromCopy((copy) => checked(copy.categories.category1)),
  "0.line.a_category_2": fromCopy((copy) => checked(copy.categories.category2)),
  "0.line.a_category_3": fromCopy((copy) => checked(copy.categories.category3)),
  "0.line.a_category_4": fromCopy((copy) => checked(copy.categories.category4)),
  // B: the filer's own tax year, the calendar year.
  "0.line.b_tax_year_beginning": fromCopy(() => monthAndDay(FILER_YEAR.begins)),
  "0.line.b_tax_year_beginning_year": fromCopy(() => yearAfterTwenty(FILER_YEAR.begins)),
  "0.line.b_tax_year_ending": fromCopy(() => monthAndDay(FILER_YEAR.ends)),
  "0.line.b_tax_year_ending_year": fromCopy(() => yearAfterTwenty(FILER_YEAR.ends)),
  // C: the filer's share of liabilities (item-c::b01).
  "0.line.c_share_nonrecourse": amountOf((copy) => copy.liabilities.nonrecourse),
  "0.line.c_share_qualified_nonrecourse": amountOf((copy) => copy.liabilities.qualifiedNonrecourse),
  "0.line.c_share_other": amountOf((copy) => copy.liabilities.other),
  // D: "If the person filing the form is a member of a consolidated group" (item-d::b01): an individual never is.
  "0.line.d_parent_name": blankForAnIndividual,
  "0.line.d_parent_ein": blankForAnIndividual,
  "0.line.d_parent_address": blankForAnIndividual,
  // E: "only if the Form 8865 filer also files Form 8938 ... and includes this form" on line 19 (item-e::b01).
  "0.line.e_excepted_assets_reported": fromCopy((copy, info) =>
    checked(
      copy.partnership.countedOnForm8938 === true && info.mustFile?.["form-8938"]?.value === true,
    ),
  ),
};

/*
 * Under the multiple Category 1 filers exception the single Form 8865 holds
 * what each Category 1 filer's own would: "separate Schedules N, K-1, and K-3
 * (if applicable) must be attached to the Form 8865 for each Category 1
 * filer", and a statement lists items B, C and D and Schedule A for each
 * (irs-8865-inst-2025::sec::exceptions-to-filing::b01). The K-1 is a copy of
 * Schedule K-1 (Form 8865) (8865-schedule-k-1/resolveInfo.ts), the K-3 goes
 * with Schedule K line 16, and the statement is a required attachment
 * (requiredAttachments.ts). The separate Schedule N, column (a) for that
 * filer's own transactions with the partnership, is not filled: the box that
 * makes the person a Category 1 filer is the gap.
 */
const separateScheduleNGap = (name: string): string =>
  `Item F lists ${name}, a Category 1 filer who does not file Form 8865: the single Form 8865 ` +
  "attaches a separate Schedule N for that filer (irs-8865-inst-2025::sec::exceptions-to-filing::b01), " +
  "which the engine does not fill.";

/* Item F, two rows: the persons reported under the multiple Category 1 filers exception (item-f::b01). */
function itemFRow(index: number): Record<string, Binding> {
  const row = (pick: (filer: ForeignPartnershipOtherFiler) => Value): Binding =>
    rowOf(
      (copy) => (copy.categories.category1 ? copy.partnership.otherFilers : undefined),
      index,
      2,
      "Item F",
      pick,
    );
  const prefix = `0.line.f_row_${index + 1}`;
  return {
    [`${prefix}_col_1`]: row((filer) => filer.name),
    [`${prefix}_col_2`]: row((filer) => filer.address),
    [`${prefix}_col_3`]: row((filer) => filer.identificationNumber),
    [`${prefix}_col_4_category_1`]: row((filer) =>
      filer.category === 1 ? unsupported(separateScheduleNGap(filer.name)) : undefined,
    ),
    [`${prefix}_col_4_category_2`]: row((filer) => checked(filer.category === 2)),
    [`${prefix}_col_4_constructive_owner`]: row((filer) => checked(filer.constructiveOwner)),
  };
}

/* G8a: "the foreign partnership's functional currency" (item-g8a-functional-currency::b01). */
const functionalCurrencyText = (code: string): string =>
  code === US_DOLLAR ? "U.S. dollar (USD)" : currencyLabel(code);

const itemG: Record<string, Binding> = {
  "0.line.g1_partnership_name_address": fromCopy(
    (copy) => `${copy.partnership.name}, ${copy.partnership.address}`,
  ),
  "0.line.g2a_partnership_ein": fromCopy((copy) => copy.partnership.ein),
  "0.line.g2b_partnership_reference_id": fromCopy((copy) => copy.partnership.referenceId),
  "0.line.g3_country_organized": fromCopy((copy) => copy.partnership.country),
  "0.line.g4_date_organized": fromCopy((copy) => copy.partnership.dateOrganized),
  "0.line.g5_principal_place_business": fromCopy(
    (copy) => copy.partnership.principalPlaceOfBusiness,
  ),
  "0.line.g6_business_activity_code": fromCopy((copy) => copy.partnership.businessActivityCode),
  "0.line.g7_principal_business_activity": fromCopy((copy) => copy.partnership.businessActivity),
  "0.line.g8a_functional_currency": fromCopy((copy) =>
    functionalCurrencyText(copy.partnership.functionalCurrency),
  ),
  // G8b: units of the functional currency for one dollar (item-g8b-exchange-rate::b01; translate.ts, decision 8865-1).
  "0.line.g8b_exchange_rate": fromCopy((copy) =>
    copy.amountGap ? unsupported(copy.amountGap) : copy.printedRate,
  ),
};

const itemH: Record<string, Binding> = {
  "0.line.h1_us_agent_name_address_id": fromCopy((copy) => copy.partnership.usAgent),
  // H2 (item-h2::b01): the boxes, and the service center only with the Form 1065 box.
  "0.line.h2_must_file_form_1042": fromCopy((copy) =>
    checked(copy.partnership.partnershipFiles.form1042),
  ),
  "0.line.h2_must_file_form_8804": fromCopy((copy) =>
    checked(copy.partnership.partnershipFiles.form8804),
  ),
  "0.line.h2_must_file_form_1065": fromCopy((copy) =>
    checked(copy.partnership.partnershipFiles.form1065),
  ),
  "0.line.h2_service_center_form_1065": fromCopy((copy) => {
    const files = copy.partnership.partnershipFiles;
    return files.form1065 ? files.form1065ServiceCenter : undefined;
  }),
  "0.line.h3_foreign_agent_name_address": fromCopy((copy) => copy.partnership.foreignAgent),
  "0.line.h4_books_records_custodian": fromCopy((copy) => copy.partnership.booksCustodian),
  // H5 (item-h5::b01): "Yes" with the amount when any deduction is disallowed.
  ...yesNoBoxes("0.line.h5_267a", (copy) => copy.partnership.section267ADisallowed > 0),
  "0.line.h5_disallowed_deductions": amountOf((copy) =>
    copy.partnership.section267ADisallowed > 0 ? copy.section267ADisallowed : undefined,
  ),
  ...yesNoBoxes("0.line.h6_721c_partnership", (copy) => copy.partnership.section721cPartnership),
  ...yesNoBoxes("0.line.h7_special_allocations", (copy) => copy.partnership.specialAllocations),
  // H8a: "Only Category 1 and 2 filers are required to complete item H8" (item-h8::b01).
  "0.line.h8a_forms_8858_count": fromCopy((copy) =>
    copy.completes.itemH8 ? copy.partnership.forms8858 : undefined,
  ),
  "0.line.h9_partnership_classification": fromCopy((copy) => copy.partnership.classification),
  // H10a: "Yes" only "if the filer is a domestic corporation" (item-h10-separate-units::b01); "If ... 'No,' skip item H10b".
  ...yesNoBoxes("0.line.h10a_separate_unit", (copy) =>
    copy.completes.itemsH10H11 ? false : undefined,
  ),
  "0.line.h10b_dual_consolidated_loss_yes": blankForAnIndividual,
  "0.line.h10b_dual_consolidated_loss_no": blankForAnIndividual,
};

/* Item H11 (line 11): Category 1 filers only; computed from the statements (lines.ts). */
const smallPartnership = (answer: boolean): Binding =>
  fromStatements(
    (completes) => completes.itemsH10H11,
    (statements) =>
      statements.smallPartnership === undefined
        ? unsupported(SMALL_PARTNERSHIP_UNKNOWN)
        : checked(statements.smallPartnership === answer),
    true,
  );

const lines11To14: Record<string, Binding> = {
  "1.line.11_small_partnership_yes": smallPartnership(true),
  "1.line.11_small_partnership_no": smallPartnership(false),
  // 12a: the section 250 deduction for FDII is a domestic corporation's (Form 8993); an individual answers "No" (item-h12::b02).
  "1.line.12a_fdii_deduction_yes": blankForAnIndividual,
  "1.line.12a_fdii_deduction_no": fromCopy(() => true),
  "1.line.12b_gross_receipts_general_property": blankForAnIndividual,
  "1.line.12c_gross_receipts_intangible_property": blankForAnIndividual,
  "1.line.12d_gross_receipts_services": blankForAnIndividual,
  "1.line.13_foreign_partners_864c8": fromCopy((copy) => copy.partnership.foreignPartners864c8),
  ...yesNoBoxes("1.line.14_disclosure_transfers", (copy) => copy.partnership.disclosedTransfers),
};

/* "Don't sign Form 8865 if you are filing it as an attachment to your income tax return"; the preparer area likewise (item-h12::b03). */
const signing: Record<string, Binding> = Object.fromEntries(
  [
    "preparer_self_employed",
    "preparer_name",
    "preparer_ptin",
    "preparer_firm_name",
    "preparer_firm_ein",
    "preparer_firm_address",
    "preparer_phone",
  ].map((field): [string, Binding] => [`1.signing.${field}`, blankForAnIndividual]),
);

export const page1Bindings: Record<string, Binding> = {
  ...header,
  ...itemsAToE,
  ...itemFRow(0),
  ...itemFRow(1),
  ...itemG,
  ...itemH,
  ...lines11To14,
  ...signing,
};
