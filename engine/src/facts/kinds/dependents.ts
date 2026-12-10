/*
 * One fact per dependent the taxpayer claims (the 1040 Dependents table, Schedule
 * 8812 lines 4 and 6, CA 540 line 10). The engine checks the tests the fact
 * answers (dependentStatus.ts): a qualifying child by relationship, age,
 * "younger than you" and residency, else a qualifying relative by
 * relationship and gross income. The support tests stay Cade's questions. A
 * child whose custodial parent (this taxpayer) released the claim on Form 8332
 * (releasedToNoncustodialParent) is recorded too, because the child still
 * counts for head of household, the earned income credit and the dependent
 * care credit; that child is not claimed (getClaimedDependentFacts leaves it
 * out).
 */

import type { TaxFactRow } from "../rows.js";

type FactRow = { key: string; value: unknown; category: string };

export interface DependentFactValue {
  firstName: string;
  lastName: string;
  /* The person's SSN (Schedule 8812: the child tax credit needs one valid for employment). */
  ssn?: string;
  /*
   * True when the SSN is not valid for employment ("Not Valid for Employment"
   * on the card, or "Valid for Work Only With DHS Authorization" with the
   * authorization expired) or was issued after the due date of the return.
   * Absent: the SSN counts as valid (workValidSsn.ts, facts-2).
   */
  ssnNotValidForEmployment?: boolean;
  /* An ITIN or ATIN when there is no SSN (enough for the credit for other dependents). */
  tin?: string;
  /* As the 1040 prints it: "Daughter", "Son", "Niece", "Parent". */
  relationship: string;
  dob?: string; // MM/DD/YYYY
  monthsLivedWithYou?: number;
  /*
   * MM/DD/YYYY: the date in the tax year the child was adopted, lawfully placed
   * for adoption, or placed as an eligible foster child. The half-year test then
   * counts from that date (1040 instructions, Definitions and Special Rules).
   */
  placedWithYou?: string;
  livedInUs?: boolean;
  usCitizenOrResident?: boolean;
  fullTimeStudent?: boolean;
  permanentlyDisabled?: boolean;
  /*
   * The person's gross income for the year (FTB 3532 line 4; the qualifying
   * relative test: "Who had gross income of less than $5,200 in 2025",
   * irs-1040-inst-2025::sec::is-your-qualifying-relative::b01). Asked when the
   * person is not the taxpayer's qualifying child.
   */
  grossIncome?: number;
  /*
   * Part of grossIncome earned for services at a sheltered workshop, which the
   * gross income test leaves out for a permanently and totally disabled
   * person (irs-pub-501-2025::sec::gross-income-test::b02; section 152(d)(4)).
   * Asked only for a disabled qualifying relative with gross income of $5,200
   * or more.
   */
  shelteredWorkshopIncome?: number;
  /*
   * Days the person lived with the taxpayer during the year, by the FTB 3532 line 5
   * rules (a married filer counts half the days the spouse also lived there).
   */
  daysLivedWithYou?: number;
  /*
   * Form 8862 line 7: the days of the year the child lived with the taxpayer in
   * the United States, temporary absences counted as time lived there
   * (irs-8862-inst-2025::sec::line-7::b02). Asked only when Form 8862 claims the
   * EIC for the child and the months do not settle it (not 12 months, and not
   * born or died during the year).
   */
  daysLivedWithYouInUs?: number;
  /*
   * MM/DD/YYYY: the date the person died, when that was during the tax year.
   * Absent: alive at the end of the year. The half-year test then counts to
   * that date (1040 instructions, Definitions and Special Rules), and Form 8862
   * line 8 prints its month and day.
   */
  dateOfDeath?: string;
  /*
   * A child who lived with the taxpayer half the year or less: true when the
   * custodial parent released the claim on Form 8332 (1040 instructions,
   * children of divorced or separated parents), which gives this parent the
   * child tax credit. True also counts when the months say more than half:
   * the custodial parent is the one with "the greater number of nights"
   * (26 CFR 1.152-4(d)(1)), which months do not show. A release does not
   * apply under a multiple support agreement (form8332ReleaseApplies).
   */
  form8332Release?: boolean;
  /*
   * A child by relationship and age who lived with the taxpayer half the year
   * or less, with no Form 8332 release: true when the child is the qualifying
   * child of the person the child lived with, who is a "taxpayer" (must file a
   * return, or files one for more than a refund of withholding or estimated
   * tax). False: "a person isn't a taxpayer if the person isn't required to
   * file a U.S. income tax return and either doesn't file such a return or
   * files only to get a refund" (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01),
   * so the child can be this taxpayer's qualifying relative. Asked only then,
   * and for such a child claimed under a multiple support agreement (Form 2120).
   */
  qualifyingChildOfAnotherTaxpayer?: boolean;
  /*
   * A child who lived with the taxpayer more than half the year: true when the
   * taxpayer, as the custodial parent, released the claim for 2025 to the other
   * parent (signed Form 8332 Part I or II, or a pre-1985 decree lets the other
   * parent claim the child). "If conditions (1) through (4) apply, only the
   * noncustodial parent can claim the child for purposes of the child tax
   * credit and credit for other dependents" (irs-1040-inst-2025::sec::
   * definitions-and-special-rules::b02), and "The custodial parent ... can
   * claim the child for the earned income credit and these other benefits"
   * (::b03). So the child is not on this return's Dependents table and earns
   * neither credit, but stays a qualifying child for head of household, the
   * earned income credit and the dependent care credit. Absent: no release.
   */
  releasedToNoncustodialParent?: boolean;
  /*
   * True when the taxpayer did not pay over half of this qualifying relative's
   * support and claims the person under a multiple support agreement (Form
   * 2120; the form2120.<slug> fact holds the support). Absent: the usual
   * support test, the taxpayer paid over half (irs-1040-inst-2025::sec::is-your-qualifying-relative::b02).
   */
  multipleSupportAgreement?: boolean;
  /*
   * A child who is not a U.S. citizen, national or resident alien and lived
   * with the taxpayer all year: true when the child is the taxpayer's adopted
   * child (or lawfully placed for adoption) and the taxpayer is a U.S. citizen
   * or U.S. national. "If you are a U.S. citizen or U.S. national and your
   * adopted child lived with you all year as a member of your household,
   * that child meets the requirement to be a U.S. citizen"
   * (irs-1040-inst-2025::sec::definitions-and-special-rules::b05; section
   * 152(b)(3)(B)). Asked only then.
   */
  adoptedByCitizen?: boolean;
  /*
   * A person who is not a U.S. citizen, national or resident alien: true when
   * the person was a resident of Canada or Mexico. "Was your qualifying
   * relative a U.S. citizen, U.S. national, U.S. resident alien, or a resident
   * of Canada or Mexico?" (irs-1040-inst-2025::sec::yes-continue-no-stop-4::b01;
   * section 152(b)(3)). Asked for a relative claimed under a multiple support
   * agreement (Form 2120, condition 4).
   */
  residentOfCanadaOrMexico?: boolean;
  /*
   * True when the person filed a 2025 joint return with a spouse for more than
   * a refund of withholding or estimated tax: "An individual shall not be
   * treated as a dependent of a taxpayer ... if such individual has made a
   * joint return with the individual's spouse" (usc-26-2025::sec::s152::b-2;
   * Pub 501, joint return test). Asked for a relative claimed under a multiple
   * support agreement (Form 2120, condition 4).
   */
  filedJointReturn?: boolean;
  /*
   * A person who is no relative and lived with the taxpayer all year: true when
   * the relationship violated local law ("An individual shall not be treated
   * as a member of the taxpayer's household if ... the relationship between
   * such individual and the taxpayer is in violation of local law",
   * usc-26-2025::sec::s152::f-3). Asked for such a person claimed under a
   * multiple support agreement (Form 2120, condition 4).
   */
  relationshipViolatesLocalLaw?: boolean;
}

