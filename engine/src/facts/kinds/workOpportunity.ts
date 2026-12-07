/*
 * Form 5884: one fact per targeted group employee of the taxpayer's own
 * business or farm. The state workforce agency certified the employee as a
 * member of a targeted group (irs-5884-inst-2025::sec::how-to-claim-the-credit::b01);
 * the taxpayer states the group, the hours and the wages from the payroll
 * records. An employee the taxpayer does not claim the credit for has no fact:
 * the facts are the claim ("You can claim or elect not to claim the work
 * opportunity credit", general-instructions::b01).
 *
 * The wages are qualified wages: FUTA wages without the $7,000 wage base, and
 * none of the wages the instructions exclude (qualified-wages::b01 to ::b03).
 * A credit from a partnership or S corporation is a K-1 box, not this fact.
 *
 * The employer deducts the wages less the credit (section 280C(a); line-2::b01).
 * workOpportunityCreditByActivity gives each activity's credit, and
 * businessesOnReturn and farmsOnReturn take it off the activity's wages.
 */

import {
  LONG_TERM_FAMILY_ASSISTANCE,
  TARGETED_GROUPS,
  lines1To2,
  qualifiedFirstYearWages,
  qualifiedSecondYearWages,
  type EmployeeWages,
  type TargetedGroup,
} from "../../federal/5884/lines.js";
import { roundDollars, sum } from "../../money.js";

type FactRow = { key: string; value: unknown; category: string };

export type { TargetedGroup };

export interface WorkOpportunityEmployeeFactValue extends EmployeeWages {
  /* The employee's name, for the taxpayer's records; no line prints it. */
  name: string;
  /* The fact key of the business ("business.<id>") or farm ("farm.<id>") that pays the wages. */
  activityKey: string;
  /*
   * True when any of the employee's qualified wages were capitalized (for
   * example, into cost of goods sold, depreciable property basis, or section
   * 263A costs) rather than deducted on Schedule C line 26 or Schedule F line
   * 22 (IRC § 280C(a); 26 CFR § 1.280C-1; irs-5884-inst-2025::sec::line-2::b01).
   */
  wagesCapitalized?: boolean;
  /*
   * True when the employer is a member of a controlled group of corporations
   * (IRC § 52(a)) or a group of trades or businesses under common control
   * (IRC § 52(b)): all members are treated as a single employer and each
   * member figures its proportionate share on line 2 with a "See attached"
   * statement (irs-5884-inst-2025::sec::member-of-controlled-group-or::b01).
   */
  controlledGroup?: boolean;
}

export interface WorkOpportunityEmployeeFact {
  key: string;
  value: WorkOpportunityEmployeeFactValue;
}

const EMPLOYEE_CATEGORY = "self_employment";
const EMPLOYEE_PREFIX = "work_opportunity_employee.";
const EMPLOYER_PREFIXES = ["business.", "farm."];

export const COMMON_CONTROL_GAP =
  "One or more targeted group employees are employed by a controlled group or businesses under common control (IRC § 52(a)–(b); irs-5884-inst-2025::sec::member-of-controlled-group-or::b01): single-employer aggregation, proportionate-share line 2 apportionment, and the attached statement ('See attached') are not modeled by the engine.";

export const CAPITALIZED_WAGES_GAP =
  "Qualified wages for Form 5884 were capitalized (such as into cost of goods sold, depreciable property basis, or section 263A costs): the amount capitalized must be reduced by the attributable credit (IRC § 280C(a); 26 CFR § 1.280C-1; irs-5884-inst-2025::sec::line-2::b01), which the engine does not reduce.";

const wagesShortfallGap = (name: string, qualifiedWages: number, credit: number) =>
  `The wages that ${name} deducts (Schedule C line 26 or Schedule F line 22) are absent or below the qualified wages ($${roundDollars(qualifiedWages)}) or employment credits ($${credit}) for Form 5884, so part of the section 280C(a) reduction belongs on wages held elsewhere such as cost of goods sold or capitalized costs (IRC § 280C(a); 26 CFR § 1.280C-1; irs-5884-inst-2025::sec::line-2::b01), which the engine does not reduce.`;

