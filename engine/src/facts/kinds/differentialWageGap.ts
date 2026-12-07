/*
 * Form 8932 guards and Schedule C/F wage-deduction reductions. Kept separate
 * from differentialWage.ts so checking combined IRC § 280C(a) credits against
 * stated wages can read Form 8994 (paidFamilyLeave.ts) without creating an
 * import cycle (paidFamilyLeave.ts imports differentialWage.ts).
 */

import { eligiblePaymentsOf, type EmployeePayments } from "../../federal/8932/lines.js";
import { roundDollars, sum } from "../../money.js";
import {
  DIFFERENTIAL_WAGE_SOURCE_FORM,
  differentialWageCreditOf,
  differentialWageEmployeesOnReturn,
  underReemploymentOrderOf,
  type DifferentialWageEmployeeFact,
} from "./differentialWage.js";
import { empowermentZoneFigures } from "./empowermentZone.js";
import { statedWageCreditsByBusiness } from "./generalBusinessCredit.js";
import { FORM_8994, form8994Figures, paidLeaveFigures } from "./paidFamilyLeave.js";
import { workOpportunityCreditByActivity } from "./workOpportunity.js";

type FactRow = { key: string; value: unknown; category: string };

const EMPLOYER_CATEGORY = "self_employment";
const EMPLOYER_PREFIXES = ["business.", "farm."];

export const DIFFERENTIAL_WAGE_COMMON_CONTROL_GAP =
  "One or more employees with differential wage payments are employed by a controlled group or trades or businesses under common control (IRC § 45P(b)(1), (3); IRC § 414(b), (c), (m), (o); irs-8932-form-2025::sec::controlled-groups::b01): single-employer aggregation of the $20,000 per-employee limit across commonly controlled employers is not modeled by the engine.";

export const DIFFERENTIAL_WAGE_CAPITALIZED_GAP =
  "Differential wage payments for Form 8932 were capitalized (such as into cost of goods sold, depreciable property basis, or section 263A costs): the amount capitalized must be reduced by the attributable credit (IRC § 280C(a); 26 CFR § 1.280C-1; irs-8932-form-2025::sec::line-2::b01), which the engine does not reduce.";

const wagesShortfallGap = (name: string, eligiblePayments: number, combinedCredits: number) =>
  `The wages that ${name} deducts (Schedule C line 26 or Schedule F line 22) are absent or below its eligible differential wage payments ($${roundDollars(eligiblePayments)}) or combined IRC § 280C(a) employment credits ($${combinedCredits}), so part of the section 280C(a) reduction belongs on wages held elsewhere such as cost of goods sold or capitalized costs (IRC § 280C(a); 26 CFR § 1.280C-1; irs-8932-form-2025::sec::line-2::b01), which the engine does not reduce.`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const finiteNonNeg = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;

type EmployerPlace = "on_return" | "spouse_return" | "unknown";

interface ActivityWagesInfo {
  place: EmployerPlace;
  name: string;
  statedWages?: number;
  statedEmploymentCredits: number;
}

