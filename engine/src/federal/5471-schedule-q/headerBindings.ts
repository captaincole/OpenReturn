/*
 * The heading of Schedule Q and lines A to E. The names and numbers come from
 * the corporation's Form 5471 (its foreign_corporation fact): "Reference ID
 * number of foreign corporation. If applicable, use the reference ID number
 * shown on Form 5471, page 1, item 1b(2)"
 * (irs-5471-inst-2025::sec::specific-instructions-for-schedule-q::b01).
 */

import { filerName, filerSsn } from "../5471/printed.js";
import type { ScheduleQCopy, ScheduleQHeader } from "./copies.js";
import { checked, copyOf, type Bindings, type Fn } from "./copy.js";
import type { Form5471ScheduleQFilingInfo } from "./filingInfo.js";

const fromCopy =
  (pick: (copy: ScheduleQCopy, info: Form5471ScheduleQFilingInfo) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/* Lines A to E: blank while the corporation's Schedule Q fact is missing. */
const fromHeader = (pick: (header: ScheduleQHeader) => unknown): Fn =>
  fromCopy((copy) => (copy.header === undefined ? undefined : pick(copy.header)));

export const headerBindings: Bindings = {
  "0.header.filer_name": fromCopy((copy, info) => filerName(copy.corporation, info)),
  "0.header.filer_identifying_number": fromCopy((copy, info) => filerSsn(copy.corporation, info)),
  "0.header.foreign_corporation_name": fromCopy((copy) => copy.corporation.fact.name),
  "0.header.foreign_corporation_ein": fromCopy((copy) => copy.corporation.fact.ein),
  "0.header.reference_id_number": fromCopy((copy) => copy.corporation.fact.referenceId),
  // Line A (::specific-instructions-for-schedule-q::b01; codes, ::codes-for-categories-of-income::b01).
  "0.header.a_category_code": fromHeader((header) => header.categoryCode),
  // Line B (::codes-for-categories-of-income::b01, the codes in ::codes-for-passive-groups::b01).
  "0.header.b_grouping_code": fromHeader((header) => header.passiveGroupingCode),
  // Line C (::codes-for-passive-groups::b03).
  "0.header.c_sanctioned_country_code": fromHeader((header) => header.sanctionedCountryCode),
  // Line D (::codes-for-passive-groups::b03).
  "0.header.d_us_source_income": fromHeader((header) => checked(header.usSource)),
  "0.header.d_foreign_source_income": fromHeader((header) => checked(header.foreignSource)),
  // Line E (::codes-for-passive-groups::b04).
  "0.header.e_fogei_fori_income": fromHeader((header) => checked(header.oilAndGasIncome)),
};
