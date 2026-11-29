/*
 * Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:.
 * MANUAL EDIT: written by hand. One copy for each foreign disregarded entity or
 * foreign branch, and for each event of the year (copies.ts). This file holds
 * the header and page 1; scheduleCBindings.ts pages 2 (Schedules C, C-1, F),
 * scheduleGBindings.ts Schedules G and I, scheduleHBindings.ts Schedules H
 * and J. The arithmetic is lines.ts, the translations translation.ts.
 */

import { defineForm } from "../../defineForm.js";
import type { ForeignEntityParty } from "../../facts/index.js";
import { SSN } from "../../values.js";
import type { Form8858Copy } from "./copies.js";
import { onCopy, printedDate, type Bindings, type LineFn } from "./copyField.js";
import type { Form8858FilingInfo } from "./filingInfo.js";
import { pageTwoBindings } from "./scheduleCBindings.js";
import { scheduleGBindings } from "./scheduleGBindings.js";
import { pageFourBindings } from "./scheduleHBindings.js";
import { TAX_YEAR } from "./translation.js";
import type { Form8858 } from "./types.js";

/* "MM/DD" and the two digits after "20" of a YYYY-MM-DD date. */
const monthDay = (isoDay: string) => isoDay.slice(5).split("-").join("/");
const yearDigits = (isoDay: string) => isoDay.slice(2, 4);

/* The filer: the spouse who owns the entity on a joint return, else the taxpayer. */
const ownedBySpouse = (copy: Form8858Copy) => copy.entity.owner === "spouse";

