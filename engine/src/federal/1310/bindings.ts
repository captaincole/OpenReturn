/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { Form1310Copy, Form1310FilingInfo } from "./filingInfo.js";
import {
  dateOfDeathText,
  noBoxOf,
  representativeMustFile,
  yesBoxOf,
  type PartOneLine,
  type PartTwo,
} from "./lines.js";
import type { Form1310 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form1310]: BindingFn<Form1310, Form1310FilingInfo, K> }>;

const REPRESENTATIVE_MUST_FILE = unsupported(
  'Part II line 2a or 2b is Yes: "the personal representative must file for the refund" (irs-1310-form-2025::sec::face-part-ii::b01), and line C is only for a claimant when "there is not a court-appointed or certified personal representative" (line-c::b01). The representative claims instead: on the original return with the court certificate and no Form 1310, or on line B.',
);

/* The copy this printed form shows; undefined when no claim files. */
const copyOf = (info: Form1310FilingInfo): Form1310Copy | undefined =>
  info.form1310Copies?.[info.form1310CopyIndex ?? 0];

/*
 * A line C claim that Part II gives to the personal representative. The engine
 * evaluates the first copy only (render/renderCopies.ts adds the later ones), so
 * the first copy carries a later copy's gap too, and the return is not ready.
 */
function blockedLineC(info: Form1310FilingInfo): boolean {
  const copies =
    info.form1310CopyIndex === undefined ? (info.form1310Copies ?? []) : [copyOf(info)];
  return copies.some((copy) => copy?.line === "C" && representativeMustFile(copy.partTwo));
}

/*
 * MANUAL EDIT: one box of Part I. "Check only one box" (irs-1310-form-2025::sec::face-part-i::b01).
 * Line C is a gap when Part II says the personal representative must file.
 */
const partOneBox = (line: PartOneLine) => (_: unknown, info: Form1310FilingInfo) => {
  const copy = copyOf(info);
  if (copy === undefined) return undefined;
  if (line === "C" && blockedLineC(info)) return REPRESENTATIVE_MUST_FILE;
  return copy.line === line;
};

/*
 * MANUAL EDIT: a Part II pair. "Complete this part only if you checked the box
 * on line C" (face-part-ii::b01); line C must answer lines 1 through 3
 * (lines-1-3::b01). Blank for line A or B, and while an answer is missing.
 */
function partTwoPair(line: keyof PartTwo, yesId: keyof Form1310, noId: keyof Form1310): Bindings {
  const answer = (info: Form1310FilingInfo) => copyOf(info)?.partTwo?.[line];
  return {
    [yesId]: (_: unknown, info: Form1310FilingInfo) => yesBoxOf(answer(info)),
    [noId]: (_: unknown, info: Form1310FilingInfo) => noBoxOf(answer(info)),
  };
}

/*
 * MANUAL EDIT: the tax year. The engine prepares calendar-year returns, and a
 * decedent's final return is for the calendar year of death up to the date of
 * death (irs-pub-559-2025::sec::final-income-tax-return-for::b01), so "Calendar
 * year" holds the return's year and the other-tax-year spaces stay blank.
 */
const CALENDAR_YEAR = "2025";
const headerYear: Bindings = {
  "0.header.calendar_year": (_, info) => (copyOf(info) === undefined ? undefined : CALENDAR_YEAR),
  "0.header.tax_year_beginning": () => undefined,
  "0.header.tax_year_beginning_year": () => undefined,
  "0.header.tax_year_ending": () => undefined,
  "0.header.tax_year_ending_year": () => undefined,
};

/* MANUAL EDIT: the decedent (from the return) and the claimant (people.ts). */
const headerPeople: Bindings = {
  "0.header.decedent_name": (_, info) => copyOf(info)?.decedentName,
  "0.header.date_of_death": (_, info) => dateOfDeathText(copyOf(info)?.dateOfDeath),
  "0.header.decedent_ssn": (_, info) => copyOf(info)?.decedentSsn,
  "0.header.claimant_name": (_, info) => copyOf(info)?.claimant.name,
  "0.header.claimant_ssn": (_, info) => copyOf(info)?.claimant.ssn,
  "0.header.claimant_street_address": (_, info) => copyOf(info)?.claimant.street,
  "0.header.claimant_apt_no": (_, info) => copyOf(info)?.claimant.apt,
  "0.header.claimant_city_state_zip": (_, info) => copyOf(info)?.claimant.cityLine,
};

const formatSsn = (value: unknown) => SSN.format(value as Parameters<typeof SSN.format>[0]);

export function register(): void {
  defineForm<Form1310, Form1310FilingInfo>("form-1310", {
    bindings: {
      ...headerYear,
      ...headerPeople,
      "0.part1.line_a_surviving_spouse_reissue": partOneBox("A"),
      "0.part1.line_b_personal_representative": partOneBox("B"),
      "0.part1.line_c_other_person_for_estate": partOneBox("C"),
      ...partTwoPair(
        "line1",
        "0.part2.1_decedent_left_will_yes",
        "0.part2.1_decedent_left_will_no",
      ),
      ...partTwoPair(
        "line2a",
        "0.part2.2a_court_appointed_representative_yes",
        "0.part2.2a_court_appointed_representative_no",
      ),
      ...partTwoPair(
        "line2b",
        "0.part2.2b_representative_will_be_appointed_yes",
        "0.part2.2b_representative_will_be_appointed_no",
      ),
      ...partTwoPair(
        "line3",
        "0.part2.3_pay_refund_per_state_law_yes",
        "0.part2.3_pay_refund_per_state_law_no",
      ),
      // MANUAL EDIT: Part III, "Phone no. (optional)" (face-part-iii::b01): blank when not stated.
      "0.signing.claimant_phone": (_, info) => copyOf(info)?.claimant.phone,
    },
    // The SSN widgets (text, maxLength 11) keep the dashes.
    formatters: {
      "0.header.decedent_ssn": formatSsn,
      "0.header.claimant_ssn": formatSsn,
    },
  });
}
