/*
 * Form 8844: one fact per employee of the taxpayer's own business or farm who
 * worked in an empowerment zone in 2025. The credit is "20% of the employer's
 * qualified zone wages (up to $15,000) paid or incurred during the calendar
 * year for services performed by an employee while the employee is a
 * qualified zone employee" (irs-8844-inst-2025::sec::general-instructions::b01).
 * The taxpayer states the wages from the payroll records and answers the
 * qualification questions; the engine applies the tests and the limit
 * (federal/8844/lines.ts).
 *
 * The credit lowers the wage deduction of the business that paid the wages
 * (irs-8844-inst-2025::sec::line-2::b01): Schedule C line 26 or Schedule F
 * line 22 (activitiesOnReturn.ts, farm.ts). A credit from a partnership or an
 * S corporation is not stated here: the K-1 fact holds it.
 */

import { countedWagesByFact, zoneGapOf } from "../../federal/8844/employers.js";
import {
  creditByEmployer,
  isQualifiedZoneEmployee,
  line1Of,
  line2Of,
  waitsOnDisabilityAnswer,
} from "../../federal/8844/lines.js";
import { workOpportunityCreditByActivity } from "./workOpportunity.js";

type FactRow = { key: string; value: unknown; category: string };

export interface EmpowermentZoneEmployeeFactValue {
  /* The employee's name, for the taxpayer's records. */
  name: string;
  /* The fact key of the business ("business.<id>") or farm ("farm.<id>") that employs the person. */
  employerKey: string;
  /*
   * The empowerment zone, as the instructions list it ("Fresno, CA";
   * irs-8844-inst-2025::sec::empowerment-zones::b01, ::b02). A name not on
   * that list (Washington, DC ended in 2011) is no zone: the employee does
   * not qualify (federal/8844/zones.ts).
   */
  zone: string;
  /*
   * The employee's principal residence was in the zone, and the employee
   * performed substantially all services for the employer within the zone in
   * the employer's trade or business (irs-8844-inst-2025::sec::empowerment-zones::b02).
   */
  livesAndWorksInZone: boolean;
  /* Owns more than 5% of the capital or profits interest (qualified-zone-employees::b01). */
  fivePercentOwner: boolean;
  /*
   * A relative under section 152(d)(2)(A) through (G), or a dependent under
   * section 152(d)(2)(H), of the taxpayer (qualified-zone-employees::b02).
   */
  relatedToTaxpayer: boolean;
  /*
   * Employed at a golf course, country club, massage parlor, hot tub or suntan
   * facility, racetrack or other gambling facility, or a liquor store; or in
   * farming when the farm assets owned and leased are more than $500,000 at
   * the close of the year (qualified-zone-employees::b01).
   */
  excludedBusiness: boolean;
  /*
   * Employed by the taxpayer for at least 90 days (qualified-zone-employees::b01),
   * counted by the end of the tax year. An employee hired late in the year who
   * is still employed and passes 90 days after December 31 answers false: the
   * default, an open question (federal/8844/QUESTIONS.md item 9).
   */
  employedAtLeast90Days: boolean;
  /*
   * Ended before 90 days: terminated for misconduct under state unemployment
   * law, or disabled before the 90th day (qualified-zone-employees::b03).
   * Absent: neither.
   */
  earlyTermination?: "misconduct" | "disability";
  /*
   * With earlyTermination "disability": the disability ended before the 90th
   * day. Then the employee qualifies only if the employer offered to reemploy
   * the person (offeredReemploymentAfterDisability; qualified-zone-employees::b03;
   * usc-26-2025::sec::s1396::d-3). Absent while the employee would otherwise
   * qualify: the answer waits (waitingKeys).
   */
  disabilityEndedBefore90Days?: boolean;
  /* After a disability that ended before the 90th day: the employer offered to reemploy the person. */
  offeredReemploymentAfterDisability?: boolean;
  /*
   * The employment with this business ended before 90 days only because of a
   * mere change in the form of the business (or an acquisition under section
   * 381(a)): the employee stayed on in the same trade or business, the
   * taxpayer kept a substantial interest in it, and with the days after the
   * change the employment reached 90 days (qualified-zone-employees::b03;
   * usc-26-2025::sec::s1396::d-3, paragraph (B)). Absent: no such change.
   */
  continuedAfterBusinessFormChange?: boolean;
  /*
   * Some of the employee's zone wages were capitalized (inventory, cost of
   * goods sold, the basis of property) instead of deducted on Schedule C line
   * 26 or Schedule F line 22. The credit then lowers the amount capitalized
   * (irs-8844-inst-2025::sec::line-2::b01), which the engine does not do: a gap.
   */
  wagesCapitalized?: boolean;
  /*
   * The employer is a member of a controlled group of corporations or of
   * businesses under common control with an employer that is not on this
   * return (section 52(a) and (b); line-2::b01): a gap.
   */
  controlledGroup?: boolean;
  /*
   * Wages (section 51(c), without the FUTA dollar limit, no tips; section 127
   * educational assistance and youth training included) paid or incurred in
   * calendar year 2025 for services while a qualified zone employee
   * (qualified-zone-employees::b03, ::b04), before the $15,000 limit.
   */
  zoneWages: number;
  /*
   * Wages of this employee used for the work opportunity credit (Form 5884),
   * counted within zoneWages. The engine takes them out of the zone wages and
   * lowers the $15,000 limit by them (federal/8844/lines.ts). Absent: none,
   * unless the employer's own employees figure a Form 5884 credit: then the
   * answer waits (waitingKeys), 0 when the person is not one of them.
   */
  workOpportunityCreditWages?: number;
}