export interface DependentFact {
  dependentSlug: string;
  dependent: DependentFactValue;
  sourceFact: FactRow;
}

const DEPENDENT_CATEGORY = "dependents";
const DEPENDENT_KEY_RE = /^dependent\.([^.]+)$/;

export function makeDependentFactKey(dependentSlug: string): string {
  return `dependent.${dependentSlug}`;
}

export function isDependentFactKey(key: string): boolean {
  return DEPENDENT_KEY_RE.test(key);
}

export function isDependentFact(fact: TaxFactRow): boolean {
  return fact.category === DEPENDENT_CATEGORY && DEPENDENT_KEY_RE.test(fact.key);
}

export function parseDependentFact(fact: FactRow): DependentFact | null {
  const match = DEPENDENT_KEY_RE.exec(fact.key);
  if (!match || fact.category !== DEPENDENT_CATEGORY) return null;
  return {
    dependentSlug: match[1]!,
    dependent: fact.value as DependentFactValue,
    sourceFact: fact,
  };
}

/* Every dependent fact, in the order recorded: a released child too (the qualifying-child tests read them all). */
export function getDependentFacts(facts: ReadonlyArray<FactRow>): DependentFact[] {
  return facts.map(parseDependentFact).filter((fact): fact is DependentFact => fact !== null);
}

