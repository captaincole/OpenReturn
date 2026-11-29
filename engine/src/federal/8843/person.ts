/*
 * One person's Form 8843: the stated answers, the answers still needed, the
 * lines the engine figures (lines.ts), and the return the form goes with.
 */

import type {
  ExemptIndividualFact,
  ExemptIndividualFactValue,
  ExemptIndividualOwner,
} from "../../facts/index.js";
import {
  FIRST_DAY_OF_TAX_YEAR,
  line12Yes,
  line4b,
  line8Yes,
  residency2025,
  studentMayExclude,
  substantialPresence,
  teacherMayExclude,
  type Residency2025,
  type SubstantialPresence,
} from "./lines.js";

type Answers = Partial<ExemptIndividualFactValue>;

export interface Form8843Person {
  key: string;
  owner: ExemptIndividualOwner;
  value: Answers;
  /* The answers the form needs that the fact does not hold. */
  missing: string[];
  /* The person may exclude the claimed days; undefined while an answer is needed. */
  mayExclude?: boolean;
  /* Line 4b as printed. */
  line4b?: number;
  /* Part II line 8 and Part III line 12: Yes (true) or No (false). */
  line8Yes?: boolean;
  line12Yes?: boolean;
  presence?: SubstantialPresence;
  residency?: Residency2025;
  /* Why the stated days cannot be printed: more days excluded than present. */
  daysGap?: string;
}

const TOO_MANY_DAYS =
  "Line 4b states more days excluded than line 4a's days present in 2025; the days cannot both be right.";

/* The visa class letter of the current status: "Q-1" is a Q visa (part-ii-teachers-and-trainees-2::b02). */
export const holdsQVisa = (value: Answers): boolean =>
  value.currentStatus?.charAt(0).toUpperCase() === "Q";

const isTeacherOrTrainee = (value: Answers) =>
  value.basis === "teacher" || value.basis === "trainee";

/* Part I: every entry, because a form filed alone "must complete all entries" (specific-instructions::b01). */
function partIAnswers(value: Answers): Array<[string, unknown]> {
  return [
    ["basis", value.basis],
    ["visaType", value.visaType],
    ["entryDate", value.entryDate],
    ["currentStatus", value.currentStatus],
    ["citizenshipCountries", value.citizenshipCountries],
    ["passportCountries", value.passportCountries],
    ["passportNumbers", value.passportNumbers],
    ["daysPresent2025", value.daysPresent2025],
    ["daysPresent2024", value.daysPresent2024],
    ["daysPresent2023", value.daysPresent2023],
    ["daysExcluded2025", value.daysExcluded2025],
    ["daysNotCounted2024", value.daysNotCounted2024],
    ["daysNotCounted2023", value.daysNotCounted2023],
  ];
}

/* The part of the form that applies (part-ii-teachers-and-trainees-2::b02 to part-v::b01). */
function partAnswers(value: Answers): Array<[string, unknown]> {
  const qVisa = holdsQVisa(value);
  if (value.basis === "teacher" && !qVisa) {
    return [
      ["institution", value.institution],
      ["priorExemptYears", value.priorExemptYears],
    ];
  }
  if (isTeacherOrTrainee(value)) {
    return [
      ["programDirector", value.programDirector],
      ["priorExemptYears", value.priorExemptYears],
    ];
  }
  if (value.basis === "student") {
    const needed: Array<[string, unknown]> = [
      ["programDirector", value.programDirector],
      ["priorExemptYears", value.priorExemptYears],
      ["appliedForPermanentResidence", value.appliedForPermanentResidence],
    ];
    if (!qVisa) needed.push(["institution", value.institution]);
    if (value.appliedForPermanentResidence === true) {
      needed.push(["permanentResidenceExplanation", value.permanentResidenceExplanation]);
    }
    return needed;
  }
  if (value.basis === "professional_athlete") {
    return [
      ["sportsEvents", value.sportsEvents],
      ["charities", value.charities],
    ];
  }
  if (value.basis === "medical_condition") {
    return [
      ["medicalCondition", value.medicalCondition],
      ["intendedDepartureDate", value.intendedDepartureDate],
      ["actualDepartureDate", value.actualDepartureDate],
    ];
  }
  return [];
}