/* Where the activity lives and its pre-credit stated line 26 / line 22 wages, read directly from facts. */
function activityWagesInfo(
  facts: ReadonlyArray<FactRow>,
  key: string,
  joint: boolean,
): ActivityWagesInfo {
  if (!EMPLOYER_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return { place: "unknown", name: key, statedEmploymentCredits: 0 };
  }
  const row = facts.find((fact) => fact.category === EMPLOYER_CATEGORY && fact.key === key);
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

/* True when any normalized employee name appears across more than one on-return activity. */
function hasSharedEmployeeAcrossActivities(
  employees: ReadonlyArray<DifferentialWageEmployeeFact>,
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

type PlacedEmployee = { fact: DifferentialWageEmployeeFact; info: ActivityWagesInfo };

/*
 * Check each on-return activity's pre-credit stated Schedule C line 26 /
 * Schedule F line 22 wages against both its eligible differential wage
 * payments and its combined active IRC § 280C(a) employment credits.
 */
function activityWagesShortfallGap(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  placed: ReadonlyArray<PlacedEmployee>,
  creditByActivity: ReadonlyMap<string, number>,
): string | undefined {
  const byActivity = new Map<string, { info: ActivityWagesInfo; employees: EmployeePayments[] }>();
  for (const { fact, info } of placed) {
    const entry = byActivity.get(fact.value.activityKey) ?? { info, employees: [] };
    entry.employees.push(fact.value);
    byActivity.set(fact.value.activityKey, entry);
  }
  const wotc = workOpportunityCreditByActivity(facts, joint);
  const zone = empowermentZoneFigures(facts, joint).creditByEmployer;
  const leave = paidLeaveFigures(facts, joint).creditByEmployer;
  const stated8994 = statedWageCreditsByBusiness(facts, [
    DIFFERENTIAL_WAGE_SOURCE_FORM,
    ...(form8994Figures(facts, joint) ? [FORM_8994] : []),
  ]);
  for (const [activityKey, { info, employees: group }] of byActivity) {
    const eligible = sum(...group.map(eligiblePaymentsOf));
    const part = creditByActivity.get(activityKey) ?? 0;
    if (eligible === 0 && part === 0) continue;
    const combinedCredits = sum(
      part,
      wotc.get(activityKey),
      zone.get(activityKey),
      leave.get(activityKey),
      stated8994.get(activityKey),
      info.statedEmploymentCredits,
    );
    const stated = info.statedWages;
    if (stated === undefined || eligible > stated || combinedCredits > stated) {
      return wagesShortfallGap(info.name, eligible, combinedCredits);
    }
  }
  return undefined;
}

/*
 * Named unsupported gap for the return's on-return Form 8932 employees:
 * - IRC § 45P(b)(1)/(3) & § 414(b)/(c)/(m)/(o) controlled group or same employee across activities;
 * - IRC § 280C(a) / 26 CFR § 1.280C-1 capitalized differential wages (flag);
 * - Activity's pre-credit stated Schedule C line 26 / Schedule F line 22 wages missing or below
 *   its eligible differential wage payments or combined active § 280C(a) employment credits
 *   (Form 8932 + Forms 5884, 8844, 8994, stated Form 8994, and stated farm employmentCredits).
 * Undefined when the engine can figure Form 8932 and apply its wage reduction.
 */
export function differentialWageGap(
  facts: ReadonlyArray<FactRow>,
  joint = true,
): string | undefined {
  const credit = differentialWageCreditOf(facts, joint);
  if (credit === undefined || "waitingOn" in credit || credit.disallowed) return undefined;
  const { employees } = differentialWageEmployeesOnReturn(facts, joint);
  const placed: PlacedEmployee[] = [];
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
    return DIFFERENTIAL_WAGE_COMMON_CONTROL_GAP;
  }
  if (
    onReturnFacts.some(
      ({ value }) => value.wagesCapitalized === true && eligiblePaymentsOf(value) > 0,
    )
  ) {
    return DIFFERENTIAL_WAGE_CAPITALIZED_GAP;
  }
  return activityWagesShortfallGap(facts, joint, placed, credit.byActivity);
}

/*
 * Line 2 by activity, for the wage deductions it lowers; empty while the form
 * waits, the credit is disallowed, any employee is unplaced, or a gap stops
 * Form 8932 (so Schedule C/F never reduces wages for a gapped credit).
 */
export function differentialWageCreditByActivity(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): ReadonlyMap<string, number> {
  const credit = differentialWageCreditOf(facts, joint);
  if (credit === undefined || "waitingOn" in credit || credit.disallowed) return new Map();
  const { employees } = differentialWageEmployeesOnReturn(facts, joint);
  if (
    employees.some(
      (employee) => activityWagesInfo(facts, employee.value.activityKey, joint).place === "unknown",
    )
  ) {
    return new Map();
  }
  if (differentialWageGap(facts, joint) !== undefined) return new Map();
  return credit.byActivity;
}

/*
 * The wage credits of each Schedule C business, one entry of the credits that
 * lower a deduction (activitiesOnReturn.ts): the stated Form 8994 credits, and
 * Form 8932 line 2 by business. With an employee fact on the return (well
 * formed or not) or a USERRA final order (underReemploymentOrder === true), a
 * stated Form 8932 credit lowers nothing: next to employee facts it is a named
 * gap on Form 3800 line 1w (federal/8932/form3800.ts), and under a final order
 * IRC § 45P(d) disallows the taxpayer's own-employee credit. Without employee
 * facts and with no final order, a stated Form 8932 credit lowers its
 * business's wages as before.
 */
export function wageCreditsByBusiness(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  figuredElsewhere: ReadonlyArray<string> = [],
): Map<string, number> {
  const figuredOrDisallowed =
    differentialWageCreditOf(facts, joint) !== undefined ||
    underReemploymentOrderOf(facts) === true;
  const out = statedWageCreditsByBusiness(facts, [
    ...figuredElsewhere,
    ...(figuredOrDisallowed ? [DIFFERENTIAL_WAGE_SOURCE_FORM] : []),
  ]);
  for (const [key, amount] of differentialWageCreditByActivity(facts, joint)) {
    if (amount > 0) out.set(key, sum(out.get(key), amount));
  }
  return out;
}

/*
 * The stated Form 8932 and 8994 credits and Form 8932 line 2 that lower wages,
 * by business (wageCreditsByBusiness), without a stated Form 8994 credit of
 * the taxpayer's own employees while Form 8994 figures one: a stated one next
 * to it is a gap on Form 3800 line 4j (federal/8994/form3800.ts), so the
 * wages are not lowered twice. Form 8994 line 1 is its own entry of the
 * credits that lower a deduction (activitiesOnReturn.ts).
 */
export function wageCreditsBesideForm8994(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): Map<string, number> {
  return wageCreditsByBusiness(facts, joint, form8994Figures(facts, joint) ? [FORM_8994] : []);
}