export interface EmpowermentZoneEmployeeFact {
  key: string;
  value: EmpowermentZoneEmployeeFactValue;
}

const EMPLOYEE_CATEGORY = "self_employment";
const EMPLOYEE_PREFIX = "empowerment_zone_employee.";
const EMPLOYER_PREFIXES = ["business.", "farm."];

export function makeEmpowermentZoneEmployeeFactKey(slug: string): string {
  return `${EMPLOYEE_PREFIX}${slug}`;
}

export function isEmpowermentZoneEmployeeFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === EMPLOYEE_PREFIX && parts[1] !== "";
}

/* Every employee fact, in the order recorded. */
export function getEmpowermentZoneEmployeeFacts(
  facts: ReadonlyArray<FactRow>,
): EmpowermentZoneEmployeeFact[] {
  return facts
    .filter(
      (row) => row.category === EMPLOYEE_CATEGORY && isEmpowermentZoneEmployeeFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as EmpowermentZoneEmployeeFactValue }));
}

type EmployerPlace = "on_return" | "spouse_return" | "unknown";

/*
 * Where the employer is: a business or farm fact on this return; a spouse's
 * on a return filed apart (the credit is on the spouse's return); or no such
 * fact.
 */
function employerPlace(facts: ReadonlyArray<FactRow>, key: string, joint: boolean): EmployerPlace {
  if (!EMPLOYER_PREFIXES.some((prefix) => key.startsWith(prefix))) return "unknown";
  const row = facts.find((fact) => fact.category === EMPLOYEE_CATEGORY && fact.key === key);
  if (row === undefined) return "unknown";
  const owner = (row.value as { owner?: string } | null)?.owner;
  return !joint && owner === "spouse" ? "spouse_return" : "on_return";
}

export interface EmpowermentZoneFigures {
  /* The employees of a business or farm on this return. */
  employees: EmpowermentZoneEmployeeFact[];
  /* Employees whose employerKey names no business or farm fact: an engine gap on Form 8844. */
  unknownEmployerKeys: string[];
  /* Employees whose work opportunity credit wages wait (waitingOnWorkOpportunity). */
  waitingKeys: string[];
  /* Each employee fact's wages that line 1 takes, by fact key, with one $15,000 limit for each person. */
  countedWages: Map<string, number>;
  /* Why the engine cannot figure lines 1 and 2 (federal/8844/employers.ts); then no share lowers a wage deduction. */
  gap?: string;
  line1: number;
  line2: number;
  /* Line 2 split among the businesses and farms that paid the wages, by fact key; empty while an answer waits or a gap stands. */
  creditByEmployer: Map<string, number>;
}

/*
 * The qualified employees whose workOpportunityCreditWages is not stated while
 * the return's own employees figure a Form 5884 credit (workOpportunity.ts):
 * the taxpayer is one employer for all of the return's businesses and farms,
 * so a credit of any of them may use the person's wages.
 * "The $15,000 amount for any employee is reduced by the amount of wages ...
 * that are used in figuring the work opportunity credit (Form 5884)"
 * (irs-8844-inst-2025::sec::specific-instructions::b01). The two facts do not
 * name each other, and a name is not a match, so the answer is asked of each
 * such employee rather than read as none.
 */
function waitingOnWorkOpportunity(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  employees: EmpowermentZoneEmployeeFact[],
): string[] {
  const credits = workOpportunityCreditByActivity(facts, joint);
  const anyCredit = [...credits.values()].some((credit) => credit > 0);
  if (!anyCredit) return [];
  return employees
    .filter(({ value }) => value.workOpportunityCreditWages === undefined)
    .filter(({ value }) => isQualifiedZoneEmployee(value))
    .map((employee) => employee.key);
}

/* Form 8844 lines 1 and 2 for this return, from the employees whose employer is on it. */
export function empowermentZoneFigures(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): EmpowermentZoneFigures {
  const all = getEmpowermentZoneEmployeeFacts(facts);
  const placeOf = (fact: EmpowermentZoneEmployeeFact) =>
    employerPlace(facts, fact.value.employerKey, joint);
  const employees = all.filter((fact) => placeOf(fact) === "on_return");
  const unknownEmployerKeys = all
    .filter((fact) => placeOf(fact) === "unknown")
    .map((fact) => fact.key);
  const waitingKeys = [
    ...waitingOnWorkOpportunity(facts, joint, employees),
    ...employees.filter(({ value }) => waitsOnDisabilityAnswer(value)).map(({ key }) => key),
  ];
  const countedWages = countedWagesByFact(employees);
  const gap = zoneGapOf(facts, employees, countedWages, unknownEmployerKeys);
  const wagesByEmployer = new Map<string, number>();
  for (const { key, value } of employees) {
    const wages = countedWages.get(key) ?? 0;
    wagesByEmployer.set(value.employerKey, (wagesByEmployer.get(value.employerKey) ?? 0) + wages);
  }
  const line1 = line1Of([...countedWages.values()]);
  const line2 = line2Of(line1);
  const stopped = gap !== undefined || waitingKeys.length > 0;
  return {
    employees,
    unknownEmployerKeys,
    waitingKeys: [...new Set(waitingKeys)],
    countedWages,
    gap,
    line1,
    line2,
    creditByEmployer: stopped ? new Map() : creditByEmployer(line2, wagesByEmployer),
  };
}
