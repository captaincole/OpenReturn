/*
 * FTB 3532 Parts II and III: the qualifying person and the answers about them,
 * from the dependent facts and the head of household answers.
 */

import { birthMonthIn } from "../../../birthDate.js";
import { statedClaimable } from "../../../claimable/claimableAsDependent.js";
import {
  ageAtYearEnd,
  claimantOf,
  dependentStatus,
  form8332ReleaseApplies,
  getDependentFacts,
  HEAD_OF_HOUSEHOLD_KEYS,
  isTaxpayersQualifyingChild,
  makeDependentFactKey,
  normalizeRelationship,
  passesGrossIncomeTest,
  QUALIFYING_CHILD_RELATIONSHIPS,
  type CaHohMaritalStatus,
  type DependentFactValue,
  type LivedWithSpousePeriod,
} from "../../../facts/index.js";
import { roundDollars } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";

export const TAX_YEAR = 2025;
const DAYS_IN_2025 = 365;
const MIN_DAYS_HALF_YEAR_2025 = 183;
const SECOND_HALF_START_MS = Date.UTC(TAX_YEAR, 6, 1); // July 1, 2025
const SECOND_HALF_END_MS = Date.UTC(TAX_YEAR, 11, 31); // December 31, 2025

export interface QualifyingPerson {
  factKey: string;
  dependent: DependentFactValue;
  /** False when the person fails the qualifying-child tests (so qualifying-relative rules apply). */
  isQualifyingChild?: boolean;
}

/*
 * The qualifying person: the dependent the answer names, else the only dependent
 * on the return. `gap` says why the engine cannot name one; `waits` is true while
 * the return has more than one dependent and no answer names one.
 */
export function findQualifyingPerson(inputs: ResolverInputs): {
  person?: QualifyingPerson;
  waits: boolean;
  gap?: string;
} {
  const dependents = getDependentFacts(inputs.facts);
  const named = inputs.factByKey.get(HEAD_OF_HOUSEHOLD_KEYS.qualifyingPerson);
  if (typeof named === "string" && named !== "") {
    const match = dependents.find((fact) => fact.dependentSlug === named);
    return match
      ? {
          person: { factKey: makeDependentFactKey(named), dependent: match.dependent },
          waits: false,
        }
      : {
          waits: false,
          gap: `The qualifying person "${named}" is not a recorded dependent; a qualifying person who is not a dependent has no fact yet.`,
        };
  }
  if (dependents.length === 1) {
    const only = dependents[0]!;
    return { person: { factKey: only.sourceFact.key, dependent: only.dependent }, waits: false };
  }
  if (dependents.length > 1) return { waits: true };
  return {
    waits: false,
    gap: "No dependent is recorded; a qualifying person who is not a dependent has no fact yet.",
  };
}

/*
 * Line 2's boxes, as the form's own text lists each relationship (the 1040
 * spellings too). Boxes a, b and c are the qualifying-child relationships
 * (QUALIFYING_CHILD_RELATIONSHIPS); d and e are qualifying relatives.
 */
const QUALIFYING_CHILD_BOXES: ReadonlyArray<[string, ReadonlyArray<string>]> = [
  [
    "child_or_stepchild",
    [
      "son",
      "daughter",
      "stepson",
      "stepdaughter",
      "child",
      "stepchild",
      "adopted son",
      "adopted daughter",
      "adopted child",
    ],
  ],
  [
    "grandchild_sibling_niece_nephew",
    [
      "grandchild",
      "grandson",
      "granddaughter",
      "brother",
      "sister",
      "half brother",
      "half sister",
      "stepbrother",
      "stepsister",
      "nephew",
      "niece",
    ],
  ],
  ["foster_child", ["foster child"]],
];
const QUALIFYING_RELATIVE_BOXES: ReadonlyArray<[string, ReadonlyArray<string>]> = [
  [
    "parent_or_stepparent",
    ["father", "mother", "stepfather", "stepmother", "parent", "stepparent"],
  ],
  [
    "other_relative",
    [
      "grandfather",
      "grandmother",
      "grandparent",
      "son in law",
      "daughter in law",
      "father in law",
      "mother in law",
      "brother in law",
      "sister in law",
      "uncle",
      "aunt",
    ],
  ],
];

const boxNaming = (boxes: ReadonlyArray<[string, ReadonlyArray<string>]>, words: string) =>
  boxes.find(([, names]) => names.includes(words))?.[0];

const CONSIDERED_UNMARRIED_BOXES: ReadonlySet<string> = new Set([
  "child_or_stepchild",
  "foster_child",
]);

export function isConsideredUnmarried(maritalStatus: CaHohMaritalStatus | undefined): boolean {
  return maritalStatus === "married_lived_apart" || maritalStatus === "married_lived_together";
}

