/*
 * Form 8843: one alien's claim to leave days of presence out of the
 * substantial presence test, as an exempt individual (teacher, trainee,
 * student, professional athlete) or because of a medical condition
 * (irs-8843-form-2025::sec::general-instructions::b01). One fact per person,
 * one Form 8843 each.
 *
 * Every answer is stated. No document holds them: the visa and the dates are
 * on the person's I-94 record and passport (line-1a::b01, line-1b::b01).
 * The days the test does not count in 2024 and 2023 are here too, because the
 * test reads them and line 4a prints only the days present. Form 8840 has its
 * own fact for days of presence (its own folder); the two are not shared.
 */

import { isoDate } from "../../values.js";

type FactRow = { key: string; value: unknown; category: string };

export type ExemptIndividualOwner = "taxpayer" | "spouse";

/* The basis of the claim: the part of the form that applies. */
export type ExemptIndividualBasis =
  "teacher" | "trainee" | "student" | "professional_athlete" | "medical_condition";

export const EXEMPT_INDIVIDUAL_BASES: readonly ExemptIndividualBasis[] = [
  "teacher",
  "trainee",
  "student",
  "professional_athlete",
  "medical_condition",
];

/* The years of lines 7 and 11: the six calendar years before 2025. */
export const PRIOR_VISA_YEARS = [2019, 2020, 2021, 2022, 2023, 2024] as const;
export type PriorVisaYear = (typeof PRIOR_VISA_YEARS)[number];

/* Line 1b: a change of status in the United States since the last entry. */
export interface StatusChange {
  /* YYYY-MM-DD, from USCIS Form I-797 (line-1b::b01). */
  date: string;
  /* The status before the change: "B-2". */
  previousStatus: string;
}

export interface ExemptIndividualFactValue {
  basis: ExemptIndividualBasis;
  /* Line 1a: the nonimmigrant visa type, "F-1", "J-1", "Q-1". */
  visaType: string;
  /* Line 1a: the date of the most recent entry to the United States, YYYY-MM-DD. */
  entryDate: string;
  /* Line 1b: the nonimmigrant status on the last day of 2025, "F-1". */
  currentStatus: string;
  /* Line 1b: absent when the status did not change since the last entry. */
  statusChange?: StatusChange;
  /* Line 2: the country or countries of citizenship during 2025. */
  citizenshipCountries: string;
  /* Line 3a: the country or countries that issued a passport. */
  passportCountries: string;
  /* Line 3b: the passport number(s). */
  passportNumbers: string;
  /* Line 4a: the days physically present in the United States in each year. */
  daysPresent2025: number;
  daysPresent2024: number;
  daysPresent2023: number;
  /*
   * Line 4b: the days of 2025 the person claims to exclude on this basis. For a
   * professional athlete, only the days of competition; for a medical
   * condition, only the days the person could not leave (Pub. 519).
   */
  daysExcluded2025: number;
  /*
   * The days of 2024 and of 2023 that the test does not count: days as an
   * exempt individual, days with a medical condition, and the other kinds
   * (commuting from Canada or Mexico, transit, crew, NATO) the instructions
   * list (substantial-presence-test::b01, b02). Not printed.
   */
  daysNotCounted2024: number;
  daysNotCounted2023: number;
  /* Days of 2025 the test does not count for another reason than line 4b. Absent: none. */
  otherDaysNotCounted2025?: number;
  /*
   * A U.S. resident during any part of 2024: then a resident for 2025 is a
   * resident from January 1 (irs-pub-519-2025::sec::department-of-the-treasury-3::b02).
   * Needed only when the test is met.
   */
  residentDuring2024?: boolean;
  /*
   * The residency starting date of a first year of residency, YYYY-MM-DD:
   * "generally the first day you are present in the United States during that
   * calendar year" (irs-pub-519-2025::sec::first-year-of-residency::b01).
   * Needed only when the test is met and the person was not a resident during
   * 2024; the engine reads only whether it is January 1.
   */
  residencyStartingDate?: string;
  /*
   * Residency ends in 2025: the person leaves the United States and is not a
   * resident during any part of 2026 (Pub. 519, Last Year of Residency). Absent: no.
   */
  residencyEndsIn2025?: boolean;
  /* Line 5 (teacher) or line 9 (student): the academic institution's name, address and telephone. */
  institution?: string;
  /*
   * Line 6 (trainee, or a teacher with a Q visa) or line 10 (student): the
   * program director's name, address and telephone; with a Q visa, the
   * director of the cultural exchange program.
   */
  programDirector?: string;
  /* Lines 7 and 11: the visa class letter held in each of 2019 to 2024, "J". Absent year: none. */
  visaClassByYear?: Partial<Record<PriorVisaYear, string>>;
  /* The calendar years before 2025 in which the person was exempt as a teacher, trainee or student, for any part. */
  priorExemptYears?: number[];
  /*
   * The teacher and trainee exception, conditions 2 to 4: a foreign employer
   * paid all the pay in 2025 and in each prior year present as a teacher or
   * trainee, and the person was present as one in a prior year
   * (part-ii-teachers-and-trainees-2::b02, b03).
   */
  foreignEmployerException?: boolean;
  /* The line 12 statement: the person establishes that they do not intend to reside permanently. */
  noIntentToResidePermanently?: boolean;
  /* Line 13: applied for, or had pending, lawful permanent resident status in 2025. */
  appliedForPermanentResidence?: boolean;
  /* Line 14: the explanation of a Yes on line 13. */
  permanentResidenceExplanation?: string;
  /* Line 15: the charitable sports event(s) and the dates of competition. */
  sportsEvents?: string;
  /* Line 16: the charitable organization(s) and their EINs. */
  charities?: string;
  /* Line 17a: the medical condition or problem. */
  medicalCondition?: string;
  /* Line 17b: the date the person intended to leave, YYYY-MM-DD. */
  intendedDepartureDate?: string;
  /* Line 17c: the date the person actually left, YYYY-MM-DD. */
  actualDepartureDate?: string;
  /*
   * Part V: whether the medical condition existed before arrival in the United
   * States and the person was aware of it (26 CFR § 301.7701(b)-3(c)(3)).
   */
  knownPreexistingCondition?: boolean;
}

