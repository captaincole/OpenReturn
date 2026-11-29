/*
 * Form 8843 rules: each line prints a stated answer of this copy's person
 * (facts/kinds/exemptIndividual.ts), or a line the engine figures from them
 * (lines.ts, person.ts). Only the part that applies to the person is filled.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { PRIOR_VISA_YEARS, type ExemptIndividualBasis } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { Form8843FilingInfo } from "./filingInfo.js";
import { holdsQVisa, type Form8843Person } from "./person.js";
import {
  STUDENT_VISA_CLASSES,
  TEACHER_VISA_CLASSES,
  firstAndInitial,
  line1aText,
  line1bText,
  printedDate,
  visaClassFor,
} from "./printed.js";
import type { Form8843 } from "./types.js";

type Bindings = FormSpec<Form8843, Form8843FilingInfo>["bindings"];
type Answer<T> = (form: unknown, info: Form8843FilingInfo) => T | Unsupported | undefined;

const NONRESIDENT =
  "Without the days on line 4b this person does not meet the substantial presence test (irs-8843-form-2025::sec::substantial-presence-test::b01), so they are a nonresident alien for 2025. Their return is Form 1040-NR, or this form alone with no return (when-and-where-to-file::b01); the addresses depend on which. The engine prepares neither, and the Form 1040 of this return is not their return.";
const DUAL_STATUS =
  "This person meets the substantial presence test, but stops being a U.S. resident in 2025, or was not one during 2024 and has a residency starting date after January 1, so 2025 is a dual-status year (irs-pub-519-2025::sec::first-year-of-residency::b01, dual-status-aliens::b01). The form goes with a dual-status return, which the engine does not prepare, and the Form 1040 of this return is not that return.";

/* The person this copy prints; undefined on a copy with none. */
const personOf = (info: Form8843FilingInfo): Form8843Person | undefined =>
  info.form8843People?.[info.form8843CopyIndex ?? 0];

/* A line of this copy's person: a gap when the decision files the form with no claim. */
function answer<T>(pick: (person: Form8843Person) => T | Unsupported | undefined): Answer<T> {
  return (_, info) => {
    if (info.form8843Gap) return unsupported(info.form8843Gap);
    const person = personOf(info);
    return person === undefined ? undefined : pick(person);
  };
}

/* A line of one part: blank for a person whose claim is on another part. */
function partLine<T>(
  bases: readonly ExemptIndividualBasis[],
  pick: (person: Form8843Person) => T | Unsupported | undefined,
): Answer<T> {
  return answer((person) =>
    person.value.basis !== undefined && bases.includes(person.value.basis)
      ? pick(person)
      : undefined,
  );
}

const TEACHER_OR_TRAINEE: readonly ExemptIndividualBasis[] = ["teacher", "trainee"];
const STUDENT: readonly ExemptIndividualBasis[] = ["student"];
const ATHLETE: readonly ExemptIndividualBasis[] = ["professional_athlete"];
const MEDICAL: readonly ExemptIndividualBasis[] = ["medical_condition"];

/* A yes-or-no pair: the box that matches is checked (true), the other is blank. */
const yesBox = (yes: boolean | undefined): true | undefined => (yes === true ? true : undefined);
const noBox = (yes: boolean | undefined): true | undefined => (yes === false ? true : undefined);

/*
 * The addresses: "Fill in your addresses only if you are filing this form by
 * itself and not with your U.S. tax return" (irs-8843-form-2025::sec::face-header::b01).
 * A resident all year files it with Form 1040: blank. For a nonresident or a
 * dual-status year, the return the form goes with is one the engine does not
 * prepare: a gap that names it (QUESTIONS.md, the return next to this form).
 */
const addressLine = answer<string>((person) => {
  if (person.residency === "nonresident") return unsupported(NONRESIDENT);
  if (person.residency === "dual_status") return unsupported(DUAL_STATUS);
  return undefined;
});

function headerBindings(): Record<string, Answer<unknown>> {
  return {
    // The engine prepares calendar-year returns: "For calendar year 2025" prints, the fiscal-year boxes stay blank.
    "0.header.tax_year_beginning": () => undefined,
    "0.header.tax_year_ending": () => undefined,
    "0.header.tax_year_ending_year": () => undefined,
    "0.header.first_name": (_, info) => {
      const person = personOf(info);
      if (person === undefined) return undefined;
      return person.owner === "spouse"
        ? firstAndInitial(info.spouseFirstName, info.spouseMiddleInitial)
        : firstAndInitial(info.taxpayerFirstName, info.taxpayerMiddleInitial);
    },
    "0.header.last_name": (_, info) => {
      const person = personOf(info);
      if (person === undefined) return undefined;
      return person.owner === "spouse" ? info.spouseLastName : info.taxpayerLastName;
    },
    // "Your U.S. taxpayer identification number (TIN), if any": the SSN or ITIN of the identity facts.
    "0.header.tin": (_, info) => {
      const person = personOf(info);
      if (person === undefined) return undefined;
      return person.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
    },
    "0.header.address_country_of_residence": addressLine,
    "0.header.address_united_states": addressLine,
  };
}

/*
 * Part I, every entry: "If Form 8843 is filed separately, you must complete all
 * entries on the form"; with Form 1040-NR lines 1a to 4a may point to it
 * instead (specific-instructions::b01). The engine completes them always.
 */