/*
 * The Form 8332 release this taxpayer received, as the rules read it: "This
 * subsection shall not apply in any case where over one-half of the support
 * of the child is treated as having been received from a taxpayer under the
 * provision of subsection (d)(3)" (usc-26-2025::sec::s152::e-5; "If the
 * support of the child is determined under a multiple support agreement, this
 * special rule does not apply, and this form should not be used",
 * irs-8332-form-2025::sec::special-rule-for-children-of::b03). So with
 * multipleSupportAgreement the release is false; otherwise the answer.
 */
export function form8332ReleaseApplies(dependent: DependentFactValue): boolean | undefined {
  return dependent.multipleSupportAgreement === true ? false : dependent.form8332Release;
}

/* A child the taxpayer released to the other parent is not the taxpayer's dependent. */
export function isClaimedDependent(dependent: DependentFactValue): boolean {
  return dependent.releasedToNoncustodialParent !== true;
}

/*
 * The age test of a qualifying child (1040 instructions, Who Qualifies as Your
 * Dependent, Step 1, irs-1040-inst-2025::sec::who-qualifies-as-your::b02):
 * "Under age 19 at the end of 2025", or "Under age 24 at the end of 2025, a
 * full-time student", or "Any age and permanently and totally disabled".
 * "Younger than you" needs the filers' dates of birth (dependentStatus.ts).
 * Undefined while the student or disability answer the test needs is missing.
 */
export function passesQualifyingChildAgeTest(
  dependent: DependentFactValue,
  taxYear: number,
): boolean | undefined {
  if (dependent.permanentlyDisabled === true) return true;
  const age = ageAtYearEnd(dependent.dob, taxYear);
  if (age === undefined) return undefined;
  if (age < 19) return true;
  if (age < 24 && dependent.fullTimeStudent === true) return true;
  if (age < 24 && dependent.fullTimeStudent === undefined) return undefined;
  return dependent.permanentlyDisabled === undefined ? undefined : false;
}

/*
 * The relationships that make a qualifying child (1040 instructions, Who Qualifies
 * as Your Dependent, Step 1): a child, stepchild, foster child, sibling, half or
 * step sibling, or a descendant of any of them. An adopted child is the
 * taxpayer's own child. Spelled as the 1040 prints them, hyphens as spaces
 * (normalizeRelationship).
 */
export const QUALIFYING_CHILD_RELATIONSHIPS: ReadonlySet<string> = new Set([
  "son",
  "daughter",
  "child",
  "adopted son",
  "adopted daughter",
  "adopted child",
  "stepson",
  "stepdaughter",
  "stepchild",
  "foster child",
  "brother",
  "sister",
  "half brother",
  "half sister",
  "stepbrother",
  "stepsister",
  "grandson",
  "granddaughter",
  "grandchild",
  "great grandson",
  "great granddaughter",
  "great grandchild",
  "niece",
  "nephew",
  "grandniece",
  "grandnephew",
  "great niece",
  "great nephew",
]);