export function makeWorkOpportunityEmployeeFactKey(slug: string): string {
  return `${EMPLOYEE_PREFIX}${slug}`;
}

export function isWorkOpportunityEmployeeFactKey(key: string): boolean {
  const slug = key.slice(EMPLOYEE_PREFIX.length);
  return key.startsWith(EMPLOYEE_PREFIX) && slug !== "" && !slug.includes(".");
}

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const finiteNonNeg = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;

/* Second-year wages belong to a long-term family assistance recipient only (line 1c). */
const secondYearAllowed = (fields: Record<string, unknown>) =>
  fields.targetedGroup === LONG_TERM_FAMILY_ASSISTANCE ||
  (fields.secondYearWages === undefined && fields.secondYearWagesEarlierYears === undefined);

function isEmployee(value: unknown): value is WorkOpportunityEmployeeFactValue {
  if (!isRecord(value)) return false;
  return (
    typeof value.name === "string" &&
    typeof value.activityKey === "string" &&
    TARGETED_GROUPS.includes(value.targetedGroup as TargetedGroup) &&
    typeof value.hoursWorked === "number" &&
    isAmount(value.hoursWorked) &&
    isAmount(value.firstYearWages) &&
    isAmount(value.firstYearWagesEarlierYears) &&
    isAmount(value.secondYearWages) &&
    isAmount(value.secondYearWagesEarlierYears) &&
    isOptionalBoolean(value.wagesCapitalized) &&
    isOptionalBoolean(value.controlledGroup) &&
    secondYearAllowed(value)
  );
}

/* Each employee fact whose fields check, in the order recorded; a malformed one is listed. */
export function readWorkOpportunityEmployees(facts: ReadonlyArray<FactRow>): {
  employees: WorkOpportunityEmployeeFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === EMPLOYEE_CATEGORY && isWorkOpportunityEmployeeFactKey(row.key),
  );
  return {
    employees: rows
      .filter((row) => isEmployee(row.value))
      .map((row) => ({ key: row.key, value: row.value as WorkOpportunityEmployeeFactValue })),
    malformedKeys: rows.filter((row) => !isEmployee(row.value)).map((row) => row.key),
  };
}

type EmployerPlace = "on_return" | "spouse_return" | "unknown";

interface ActivityWagesInfo {
  place: EmployerPlace;
  name: string;
  statedWages?: number;
  statedEmploymentCredits: number;
}

/* Where the activity lives and its stated line 26 / line 22 wages, read directly from facts. */
function activityWagesInfo(
  facts: ReadonlyArray<FactRow>,
  key: string,
  joint: boolean,
): ActivityWagesInfo {
  if (!EMPLOYER_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return { place: "unknown", name: key, statedEmploymentCredits: 0 };
  }
  const row = facts.find((fact) => fact.category === EMPLOYEE_CATEGORY && fact.key === key);
  if (row === undefined || !isRecord(row.value)) {
    return { place: "unknown", name: key, statedEmploymentCredits: 0 };
  }
  const owner = row.value.owner;
  if (!joint && owner === "spouse") {
    return { place: "spouse_return", name: key, statedEmploymentCredits: 0 };
  }
  const isBusiness = key.startsWith("business.");
  const expenses = isRecord(row.value.expenses) ? row.value.expenses : undefined;
  const statedWages = isBusiness
    ? finiteNonNeg(expenses?.wages)
    : finiteNonNeg(expenses?.laborHired);
  const statedEmploymentCredits = isBusiness ? 0 : (finiteNonNeg(row.value.employmentCredits) ?? 0);
  const name =
    (isBusiness && typeof row.value.name === "string" && row.value.name) ||
    (typeof row.value.activity === "string" && row.value.activity) ||
    key;
  return { place: "on_return", name, statedWages, statedEmploymentCredits };
}

const normalizeName = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

const qualifiedWagesOf = (employee: EmployeeWages) =>
  qualifiedFirstYearWages(employee) + qualifiedSecondYearWages(employee);