/*
 * Line 2's option for the relationship, or the reason no box applies. A
 * qualifying-child relationship the form's line 2 text does not name (a
 * great-grandchild, a grandniece) has no box: neither the FTB 3532 instructions
 * (ca-3532-inst-2025::sec::line-2::b01) nor FTB Pub. 1540
 * (ftb-pub-1540-2025::sec::list-of-relatives::b01) assigns a line 2 box to
 * remote descendants. For a married/RDP filer considered unmarried (boxes 1e
 * and 1f), only a birth child, stepchild, adopted child, or eligible foster
 * child (boxes 2a and 2c) can qualify (IRC §§ 7703(b)(1), 152(f)(1);
 * ca-3532-inst-2025::sec::line-1::b02).
 */
export function relationshipBox(
  relationship: string,
  maritalStatus?: CaHohMaritalStatus,
): { box?: string; gap?: string } {
  const words = normalizeRelationship(relationship);
  const isChildRel = QUALIFYING_CHILD_RELATIONSHIPS.has(words);
  const box = isChildRel
    ? boxNaming(QUALIFYING_CHILD_BOXES, words)
    : boxNaming(QUALIFYING_RELATIVE_BOXES, words);
  if (!box) {
    return isChildRel
      ? {
          gap: `Line 2 names no box for a qualifying child who is a "${relationship}"; a person checks the box.`,
        }
      : { gap: `No line 2 box lists the relationship "${relationship}"; a person checks the box.` };
  }
  if (isConsideredUnmarried(maritalStatus) && !CONSIDERED_UNMARRIED_BOXES.has(box)) {
    return {
      gap: `A married/RDP filer considered unmarried (line 1e or 1f) must have a qualifying person who is a birth child, stepchild, adopted child, or eligible foster child; "${relationship}" does not qualify (IRC §§ 7703(b)(1), 152(f)(1); ca-3532-inst-2025::sec::line-1::b02).`,
    };
  }
  return { box };
}

/* Line 3: "If your qualifying person is age 19 or older in 2025, go to line 3a. If not, go to line 4." */
export function asksLines3aAnd3b(dependent: DependentFactValue): boolean | undefined {
  const age = ageAtYearEnd(dependent.dob, TAX_YEAR);
  return age === undefined ? undefined : age >= 19;
}

/* Line 3a: a full-time student under 24. Undefined while the student answer is missing for a person under 24. */
export function fullTimeStudentUnder24(dependent: DependentFactValue): boolean | undefined {
  const age = ageAtYearEnd(dependent.dob, TAX_YEAR);
  if (age === undefined) return undefined;
  if (age >= 24) return false;
  return dependent.fullTimeStudent;
}

const inTaxYear = (date: string | undefined) => birthMonthIn(date?.trim(), TAX_YEAR) !== undefined;

/*
 * Line 4 (ca-3532-inst-2025::sec::line-4::b01; IRC § 152(d)(4), CA R&TC § 17056):
 * the qualifying person's gross income, subtracting sheltered workshop income
 * (floored at 0) when the person is permanently and totally disabled. Returns
 * undefined while a disabled non-qualifying-child relative with gross income at
 * or above $5,200 is waiting on shelteredWorkshopIncome.
 */
export function qualifyingPersonGrossIncome(
  dependent: DependentFactValue,
  isQualifyingChild?: boolean,
): number | undefined {
  if (dependent.grossIncome === undefined) return undefined;
  if (isQualifyingChild === false && passesGrossIncomeTest(dependent) === undefined) {
    return undefined;
  }
  const excluded =
    dependent.permanentlyDisabled === true && dependent.shelteredWorkshopIncome !== undefined
      ? dependent.shelteredWorkshopIncome
      : 0;
  return roundDollars(Math.max(0, dependent.grossIncome - excluded));
}

/*
 * Line 5 (ca-3532-inst-2025::sec::line-5::b02, b04): the days the qualifying person
 * lived with the taxpayer. "In the event of a birth or death of your qualifying
 * person during the year, enter 365 days" (b04): a birth or death in 2025 is
 * 365 whatever days are stated. Otherwise the stated days, or twelve months in
 * the home is every day of the year, but only for a taxpayer who did not live
 * with a spouse/RDP during the year (boxes a, b, c, e): boxes d and f count
 * half the days the spouse/RDP also lived there, so they need the stated days.
 * Undefined while the days are not known.
 */
export function daysLivedWithTaxpayer(
  dependent: DependentFactValue,
  maritalStatus: CaHohMaritalStatus | undefined,
): number | undefined {
  if (inTaxYear(dependent.dob) || inTaxYear(dependent.dateOfDeath)) return DAYS_IN_2025;
  if (dependent.daysLivedWithYou !== undefined) return dependent.daysLivedWithYou;
  const countsEveryDay =
    maritalStatus !== undefined &&
    maritalStatus !== "divorced_or_separated" &&
    maritalStatus !== "married_lived_together";
  return countsEveryDay && dependent.monthsLivedWithYou === 12 ? DAYS_IN_2025 : undefined;
}

/* A strict MM/DD/YYYY calendar date as UTC epoch ms; undefined when missing or invalid. */
function parseUsCalendarDateMs(raw: string | undefined): number | undefined {
  if (typeof raw !== "string") return undefined;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw.trim());
  if (!match) return undefined;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return undefined;
  }
  return utc.getTime();
}