/* A relationship as the lists here spell it: lower case, hyphens as spaces, single spaces. */
export function normalizeRelationship(relationship: string): string {
  return relationship
    .toLowerCase()
    .replaceAll("-", " ")
    .split(" ")
    .filter((word) => word !== "")
    .join(" ");
}

/*
 * IRC section 152(c)(2) and (f)(1) qualifying-child relationships after
 * normalizeRelationship: child/adopted/eligible-foster/step child,
 * sibling/half-sibling/stepsibling, and any descendant of any of them (any
 * number of "great" generations, spaced or hyphenated/joined prefixes).
 */
const QUALIFYING_CHILD_PATTERNS: readonly RegExp[] = [
  /^(?:(?:adopted|eligible foster|foster) |step ?)?(?:son|daughter|child)$/,
  /^(?:(?:half|step) ?)?(?:brother|sister)$/,
  /^(?:(?:adopted|eligible foster|foster) |step ?)?(?:great ?)*(?:step ?)?grand ?(?:son|daughter|child)$/,
  /^(?:(?:half|step) ?)?(?:great ?)*(?:(?:half|step) ?)?(?:grand ?)?(?:niece|nephew)$/,
];

export function isQualifyingChildRelationship(relationship: string): boolean {
  const normalized = normalizeRelationship(relationship);
  return (
    QUALIFYING_CHILD_RELATIONSHIPS.has(normalized) ||
    QUALIFYING_CHILD_PATTERNS.some((pattern) => pattern.test(normalized))
  );
}

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

function parseDate(raw: string | undefined): CalendarDate | undefined {
  if (raw === undefined) return undefined;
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
  return { year, month, day };
}

const MS_PER_DAY = 86_400_000;
const utcDay = (date: CalendarDate): number =>
  Date.UTC(date.year, date.month - 1, date.day) / MS_PER_DAY;

/* Age on December 31 of the tax year; undefined when the date of birth is unknown or unreadable. */
export function ageAtYearEnd(dob: string | undefined, taxYear: number): number | undefined {
  const born = parseDate(dob);
  return born === undefined ? undefined : taxYear - born.year;
}

/*
 * Row (5)(a) of the Dependents table: lived with the taxpayer more than half the
 * year. A child born or who died during the year counts the days it was alive,
 * and a child adopted or placed during the year counts the days since the
 * placement (1040 instructions, Definitions and Special Rules: the home was the
 * person's home for more than half the time the person was alive, or since the
 * person was adopted or placed). Compares exact days when stated on a partial
 * year (or when months are absent), else months scaled against the year's days
 * (which equals months > 6 for a full year). Undefined while an answer is missing.
 */
export function livedWithTaxpayerOverHalfYear(
  dependent: DependentFactValue,
  taxYear: number,
): boolean | undefined {
  const born = parseDate(dependent.dob);
  if (born === undefined) return undefined;
  const placed = parseDate(dependent.placedWithYou);
  const died = parseDate(dependent.dateOfDeath);
  const yearStart = utcDay({ year: taxYear, month: 1, day: 1 });
  const yearEnd = utcDay({ year: taxYear, month: 12, day: 31 });
  const daysInYear = yearEnd - yearStart + 1;
  const startDay = Math.max(
    yearStart,
    utcDay(born),
    placed === undefined ? yearStart : utcDay(placed),
  );
  const endDay = died?.year === taxYear ? Math.min(yearEnd, utcDay(died)) : yearEnd;
  const daysInScope = endDay - startDay + 1;
  if (daysInScope <= 0) return false;
  const partialYear = daysInScope < daysInYear;
  if (
    dependent.daysLivedWithYouInUs !== undefined &&
    (partialYear || dependent.monthsLivedWithYou === undefined)
  ) {
    return dependent.daysLivedWithYouInUs * 2 > daysInScope;
  }
  if (dependent.monthsLivedWithYou === undefined) return undefined;
  // months * (daysInYear / 12) > daysInScope / 2  <=>  months * daysInYear > daysInScope * 6
  return dependent.monthsLivedWithYou * daysInYear > daysInScope * 6;
}