function filerName(info: Form8858FilingInfo, copy: Form8858Copy): string | undefined {
  const [first, last] = ownedBySpouse(copy)
    ? [info.spouseFirstName, info.spouseLastName]
    : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

const withCopy =
  (pick: (copy: Form8858Copy, info: Form8858FilingInfo) => unknown): LineFn =>
  (form, info) =>
    onCopy((copy) => pick(copy, info) as string | undefined)(form, info);

function cityStateZip(info: Form8858FilingInfo): string | undefined {
  const { homeAddressCity, homeAddressState, homeAddressZip } = info;
  if (!homeAddressCity || !homeAddressState || !homeAddressZip) return undefined;
  return `${homeAddressCity}, ${homeAddressState} ${homeAddressZip}`;
}

/* The filer's tax year: an individual's 2025 return is the calendar year. */
const FILER_YEAR = { begin: `${TAX_YEAR}-01-01`, end: `${TAX_YEAR}-12-31` };

/*
 * The header (irs-8858-inst-2025::sec::identifying-information::b01,
 * person-filing-this-return::b01): the entity's annual accounting period,
 * which is the tax owner's tax year, then the person filing.
 */
const header: Bindings = {
  "0.header.period_beginning_month_day": onCopy((copy) => monthDay(copy.period.begin)),
  "0.header.period_beginning_year": onCopy((copy) => yearDigits(copy.period.begin)),
  "0.header.period_ending_month_day": onCopy((copy) => monthDay(copy.period.end)),
  "0.header.period_ending_year": onCopy((copy) => yearDigits(copy.period.end)),
  "0.header.filer_name": withCopy((copy, info) => filerName(info, copy)),
  // identifying-numbers::b01: "The identifying number of an individual is their social security number".
  "0.header.filer_identifying_number": withCopy((copy, info) =>
    ownedBySpouse(copy) ? info.spouseSSN : info.taxpayerSSN,
  ),
  "0.header.filer_street_address": withCopy((_, info) =>
    info.homeAddressLine1 === undefined
      ? undefined
      : [info.homeAddressLine1, info.homeAddressApt].filter(Boolean).join(" "),
  ),
  "0.header.filer_city_state_zip": withCopy((_, info) => cityStateZip(info)),
  "0.header.filer_tax_year_beginning_month_day": onCopy(() => monthDay(FILER_YEAR.begin)),
  "0.header.filer_tax_year_beginning_year": onCopy(() => yearDigits(FILER_YEAR.begin)),
  "0.header.filer_tax_year_ending_month_day": onCopy(() => monthDay(FILER_YEAR.end)),
  "0.header.filer_tax_year_ending_year": onCopy(() => yearDigits(FILER_YEAR.end)),
} as Bindings;

/* The six "Check here" boxes: an FDE or an FB, of a U.S. person, a CFC or a CFP. A category 5 filer checks "of a U.S. person" (who-must-file::b04). */
const ownerBox = (unit: "disregarded_entity" | "branch", owner: "us" | "cfc" | "cfp"): LineFn =>
  onCopy((copy) => {
    const kind = copy.entity.taxOwner.kind;
    const ownerOf = kind === "cfc" || kind === "cfp" ? kind : "us";
    return copy.entity.unit === unit && ownerOf === owner ? true : undefined;
  });

const checkBoxes: Bindings = {
  "0.header.check_fde_of_us_person": ownerBox("disregarded_entity", "us"),
  "0.header.check_fde_of_cfc": ownerBox("disregarded_entity", "cfc"),
  "0.header.check_fde_of_cfp": ownerBox("disregarded_entity", "cfp"),
  "0.header.check_fb_of_us_person": ownerBox("branch", "us"),
  "0.header.check_fb_of_cfc": ownerBox("branch", "cfc"),
  "0.header.check_fb_of_cfp": ownerBox("branch", "cfp"),
  // initial-form-or-final-form-8858::b01: one box on each form (copies.ts).
  "0.header.check_initial_form_8858": onCopy((copy) =>
    copy.event === "initial" ? true : undefined,
  ),
  "0.header.check_final_form_8858": onCopy((copy) => (copy.event === "final" ? true : undefined)),
} as Bindings;

const entityLine = (pick: (copy: Form8858Copy) => string | undefined): LineFn => onCopy(pick);
const isEntity = (copy: Form8858Copy) => copy.entity.unit === "disregarded_entity";

/* Line 1 and line 2: the entity itself. */
const lineOneAndTwo: Bindings = {
  "0.line.1a_name_address_fde_fb": entityLine((copy) => copy.entity.nameAndAddress),
  // identifying-numbers::b02: an EIN on line 1b(1), a reference ID number on line 1b(2).
  "0.line.1b1_us_identifying_number": entityLine((copy) => copy.entity.ein),
  "0.line.1b2_reference_id_number": entityLine((copy) => copy.entity.referenceId),
  "0.line.1c_country_entity_type": entityLine((copy) =>
    isEntity(copy) ? copy.entity.countryAndEntityType : undefined,
  ),
  "0.line.1d_dates_of_organization": entityLine((copy) => {
    const dates = copy.entity.organizedOn ?? [];
    return dates.length === 0 ? undefined : dates.map(printedDate).join(", ");
  }),
  "0.line.1e_effective_date_as_fde": entityLine((copy) =>
    isEntity(copy) ? printedDate(copy.entity.effectiveAsFdeOn) : undefined,
  ),
  "0.line.1f_tax_treaty_article": entityLine((copy) => copy.entity.treatyArticle),
  "0.line.1g_principal_business_country": entityLine(
    (copy) => copy.entity.principalBusinessCountry,
  ),
  "0.line.1h_business_activity_code": entityLine((copy) => copy.entity.activityCode),
  "0.line.1i_principal_business_activity": entityLine((copy) => copy.entity.activity),
  "0.line.1j_functional_currency": entityLine((copy) => copy.entity.functionalCurrency),
  "0.line.2a_us_branch_office_or_agent": entityLine((copy) => copy.entity.usBranchOrAgent),
  "0.line.2b_books_records_custodian": entityLine((copy) => copy.entity.booksCustodian),
} as Bindings;

/* Line 3, "For the tax owner of the FDE or FB (if different from the filer)" (line-3::b01). */
const taxOwnerLine = (
  pick: (party: ForeignEntityParty, copy: Form8858Copy) => string | undefined,
) =>
  entityLine((copy) => {
    const owner = copy.entity.taxOwner;
    return owner.kind === "filer" ? undefined : pick(owner.party, copy);
  });

/* Line 4, "For the direct owner of the FDE or FB (if different from the tax owner)" (line-4::b01). */
const directOwnerLine = (pick: (party: ForeignEntityParty) => string | undefined) =>
  entityLine((copy) => (copy.entity.directOwner ? pick(copy.entity.directOwner) : undefined));

const linesThreeAndFour: Bindings = {
  "0.line.3a_tax_owner_name_address": taxOwnerLine((party) => party.nameAndAddress),
  // line-3b::b01: the annual accounting period of the CFC's Form 5471 or the CFP's Form 8865.
  "0.line.3b_annual_accounting_period": taxOwnerLine(
    (_, copy) => `${printedDate(copy.period.begin)} to ${printedDate(copy.period.end)}`,
  ),
  "0.line.3c1_us_identifying_number": taxOwnerLine((party) => party.usIdentifyingNumber),
  "0.line.3c2_reference_id_number": taxOwnerLine((party) => party.referenceId),
  "0.line.3d_country_laws_organized": taxOwnerLine((party) => party.countryOrganized),
  "0.line.3e_functional_currency": taxOwnerLine((party) => party.functionalCurrency),
  "0.line.4a_direct_owner_name_address": directOwnerLine((party) => party.nameAndAddress),
  "0.line.4b_country_laws_organized": directOwnerLine((party) => party.countryOrganized),
  // line-4c-u-s-identifying-number::b01: "If the direct owner does not have an EIN ..., leave this line blank."
  "0.line.4c_us_identifying_number": directOwnerLine((party) => party.usIdentifyingNumber),
  "0.line.4d_functional_currency": directOwnerLine((party) => party.functionalCurrency),
} as Bindings;

export function register(): void {
  defineForm<Form8858, Form8858FilingInfo>("form-8858", {
    bindings: {
      ...header,
      ...checkBoxes,
      ...lineOneAndTwo,
      ...linesThreeAndFour,
      ...pageTwoBindings,
      ...scheduleGBindings,
      ...pageFourBindings,
    },
    formatters: {
      "0.header.filer_identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
