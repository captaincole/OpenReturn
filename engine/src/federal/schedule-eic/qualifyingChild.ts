/*
 * The EIC's qualifying child, from irs-1040-inst-2025::sec::step-2-2::b01: the
 * relationship test (the same list as the child tax credit), the age test
 * (under 19 and younger than the taxpayer, or the spouse on a joint return;
 * under 24, a full-time student and younger; or any age and permanently and
 * totally disabled) and the residency
 * test (lived with the taxpayer in the United States more than half the year).
 * The joint return test is Cade's conversation: a dependent fact is a person
 * the taxpayer claims. Undefined while an answer the test needs is missing.
 */

import { birthMonthIn } from "../../birthDate.js";
import {
  SPOUSE_KEYS,
  ageAtYearEnd,
  getDependentFacts,
  hasWorkValidSsn,
  isQualifyingChildRelationship,
  livedWithTaxpayerOverHalfYear,
  type DependentFact,
  type DependentFactValue,
} from "../../facts/index.js";
import { filingStatusOf, text, type ResolverInputs } from "../../resolverInputs.js";

/* Resolvers see no tax year; Schedule 8812 pins its age rules to 2025 the same way. */
export const TAX_YEAR = 2025;

/* MM/DD/YYYY as a sortable number (YYYYMMDD); undefined when unreadable. */
function dateKey(date: string | undefined): number | undefined {
  const parts = date?.trim().split("/").map(Number);
  if (parts?.length !== 3 || parts.some((part) => !Number.isFinite(part))) return undefined;
  const [month, day, year] = parts as [number, number, number];
  return year * 10000 + month * 100 + day;
}

/* Born after the other person (younger); undefined when either date is unknown. */
export function isYoungerThan(
  dob: string | undefined,
  otherDob: string | undefined,
): boolean | undefined {
  const born = dateKey(dob);
  const otherBorn = dateKey(otherDob);
  return born === undefined || otherBorn === undefined ? undefined : born > otherBorn;
}

/* The four-digit year of an MM/DD/YYYY date; undefined when unreadable. */
export function birthYear(dob: string | undefined): string | undefined {
  const year = dob?.trim().split("/")[2];
  return dateKey(dob) === undefined || year?.length !== 4 ? undefined : year;
}

/* Younger than any of the filers (the taxpayer, and the spouse on a joint return). */
function youngerThanAFiler(
  dob: string | undefined,
  filerDobs: ReadonlyArray<string | undefined>,
): boolean | undefined {
  const answers = filerDobs.map((filerDob) => isYoungerThan(dob, filerDob));
  if (answers.includes(true)) return true;
  return answers.includes(undefined) ? undefined : false;
}

/*
 * Schedule EIC line 2: a child born and died in the tax year without an SSN
 * satisfies the SSN requirement ("enter 'Died' on this line", section 32(c)(3)(D)(ii),
 * irs-1040seic-face-2025::sec::face-page-1::b02). Matches dependentStatus.ts.
 */
export function bornAndDiedInTaxYear(
  child: DependentFactValue,
  taxYear: number = TAX_YEAR,
): boolean {
  return (
    birthMonthIn(child.dob, taxYear) !== undefined &&
    birthMonthIn(child.dateOfDeath, taxYear) !== undefined
  );
}

/*
 * "If a child didn't have an SSN issued on or before the due date of your
 * return (including extensions), you can't count that child as a qualifying
 * child in figuring the amount of the EIC" (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b12),
 * and "The qualifying child's social security card says 'Not valid for
 * employment'" is one of the cases (irs-pub-596-2025::sec::joint-return-test::b03):
 * an SSN the dependent's answer marks not valid does not count (facts-2,
 * schedule-eic-2). The child stays a qualifying child (step3, schedule-eic-3).
 */