export interface ExemptIndividualFact {
  key: string;
  owner: ExemptIndividualOwner;
  /* The answers as recorded; an answer of the wrong type is left out. */
  value: Partial<ExemptIndividualFactValue>;
}

const EXEMPT_INDIVIDUAL_CATEGORY = "identity";

export const EXEMPT_INDIVIDUAL_FACT_KEYS = {
  taxpayer: "exempt_individual.taxpayer",
  spouse: "exempt_individual.spouse",
} as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

/* A YYYY-MM-DD date; any other text is left out, so the form asks for it again. */
function dateOf(value: unknown): string | undefined {
  const text = textOf(value);
  if (text === undefined) return undefined;
  try {
    return isoDate(text);
  } catch {
    return undefined;
  }
}

const daysOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : undefined;

const basisOf = (value: unknown): ExemptIndividualBasis | undefined =>
  EXEMPT_INDIVIDUAL_BASES.find((basis) => basis === value);

function statusChangeOf(value: unknown): StatusChange | undefined {
  if (!isRecord(value)) return undefined;
  const date = dateOf(value.date);
  const previousStatus = textOf(value.previousStatus);
  return date && previousStatus ? { date, previousStatus } : undefined;
}

function visaClassesOf(value: unknown): Partial<Record<PriorVisaYear, string>> | undefined {
  if (!isRecord(value)) return undefined;
  const entries = PRIOR_VISA_YEARS.map((year) => [year, textOf(value[year])] as const).filter(
    (entry): entry is readonly [PriorVisaYear, string] => entry[1] !== undefined,
  );
  return Object.fromEntries(entries);
}

const yearsOf = (value: unknown): number[] | undefined =>
  Array.isArray(value) ? value.filter((year): year is number => Number.isInteger(year)) : undefined;

/* The recorded answers, each kept only when it has the right type. */
function answersOf(row: Record<string, unknown>): Partial<ExemptIndividualFactValue> {
  return {
    basis: basisOf(row.basis),
    visaType: textOf(row.visaType),
    entryDate: dateOf(row.entryDate),
    currentStatus: textOf(row.currentStatus),
    statusChange: statusChangeOf(row.statusChange),
    citizenshipCountries: textOf(row.citizenshipCountries),
    passportCountries: textOf(row.passportCountries),
    passportNumbers: textOf(row.passportNumbers),
    daysPresent2025: daysOf(row.daysPresent2025),
    daysPresent2024: daysOf(row.daysPresent2024),
    daysPresent2023: daysOf(row.daysPresent2023),
    daysExcluded2025: daysOf(row.daysExcluded2025),
    daysNotCounted2024: daysOf(row.daysNotCounted2024),
    daysNotCounted2023: daysOf(row.daysNotCounted2023),
    otherDaysNotCounted2025: daysOf(row.otherDaysNotCounted2025),
    residentDuring2024: flagOf(row.residentDuring2024),
    residencyStartingDate: dateOf(row.residencyStartingDate),
    residencyEndsIn2025: flagOf(row.residencyEndsIn2025),
    institution: textOf(row.institution),
    programDirector: textOf(row.programDirector),
    visaClassByYear: visaClassesOf(row.visaClassByYear),
    priorExemptYears: yearsOf(row.priorExemptYears),
    foreignEmployerException: flagOf(row.foreignEmployerException),
    noIntentToResidePermanently: flagOf(row.noIntentToResidePermanently),
    appliedForPermanentResidence: flagOf(row.appliedForPermanentResidence),
    permanentResidenceExplanation: textOf(row.permanentResidenceExplanation),
    sportsEvents: textOf(row.sportsEvents),
    charities: textOf(row.charities),
    medicalCondition: textOf(row.medicalCondition),
    intendedDepartureDate: dateOf(row.intendedDepartureDate),
    actualDepartureDate: dateOf(row.actualDepartureDate),
    knownPreexistingCondition: flagOf(row.knownPreexistingCondition),
  };
}

/* The taxpayer's fact, then the spouse's: the order of the Forms 8843. */
export function getExemptIndividualFacts(facts: ReadonlyArray<FactRow>): ExemptIndividualFact[] {
  const owners: ExemptIndividualOwner[] = ["taxpayer", "spouse"];
  return owners.flatMap((owner) => {
    const key = EXEMPT_INDIVIDUAL_FACT_KEYS[owner];
    const row = facts.find(
      (each) => each.category === EXEMPT_INDIVIDUAL_CATEGORY && each.key === key,
    );
    if (row === undefined) return [];
    return [{ key, owner, value: isRecord(row.value) ? answersOf(row.value) : {} }];
  });
}