function partIBindings(): Record<string, Answer<unknown>> {
  return {
    "0.line.1a_visa_type_entry_date": answer((person) => line1aText(person.value)),
    "0.line.1b_current_nonimmigrant_status": answer((person) => line1bText(person.value)),
    "0.line.2_citizenship_countries": answer((person) => person.value.citizenshipCountries),
    "0.line.3a_passport_countries": answer((person) => person.value.passportCountries),
    "0.line.3b_passport_numbers": answer((person) => person.value.passportNumbers),
    "0.line.4a_days_present_2025": answer((person) => person.value.daysPresent2025),
    "0.line.4a_days_present_2024": answer((person) => person.value.daysPresent2024),
    "0.line.4a_days_present_2023": answer((person) => person.value.daysPresent2023),
    // Line 4b: the days claimed; 0 when a limit says the person may not exclude them (lines.ts).
    "0.line.4b_days_excluded_2025": answer((person) =>
      person.daysGap ? unsupported(person.daysGap) : person.line4b,
    ),
  };
}

/* Lines 7 and 11: one box for each of 2019 to 2024. */
function visaYearBindings(
  line: "7" | "11",
  bases: readonly ExemptIndividualBasis[],
  classes: readonly string[],
): Record<string, Answer<string>> {
  return Object.fromEntries(
    PRIOR_VISA_YEARS.map((year) => [
      `0.line.${line}_visa_type_${year}`,
      partLine(bases, (person) => visaClassFor(person.value, year, classes)),
    ]),
  );
}

/*
 * Part II: "If you qualify to exclude days of presence as a teacher or trainee,
 * complete Parts I and II of Form 8843. If you have a 'Q' visa, complete Part I
 * and only lines 6 through 8 of Part II. On line 6, enter ... the director of
 * the cultural exchange program" (part-ii-teachers-and-trainees-2::b02).
 */
function partIIBindings(): Record<string, Answer<unknown>> {
  return {
    "0.line.5_teacher_institution": partLine(["teacher"], (person) =>
      holdsQVisa(person.value) ? undefined : person.value.institution,
    ),
    "0.line.6_trainee_program_director": partLine(TEACHER_OR_TRAINEE, (person) =>
      person.value.basis === "trainee" || holdsQVisa(person.value)
        ? person.value.programDirector
        : undefined,
    ),
    ...visaYearBindings("7", TEACHER_OR_TRAINEE, TEACHER_VISA_CLASSES),
    // Line 8: exempt for any part of 2 of 2019 to 2024 (lines.ts).
    "0.line.8_exempt_prior_6_years_yes": partLine(TEACHER_OR_TRAINEE, (person) =>
      yesBox(person.line8Yes),
    ),
    "0.line.8_exempt_prior_6_years_no": partLine(TEACHER_OR_TRAINEE, (person) =>
      noBox(person.line8Yes),
    ),
  };
}

/*
 * Part III: "complete Parts I and III of Form 8843. If you have a 'Q' visa,
 * complete Part I and only lines 10 through 14 of Part III"
 * (part-iii-students-2::b02).
 */
function partIIIBindings(): Record<string, Answer<unknown>> {
  const applied = (person: Form8843Person) => person.value.appliedForPermanentResidence;
  return {
    "0.line.9_student_institution": partLine(STUDENT, (person) =>
      holdsQVisa(person.value) ? undefined : person.value.institution,
    ),
    "0.line.10_student_program_director": partLine(
      STUDENT,
      (person) => person.value.programDirector,
    ),
    ...visaYearBindings("11", STUDENT, STUDENT_VISA_CLASSES),
    // Line 12: more than 5 calendar years, 2025 counted (lines.ts, DECISION 8843-1).
    "0.line.12_exempt_more_than_5_years_yes": partLine(STUDENT, (person) =>
      yesBox(person.line12Yes),
    ),
    "0.line.12_exempt_more_than_5_years_no": partLine(STUDENT, (person) => noBox(person.line12Yes)),
    "0.line.13_applied_for_residency_yes": partLine(STUDENT, (person) => yesBox(applied(person))),
    "0.line.13_applied_for_residency_no": partLine(STUDENT, (person) => noBox(applied(person))),
    // Line 14: "If you checked the 'Yes' box on line 13, explain" (face-part-iii::b01).
    "0.line.14_explain_residency_application": partLine(STUDENT, (person) =>
      applied(person) === true ? person.value.permanentResidenceExplanation : undefined,
    ),
  };
}

/*
 * Parts IV and V: "complete Parts I and IV" (part-iv-professional-athletes::b01);
 * "complete Part I and lines 17a through 17c of Part V. Have your physician or
 * other medical official complete line 18" (part-v-individuals-with-a-medical-condition::b01).
 * Line 18 is the physician's statement: the engine leaves it for the physician.
 */
function partIVAndVBindings(): Record<string, Answer<unknown>> {
  return {
    "1.part4.15_sports_events_and_dates": partLine(ATHLETE, (person) => person.value.sportsEvents),
    "1.part4.16_charity_names_eins": partLine(ATHLETE, (person) => person.value.charities),
    "1.part5.17a_medical_condition": partLine(MEDICAL, (person) => person.value.medicalCondition),
    "1.part5.17b_intended_departure_date": partLine(MEDICAL, (person) =>
      printedDate(person.value.intendedDepartureDate),
    ),
    "1.part5.17c_actual_departure_date": partLine(MEDICAL, (person) =>
      printedDate(person.value.actualDepartureDate),
    ),
    "1.part5.18_physician_cert_taxpayer_name": () => undefined,
    "1.part5.18_physician_name": () => undefined,
    "1.part5.18_physician_address_phone": () => undefined,
  };
}

export function register(): void {
  defineForm<Form8843, Form8843FilingInfo>("form-8843", {
    bindings: {
      // The visa boxes are built in a loop, so the records' keys are strings.
      ...(headerBindings() as Bindings),
      ...(partIBindings() as Bindings),
      ...(partIIBindings() as Bindings),
      ...(partIIIBindings() as Bindings),
      ...(partIVAndVBindings() as Bindings),
    },

    // The TIN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.tin": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
