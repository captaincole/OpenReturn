/*
 * Form 1040 header: names, address, filing status, digital assets and the
 * Dependents table.
 */

import type { BindingFn, FormAccessor } from "../../defineForm.js";
import type { DependentCredit } from "../../facts/kinds/dependentStatus.js";
import type { DependentFactValue } from "../../facts/kinds/dependents.js";
import { ssn } from "../../values.js";
import { dayOf, monthOf, yearOf } from "../1310/lines.js";
import { files4563 } from "../4563/results.js";
import { bonaFidePuertoRicoResident } from "../schedule-8812/puertoRico.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import type { Form1040 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form1040]: BindingFn<Form1040, Form1040FilingInfo, K> }>;
type RowBinding = (form: FormAccessor<Form1040>, info: Form1040FilingInfo) => unknown;

/*
 * MANUAL EDIT: this box is on every return, not only nonresident ones. "Your
 * main home can be any location where you regularly live"
 * (irs-1040-inst-2025::sec::yes-continue-no-stop-11::b01): a Form 2555 whose
 * qualifying period holds more than half of 2025 (lines 31 and 38) leaves it
 * blank, as the box covers both spouses on a joint return. So does a Form
 * 4563: its filer was a bona fide resident of American Samoa all year, and
 * "The United States means the 50 states and the District of Columbia. It
 * doesn't include Puerto Rico or U.S. territories"
 * (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b12). So does a
 * bona fide resident of Puerto Rico (the puerto_rico.residence fact), and a
 * home address in Puerto Rico or a U.S. territory.
 *
 * The EIC's own question asks the same thing and says to check this box: "If
 * your main home (and spouse's if filing a joint return) was in the United
 * States for more than half of 2025, check the box to the right of the address
 * block" (irs-1040-inst-2025::sec::yes-continue-no-stop-11::b01). A stated no
 * (eic.main_home_in_us) leaves the box blank, and a stated yes checks it unless
 * a fact above says the home was abroad; with no answer, a home address in a
 * state or the District of Columbia checks it.
 */
const HALF_OF_2025_DAYS = 182;

const TERRITORY_CODES: ReadonlySet<string> = new Set(["PR", "VI", "GU", "AS", "MP"]);

const homeAddressInStates = (state: string | undefined) =>
  state !== undefined && state !== "" && !TERRITORY_CODES.has(state.toUpperCase());

export const headerMainHomeUsOverHalfYear = (_: unknown, info: Form1040FilingInfo) => {
  const stated = info.earnedIncomeCredit?.mainHomeInUs;
  if (stated === false) return undefined;
  const abroad = (info.form2555Filers ?? []).some((filer) => filer.days > HALF_OF_2025_DAYS);
  if (abroad && info.mustFile?.["form-2555"]?.value === true) return undefined;
  if (files4563(info) || bonaFidePuertoRicoResident(info)) return undefined;
  return stated === true || homeAddressInStates(info.homeAddressState) ? true : undefined;
};

// MANUAL EDIT: mandatory for every filer. Undefined fills neither box, so the gap shows.
export const headerDigitalAssetsYes = (_: unknown, info: Form1040FilingInfo) =>
  info.hasDigitalAssets === true ? true : undefined;

export const headerDigitalAssetsNo = (_: unknown, info: Form1040FilingInfo) =>
  info.hasDigitalAssets === false ? true : undefined;

/*
 * MANUAL EDIT: "Your first name and middle initial" is one field
 * (irs-1040-face-2025::sec::face-page-1::b01): the first name, then the middle
 * initial when the identity facts state one.
 */
const firstAndInitial = (first: string | undefined, initial: string | undefined) =>
  first !== undefined && initial ? `${first} ${initial}` : first;

const fullName = (first: string, initial: string | undefined, last: string) =>
  `${firstAndInitial(first, initial)} ${last}`;

export const headerFirstNameMi = (_: unknown, info: Form1040FilingInfo) =>
  firstAndInitial(info.taxpayerFirstName, info.taxpayerMiddleInitial);

export const headerLastName = (_: unknown, info: Form1040FilingInfo) => info.taxpayerLastName;

export const headerSsn = (_: unknown, info: Form1040FilingInfo) => info.taxpayerSSN;

export const headerHomeAddress = (_: unknown, info: Form1040FilingInfo) => info.homeAddressLine1;