/* May the person exclude the days? undefined while the answer it turns on is missing. */
function mayExcludeOf(value: Answers): boolean | undefined {
  if (isTeacherOrTrainee(value)) {
    return value.priorExemptYears === undefined
      ? undefined
      : teacherMayExclude(value.priorExemptYears, value.foreignEmployerException);
  }
  if (value.basis === "student") {
    return value.priorExemptYears === undefined
      ? undefined
      : studentMayExclude(value.priorExemptYears, value.noIntentToResidePermanently);
  }
  return value.basis === undefined ? undefined : true;
}

/* The answer a limit still needs: the Exception or the line 12 statement. */
function limitAnswer(value: Answers, mayExclude: boolean | undefined): string[] {
  if (mayExclude !== undefined || value.priorExemptYears === undefined) return [];
  return [isTeacherOrTrainee(value) ? "foreignEmployerException" : "noIntentToResidePermanently"];
}

function presenceOf(
  value: Answers,
  printed4b: number | undefined,
): SubstantialPresence | undefined {
  const { daysPresent2025, daysPresent2024, daysPresent2023 } = value;
  const { daysNotCounted2024, daysNotCounted2023 } = value;
  if (
    printed4b === undefined ||
    daysPresent2025 === undefined ||
    daysPresent2024 === undefined ||
    daysPresent2023 === undefined ||
    daysNotCounted2024 === undefined ||
    daysNotCounted2023 === undefined
  ) {
    return undefined;
  }
  return substantialPresence({
    daysPresent2025,
    daysPresent2024,
    daysPresent2023,
    daysExcluded2025: printed4b,
    otherDaysNotCounted2025: value.otherDaysNotCounted2025 ?? 0,
    daysNotCounted2024,
    daysNotCounted2023,
  });
}

/* The return the form goes with, and the residency answer it still needs (lines.ts residency2025). */
function residencyOf(
  value: Answers,
  presence: SubstantialPresence | undefined,
): { residency?: Residency2025; needed: string[] } {
  if (presence === undefined) return { needed: [] };
  const startDate = value.residencyStartingDate;
  const residency = residency2025(
    presence.met,
    value.residentDuring2024,
    value.residencyEndsIn2025 === true,
    startDate === undefined ? undefined : startDate === FIRST_DAY_OF_TAX_YEAR,
  );
  if (residency !== undefined || !presence.met) return { residency, needed: [] };
  return {
    needed: [
      value.residentDuring2024 === undefined ? "residentDuring2024" : "residencyStartingDate",
    ],
  };
}

export function form8843Person(fact: ExemptIndividualFact): Form8843Person {
  const { value } = fact;
  const mayExclude = mayExcludeOf(value);
  const claimed = value.daysExcluded2025;
  const printed4b =
    claimed === undefined || mayExclude === undefined ? undefined : line4b(claimed, mayExclude);
  const tooMany =
    printed4b !== undefined &&
    value.daysPresent2025 !== undefined &&
    printed4b > value.daysPresent2025;
  const presence = tooMany ? undefined : presenceOf(value, printed4b);
  const { residency, needed: residencyAnswer } = residencyOf(value, presence);
  const missing = [...partIAnswers(value), ...partAnswers(value)]
    .filter(([, answer]) => answer === undefined)
    .map(([name]) => name);
  const years = value.priorExemptYears;
  return {
    key: fact.key,
    owner: fact.owner,
    value,
    missing: [...missing, ...limitAnswer(value, mayExclude), ...residencyAnswer],
    mayExclude,
    line4b: printed4b,
    line8Yes: isTeacherOrTrainee(value) && years ? line8Yes(years) : undefined,
    line12Yes: value.basis === "student" && years ? line12Yes(years) : undefined,
    presence,
    residency,
    daysGap: tooMany ? TOO_MANY_DAYS : undefined,
  };
}

/* The person files the form: a claim of days the person may exclude, or one still missing an answer. */
export const claimsDays = (person: Form8843Person): boolean =>
  person.mayExclude !== false && person.value.daysExcluded2025 !== 0;