/* True when any normalized employee name appears across more than one on-return activity. */
function hasSharedEmployeeAcrossActivities(
  employees: ReadonlyArray<WorkOpportunityEmployeeFact>,
): boolean {
  const activitiesByName = new Map<string, Set<string>>();
  for (const { value } of employees) {
    const normalized = normalizeName(value.name);
    if (normalized === "") continue;
    const seen = activitiesByName.get(normalized) ?? new Set<string>();
    seen.add(value.activityKey);
    if (seen.size > 1) return true;
    activitiesByName.set(normalized, seen);
  }
  return false;
}

/*
 * Named unsupported gap for the return's on-return Form 5884 employees:
 * - IRC § 52(a)-(b) common control / controlled group (flag or same employee across activities);
 * - IRC § 280C(a) / 26 CFR § 1.280C-1 capitalized wages (flag) or wages shortfall against
 *   stated Schedule C line 26 / Schedule F line 22 wages.
 * Undefined when the engine can figure Form 5884 and apply the wage reduction.
 */
export function workOpportunityGap(
  facts: ReadonlyArray<FactRow>,
  joint = true,
): string | undefined {
  const { employees, malformedKeys } = readWorkOpportunityEmployees(facts);
  if (malformedKeys.length > 0) return undefined;
  const placed: Array<{ fact: WorkOpportunityEmployeeFact; info: ActivityWagesInfo }> = [];
  for (const fact of employees) {
    const info = activityWagesInfo(facts, fact.value.activityKey, joint);
    if (info.place === "on_return") placed.push({ fact, info });
  }
  if (placed.length === 0) return undefined;
  const onReturnFacts = placed.map((each) => each.fact);
  if (
    onReturnFacts.some(({ value }) => value.controlledGroup === true) ||
    hasSharedEmployeeAcrossActivities(onReturnFacts)
  ) {
    return COMMON_CONTROL_GAP;
  }
  if (
    onReturnFacts.some(
      ({ value }) => value.wagesCapitalized === true && qualifiedWagesOf(value) > 0,
    )
  ) {
    return CAPITALIZED_WAGES_GAP;
  }
  const byActivity = new Map<string, { info: ActivityWagesInfo; employees: EmployeeWages[] }>();
  for (const { fact, info } of placed) {
    const entry = byActivity.get(fact.value.activityKey) ?? { info, employees: [] };
    entry.employees.push(fact.value);
    byActivity.set(fact.value.activityKey, entry);
  }
  for (const { info, employees: group } of byActivity.values()) {
    const qualified = sum(...group.map(qualifiedWagesOf));
    const credit = lines1To2(group).line2;
    if (qualified === 0 && credit === 0) continue;
    const stated = info.statedWages;
    if (
      stated === undefined ||
      qualified > stated ||
      credit + info.statedEmploymentCredits > stated
    ) {
      return wagesShortfallGap(info.name, qualified, credit);
    }
  }
  return undefined;
}

/*
 * Each activity's work opportunity credit: Form 5884 lines 1a to 2 for its own
 * employees. "In general, you must reduce your deduction for salaries and
 * wages by the amount on line 2. This is required even if you can't take the
 * full credit this year" (irs-5884-inst-2025::sec::line-2::b01), so it is the
 * credit before any limit. Empty while an employee fact is malformed, unplaced,
 * or Form 5884 is stopped by a gap (so Schedule C/F never silently clamps wages).
 */
export function workOpportunityCreditByActivity(
  facts: ReadonlyArray<FactRow>,
  joint = true,
): Map<string, number> {
  const { employees, malformedKeys } = readWorkOpportunityEmployees(facts);
  if (malformedKeys.length > 0) return new Map();
  const onReturn: WorkOpportunityEmployeeFact[] = [];
  for (const employee of employees) {
    const { place } = activityWagesInfo(facts, employee.value.activityKey, joint);
    if (place === "unknown") return new Map();
    if (place === "on_return") onReturn.push(employee);
  }
  if (workOpportunityGap(facts, joint) !== undefined) return new Map();
  const byActivity = new Map<string, EmployeeWages[]>();
  for (const { value } of onReturn) {
    byActivity.set(value.activityKey, [...(byActivity.get(value.activityKey) ?? []), value]);
  }
  return new Map(
    [...byActivity].map(([activityKey, list]) => [activityKey, lines1To2(list).line2]),
  );
}