export function hasEicChildSsn(child: DependentFactValue, taxYear: number = TAX_YEAR): boolean {
  if (child.ssn !== undefined) return hasWorkValidSsn(child);
  return bornAndDiedInTaxYear(child, taxYear);
}

function passesAgeTest(
  child: DependentFactValue,
  filerDobs: ReadonlyArray<string | undefined>,
  taxYear: number,
): boolean | undefined {
  if (child.permanentlyDisabled === true) return true;
  const age = ageAtYearEnd(child.dob, taxYear);
  if (age === undefined) return undefined;
  const younger = youngerThanAFiler(child.dob, filerDobs);
  /*
   * Section 152(c)(3)(B): permanent and total disability overrides age and "younger than you",
   * so when younger === false fall through to check permanentlyDisabled instead of returning false.
   */
  if (age < 19 && younger !== false) return younger;
  if (age >= 19 && age < 24 && younger !== false) {
    if (child.fullTimeStudent === undefined) return undefined;
    if (child.fullTimeStudent) return younger;
  }
  return child.permanentlyDisabled === undefined ? undefined : false;
}

/* filerDobs: the taxpayer's date of birth, and the spouse's on a joint return. */
export function isEicQualifyingChild(
  child: DependentFactValue,
  filerDobs: ReadonlyArray<string | undefined>,
  taxYear: number,
): boolean | undefined {
  if (!isQualifyingChildRelationship(child.relationship)) return false;
  const overHalfYear = livedWithTaxpayerOverHalfYear(child, taxYear);
  const residency =
    overHalfYear === undefined || child.livedInUs === undefined
      ? undefined
      : overHalfYear && child.livedInUs;
  if (residency === false) return false;
  const age = passesAgeTest(child, filerDobs, taxYear);
  if (age === false) return false;
  return age === undefined || residency === undefined ? undefined : true;
}

export interface EicQualifyingChildren {
  /** Dependents who pass isEicQualifyingChild, in the order recorded. */
  children: DependentFact[];
  /** The qualifying children with an SSN. */
  withSsn: DependentFact[];
  /** The dependents whose test is still open (an answer it needs is missing). */
  open: DependentFact[];
  childrenOpen: boolean;
}

/* The dependents' EIC tests, against the taxpayer's age (and the spouse's on a joint return). */
export function eicQualifyingChildren(inputs: ResolverInputs): EicQualifyingChildren {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const filerDobs = [
    text(inputs, "identity.dob"),
    ...(joint ? [text(inputs, SPOUSE_KEYS.dob)] : []),
  ];
  const tests = getDependentFacts(inputs.facts).map((fact) => ({
    fact,
    qualifies: isEicQualifyingChild(fact.dependent, filerDobs, TAX_YEAR),
  }));
  const children = tests.filter((test) => test.qualifies === true).map((test) => test.fact);
  const open = tests.filter((test) => test.qualifies === undefined).map((test) => test.fact);
  return {
    children,
    withSsn: children.filter((child) => hasEicChildSsn(child.dependent, TAX_YEAR)),
    open,
    childrenOpen: open.length > 0,
  };
}

// Schedule EIC, line 1: "you have to list only three to get the maximum credit."
const SCHEDULE_EIC_COLUMNS = 3;

/*
 * The children Schedule EIC lists, in the order recorded. Line 2: the child must
 * have an SSN "unless the child was born and died in 2025 or you are claiming
 * the self-only EIC"; page 2: for the self-only EIC, "Complete line 1 and lines
 * 2 through 6 for Child 1." So the children with SSNs (or born and died in
 * 2025, up to three) when any qualifies, else one child.
 */
export function scheduleEicChildren<T extends { dependent: DependentFactValue }>(
  children: readonly T[],
): T[] {
  const withSsn = children.filter((child) => hasEicChildSsn(child.dependent, TAX_YEAR));
  return withSsn.length > 0 ? withSsn.slice(0, SCHEDULE_EIC_COLUMNS) : children.slice(0, 1);
}
