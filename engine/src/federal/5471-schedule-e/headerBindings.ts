/*
 * The header of each page and Part II. The filer and the corporation come
 * from the corporation's Form 5471 fact (federal/5471/printed.ts); lines a to
 * c are the copy's separate category
 * (irs-5471-inst-2025::sec::instructions-for-separate-schedules::b02, ::b04).
 */

import { filerName, filerSsn, usDate } from "../5471/printed.js";
import { codeGap } from "./copies.js";
import { checked, fromCopy, type Bindings } from "./copy.js";

/* The category codes of the Form 1118 instructions (irs-1118-inst-2025::sec::code-category-of-income::b01). */
export const SANCTIONED_CODE = "901j";
export const TREATY_CODE_PREFIX = "RBT";

/* Each page's header. "If applicable, use the reference ID number shown on Form 5471, page 1, item 1b(2)" (::instructions-for-separate-schedules::b02). */
function corporationBindings(page: number): Bindings {
  return {
    [`${page}.header.foreign_corporation_name`]: fromCopy((copy) => copy.corporation.fact.name),
    [`${page}.header.foreign_corporation_ein`]: fromCopy((copy) => copy.corporation.fact.ein),
    [`${page}.header.reference_id_number`]: fromCopy((copy) => copy.corporation.fact.referenceId),
    [`${page}.header.a_separate_category_code`]: fromCopy(
      (copy) => codeGap(copy.heading?.code) ?? copy.heading?.code,
    ),
    // Line b only with code 901j, line c only with an RBT code (::instructions-for-separate-schedules::b04).
    [`${page}.header.b_sanctioned_country_code`]: fromCopy((copy) =>
      copy.heading?.code === SANCTIONED_CODE ? copy.heading.sanctionedCountry : undefined,
    ),
    [`${page}.header.c_treaty_country_code`]: fromCopy((copy) =>
      copy.heading?.code.startsWith(TREATY_CODE_PREFIX) ? copy.heading.treatyCountry : undefined,
    ),
  };
}

/* Part II: Yes when the election is in effect, No when it is not, both blank while unanswered. */
const election = (pick: (made: boolean, date: string | undefined) => unknown) =>
  fromCopy((copy) => {
    const made = copy.answers?.exchangeRateElection;
    return made === undefined ? undefined : pick(made, copy.answers?.exchangeRateElectionDate);
  });

export const headerBindings: Bindings = {
  // "The name of the person filing Form 5471 is generally the name of the U.S. person described in the applicable category" (::instructions-for-separate-schedules::b02).
  "0.header.filer_name": fromCopy((copy, info) => filerName(copy.corporation, info)),
  "0.header.filer_identifying_number": fromCopy((copy, info) => filerSsn(copy.corporation, info)),
  ...corporationBindings(0),
  ...corporationBindings(1),
  ...corporationBindings(2),
  "1.part2.election_986a1d_yes": election((made) => checked(made)),
  "1.part2.election_986a1d_no": election((made) => checked(!made)),
  "1.part2.election_date": election((made, date) => (made ? usDate(date) : undefined)),
};