/*
 * Line 1f validation (IRC § 7703(b)(3); ca-3532-inst-2025::sec::line-1::b02,
 * ::sec::line-5::b03): at most two periods, each with valid MM/DD/YYYY calendar
 * dates where from <= to, and no period overlapping July 1–December 31, 2025.
 */
export function livedWithSpousePeriodsGap(
  periods: ReadonlyArray<LivedWithSpousePeriod>,
): string | undefined {
  if (periods.length > 2) {
    return "Line 1f has room for two periods; a third period has no place on the form.";
  }
  for (const period of periods) {
    const fromMs = parseUsCalendarDateMs(period?.from);
    const toMs = parseUsCalendarDateMs(period?.to);
    if (fromMs === undefined || toMs === undefined) {
      return "Line 1f requires valid MM/DD/YYYY calendar dates for each period lived with a spouse/RDP.";
    }
    if (fromMs > toMs) {
      return "Line 1f cohabitation period has a start date after its end date.";
    }
    if (fromMs <= SECOND_HALF_END_MS && toMs >= SECOND_HALF_START_MS) {
      return "A married/RDP filer who lived with their spouse/RDP at any time during the last six months of 2025 (July 1–December 31) cannot qualify for Head of Household (IRC § 7703(b)(3); ca-3532-inst-2025::sec::line-1::b02).";
    }
  }
  return undefined;
}

/*
 * Qualifying-person eligibility guard for Parts II–III: checks existing engine
 * facts that disqualify the selected dependent from being an HOH qualifying
 * person (IRC §§ 2(b), 152, 7703(b); ca-3532-inst-2025).
 */
export function qualifyingPersonGap(
  dependent: DependentFactValue,
  maritalStatus: CaHohMaritalStatus | undefined,
  inputs: ResolverInputs,
): string | undefined {
  if (form8332ReleaseApplies(dependent) === true) {
    return "A noncustodial parent cannot use a child claimed via Form 8332 release as a head of household qualifying person (IRC § 2(b)(1)(A)(i); ca-3532-inst-2025::sec::b-qualifications::b01).";
  }
  if (dependent.multipleSupportAgreement === true) {
    return "A dependent claimed under a multiple support agreement (Form 2120) cannot be a head of household qualifying person (IRC § 2(b)(3)(B)(ii); ca-3532-inst-2025::sec::b-qualifications::b01).";
  }
  const relWithStatus = relationshipBox(dependent.relationship, maritalStatus);
  if (isConsideredUnmarried(maritalStatus) && relWithStatus.box === undefined) {
    return relWithStatus.gap;
  }
  const claimant = claimantOf(inputs);
  const isQualifyingChild = isTaxpayersQualifyingChild(dependent, TAX_YEAR, claimant);
  // Line 6's answer, read from every form that asks it (claimable/claimableAsDependent.ts).
  const claimableAsDependent = statedClaimable(inputs, false).taxpayer === true;
  if (
    claimableAsDependent &&
    (isConsideredUnmarried(maritalStatus) || isQualifyingChild === false)
  ) {
    return "A taxpayer who can be claimed as a dependent by another cannot claim Head of Household as a considered-unmarried filer or through a qualifying relative (IRC §§ 152(b)(1), 2(b)(1)(A)(ii)/(B), 7703(b)(1)).";
  }
  if (isQualifyingChild === false && passesGrossIncomeTest(dependent) === false) {
    return "A qualifying relative with gross income of $5,200 or more (after any sheltered workshop exclusion) cannot be a head of household qualifying person (IRC § 152(d)(1)(B); ca-3532-inst-2025::sec::line-4::b01).";
  }
  if (
    isQualifyingChild === false &&
    dependent.usCitizenOrResident === false &&
    dependent.adoptedByCitizen !== true &&
    dependent.residentOfCanadaOrMexico === false
  ) {
    return "A qualifying relative who is not a U.S. citizen, U.S. national, or resident of the U.S., Canada, or Mexico (and not an adopted child under IRC § 152(b)(3)(B)) cannot be a head of household qualifying person (IRC § 152(b)(3); ca-3532-inst-2025::sec::b-qualifications::b01).";
  }
  if (dependentStatus(dependent, TAX_YEAR, claimant) === "not_dependent") {
    return "The selected person does not meet the requirements to be a qualifying child or qualifying relative (IRC §§ 2(b), 152; ca-3532-inst-2025::sec::line-2::b01).";
  }
  const isParentBox = relationshipBox(dependent.relationship).box === "parent_or_stepparent";
  const days = daysLivedWithTaxpayer(dependent, maritalStatus);
  if (!isParentBox && days !== undefined && days < MIN_DAYS_HALF_YEAR_2025) {
    return "A qualifying person other than a parent or stepparent must live with the taxpayer for more than half the year (at least 183 days in 2025; IRC § 2(b)(1)(A); ca-3532-inst-2025::sec::line-5::b01).";
  }
  return undefined;
}