export const headerApartment = (_: unknown, info: Form1040FilingInfo) => info.homeAddressApt;

export const headerCity = (_: unknown, info: Form1040FilingInfo) => info.homeAddressCity;

export const headerState = (_: unknown, info: Form1040FilingInfo) => info.homeAddressState;

export const headerZip = (_: unknown, info: Form1040FilingInfo) => info.homeAddressZip;

/*
 * MANUAL EDIT: "The person who files the return must check the 'Deceased' box
 * ... They must also enter the date of death in the entry spaces", for both
 * spouses when both died (irs-1040-inst-2025::sec::death-of-a-taxpayer::b01); a
 * surviving spouse enters "the date your spouse died in the entry spaces after
 * 'Spouse'" (::b02). The spouse is on the return only when it is a joint return.
 * Blank when no one on the return died (the date of death facts, federal/1310).
 */
const spouseDeathOnReturn = (info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_jointly" ? info.datesOfDeath?.spouse : undefined;

export const headerDeceased = (_: unknown, info: Form1040FilingInfo) =>
  info.datesOfDeath?.taxpayer !== undefined || spouseDeathOnReturn(info) !== undefined
    ? true
    : undefined;

export const headerTaxpayerDeceasedMonth = (_: unknown, info: Form1040FilingInfo) =>
  monthOf(info.datesOfDeath?.taxpayer);

export const headerTaxpayerDeceasedDay = (_: unknown, info: Form1040FilingInfo) =>
  dayOf(info.datesOfDeath?.taxpayer);

export const headerTaxpayerDeceasedYear = (_: unknown, info: Form1040FilingInfo) =>
  yearOf(info.datesOfDeath?.taxpayer);

export const headerSpouseDeceasedMonth = (_: unknown, info: Form1040FilingInfo) =>
  monthOf(spouseDeathOnReturn(info));

export const headerSpouseDeceasedDay = (_: unknown, info: Form1040FilingInfo) =>
  dayOf(spouseDeathOnReturn(info));

export const headerSpouseDeceasedYear = (_: unknown, info: Form1040FilingInfo) =>
  yearOf(spouseDeathOnReturn(info));

export const filingStatusSingle = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "single";

export const filingStatusHoh = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "head_of_household";

export const filingStatusMfj = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_jointly";

export const filingStatusQss = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "qualifying_surviving_spouse";

/*
 * MANUAL EDIT: the entry space below the filing status boxes. A head of
 * household's qualifying child who is not a dependent because the taxpayer,
 * the custodial parent, released the claim on Form 8332: "If the child isn't
 * claimed as your dependent, enter the child's name"
 * (irs-1040-inst-2025::sec::head-of-household::b03; federal/8332/headOfHousehold.ts).
 * Blank otherwise: a qualifying surviving spouse's child, or a child who is not
 * a dependent for another reason, has no fact (federal/8332/QUESTIONS.md).
 */
export const hohQssQualifyingChildName = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "head_of_household" ? info.hohChildNotDependentName : undefined;

export const filingStatusMfs = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_separately";

/*
 * MANUAL EDIT: the spouse's name line is "If joint return". A separate return
 * names the spouse "below the filing status checkboxes instead of below your
 * name" (irs-1040-inst-2025::sec::name-and-address::b01), so it stays blank
 * there; a qualifying surviving spouse files alone. Like the taxpayer's field,
 * the field holds the first name and the stated middle initial.
 */
const joint = (info: Form1040FilingInfo) => info.filingStatus === "married_filing_jointly";

export const headerSpouseFirstNameMi = (_: unknown, info: Form1040FilingInfo) =>
  joint(info) ? firstAndInitial(info.spouseFirstName, info.spouseMiddleInitial) : undefined;

export const headerSpouseLastName = (_: unknown, info: Form1040FilingInfo) =>
  joint(info) ? info.spouseLastName : undefined;

// MANUAL EDIT: a joint or a separate return shows the spouse's SSN in the header.
export const headerSpouseSsn = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_separately" ||
  info.filingStatus === "married_filing_jointly"
    ? info.spouseSSN
    : undefined;

export const headerMfsSpouseFullName = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_separately" && info.spouseFirstName && info.spouseLastName
    ? fullName(info.spouseFirstName, info.spouseMiddleInitial, info.spouseLastName)
    : undefined;

/*
 * MANUAL EDIT: "If you and your spouse are making either of these choices to
 * be treated as U.S. residents for 2025, check the box in the Filing Status
 * section and enter the name of the nonresident spouse or dual-status
 * spouse(s)" (irs-1040-inst-2025::sec::married-filing-jointly::b03); the
 * choices are the section 6013(g) and (h) elections (::b02, ::b03). Checked on
 * a joint return with the couple's stated election; the name is the spouse's,
 * as no fact says which spouse was the nonresident (federal/8960/QUESTIONS.md).
 * The statement the election needs is not written.
 */
const treatsSpouseAsResident = (info: Form1040FilingInfo) =>
  joint(info) && info.nonresidentSpouseElection !== undefined;

export const headerNonresidentAlienSpouse = (_: unknown, info: Form1040FilingInfo) =>
  treatsSpouseAsResident(info) ? true : undefined;

export const headerNonresidentAlienSpouseName = (_: unknown, info: Form1040FilingInfo) =>
  treatsSpouseAsResident(info) && info.spouseFirstName && info.spouseLastName
    ? fullName(info.spouseFirstName, info.spouseMiddleInitial, info.spouseLastName)
    : undefined;

/*
 * MANUAL EDIT: the form's text: MFS or HOH, and lived apart the last 6 months
 * (living apart all year covers it) or legally separated and apart at year end
 * (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b08).
 */
export const headerLivedApartMfsHoh = (_: unknown, info: Form1040FilingInfo) =>
  (info.filingStatus === "married_filing_separately" ||
    info.filingStatus === "head_of_household") &&
  (info.livedApartFromSpouseAllYear === true ||
    info.livedApartFromSpouseLastSixMonths === true ||
    info.legallySeparatedApartAtYearEnd === true)
    ? true
    : undefined;

/*
 * MANUAL EDIT: column (2) prints the SSN, else the ITIN or ATIN (the 1040
 * instructions: "You must enter each dependent's social security number").
 * Like the header SSN, the comb widget takes the nine digits.
 */
function dependentTin(dep: DependentFactValue | undefined) {
  const raw = dep?.ssn ?? dep?.tin;
  return raw === undefined ? undefined : ssn(raw);
}

/*
 * MANUAL EDIT: the Dependents table, rows 1 to 4, one row per dependent fact in
 * the order recorded. Rows (5) and (7) print what Schedule 8812's resolver
 * decided for the person (the one place that applies the tax year); a box stays
 * blank while an answer is still missing. A row with no dependent stays blank.
 */
export function dependentRowBindings(): Bindings {
  const bindings: Record<string, RowBinding> = {};
  for (const row of [1, 2, 3, 4]) {
    const entry = (info: Form1040FilingInfo) => info.dependents?.[row - 1];
    const dep = (info: Form1040FilingInfo) => entry(info)?.dependent;
    const checks = (info: Form1040FilingInfo, box: DependentCredit) => {
      const credit = entry(info)?.credit;
      return credit === undefined ? undefined : credit === box;
    };
    bindings[`dependents.dep${row}_first_name`] = (_, info) => dep(info)?.firstName;
    bindings[`dependents.dep${row}_last_name`] = (_, info) => dep(info)?.lastName;
    bindings[`dependents.dep${row}_ssn`] = (_, info) => dependentTin(dep(info));
    bindings[`dependents.dep${row}_relationship`] = (_, info) => dep(info)?.relationship;
    bindings[`dependents.dep${row}_lived_with_you`] = (_, info) =>
      entry(info)?.livedWithYouOverHalfYear;
    bindings[`dependents.dep${row}_lived_in_us`] = (_, info) => entry(info)?.livedWithYouInUs;
    bindings[`dependents.dep${row}_full_time_student`] = (_, info) => dep(info)?.fullTimeStudent;
    bindings[`dependents.dep${row}_permanently_disabled`] = (_, info) =>
      dep(info)?.permanentlyDisabled;
    bindings[`dependents.dep${row}_child_tax_credit`] = (_, info) =>
      checks(info, "child_tax_credit");
    bindings[`dependents.dep${row}_other_dependent_credit`] = (_, info) =>
      checks(info, "other_dependents");
  }
  return bindings as Bindings;
}

// The attached statement for the fifth dependent onward is not modeled.
export const moreThanFourDependents = (_: unknown, info: Form1040FilingInfo) =>
  info.dependents === undefined ? undefined : info.dependents.length > 4;
