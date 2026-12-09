/*
 * Form 8994: the employer's written leave policy (one fact for the return,
 * questions A, B and D) and one fact per employee of the taxpayer's own
 * business or farm who took paid family and medical leave in 2025. The credit
 * "ranges from 12.5% to 25% of certain wages paid to a qualifying employee
 * while the employee is on family and medical leave"
 * (irs-8994-inst-2025::sec::general-instructions::b01). The taxpayer states
 * the policy, the payroll amounts and the leave from the records the
 * instructions say to keep (instructions-for-paid-family-and::b01); no
 * information return prints them. The engine applies the tests and the limits
 * (federal/8994/lines.ts).
 *
 * The credit lowers the wage deduction of the business or farm that paid the
 * wages (irs-8994-inst-2025::sec::line-1::b01): Schedule C line 26 or Schedule
 * F line 22 (activitiesOnReturn.ts, farm.ts). A credit from a partnership or
 * an S corporation is a K-1 box (code BB), not these facts.
 */

import { paidByCategory } from "../../federal/6765/qualifiedExpenses.js";
import {
  countedPeriodsOf,
  creditByEmployer,
  employeeCreditOf,
  givesCredit,
  line1Of,
  meetsCompensationTest,
  type LeaveEmployee,
  type LeavePeriod,
} from "../../federal/8994/lines.js";
import { sum } from "../../money.js";
import { differentialWageEmployeesOnReturn, underReemploymentOrderOf } from "./differentialWage.js";
import { empowermentZoneFigures } from "./empowermentZone.js";
import { getGeneralBusinessCreditFacts, isOwnStatedWageCredit } from "./generalBusinessCredit.js";
import { readOrphanDrugCreditFact } from "./orphanDrugCredit.js";
import { readResearchCreditFact } from "./researchCredit.js";
import { workOpportunityCreditByActivity } from "./workOpportunity.js";

type FactRow = { key: string; value: unknown; category: string };

/* The written policy's answers (Form 8994 questions A, B and D). */
export interface PaidLeavePolicyFactValue {
  /*
   * A: a written policy that provides at least 2 weeks of annual paid family
   * and medical leave to all qualifying employees, prorated for part-time
   * employees (irs-8994-inst-2025::sec::specific-instructions::b01).
   */
  providesTwoWeeks: boolean;
  /* B: the policy pays at least 50% of the wages normally paid to each qualifying employee (line-b::b01). */
  paysHalfOfNormalWages: boolean;
  /*
   * D: true when the taxpayer (1) employed no employee who was not covered by
   * the FMLA, or (2) did, and the policy includes the "non-interference"
   * language and the taxpayer complied with it (line-d::b01).
   */
  nonInterferenceMet: boolean;
}

/* One employee who took paid family and medical leave in 2025. */
export interface PaidLeaveEmployeeFactValue extends LeaveEmployee {
  /* The employee's name, for the taxpayer's records (worksheet column (a)); no line prints it. */
  name: string;
  /* The fact key of the business ("business.<id>") or farm ("farm.<id>") that pays the wages. */
  employerKey: string;
  /*
   * Each period of leave in the order taken, one for each rate of payment.
   * wagesPaid holds only what the employer paid under its policy: "Leave paid
   * by a state or local government or required by a state or local law isn't
   * taken into account when figuring the credit" (how-to-figure-the-credit::b06).
   * A period that crosses the employee's first anniversary is split there.
   * otherCreditWages is asked when the employer has another wage credit on
   * the return (Forms 5884, 8844, 8932, 6765 or 8820): 0 when none of the
   * period's wages are in it.
   */
  leave: LeavePeriod[];
  /*
   * True when any of the employee's paid leave wages were capitalized (for
   * example, into cost of goods sold, depreciable property basis, or section
   * 263A costs) rather than deducted on Schedule C line 26 or Schedule F line
   * 22 (IRC § 280C(a); 26 CFR § 1.280C-1; irs-8994-inst-2025::sec::line-1::b01).
   */
  wagesCapitalized?: boolean;
}

export interface PaidLeaveEmployeeFact {
  key: string;
  value: PaidLeaveEmployeeFactValue;
}

const LEAVE_CATEGORY = "self_employment";
/* The source form of a stated Form 3800 line 4j credit. */
export const FORM_8994 = "8994";
export const PAID_LEAVE_POLICY_KEY = "paid_family_leave.policy";
const EMPLOYEE_PREFIX = "paid_leave_employee.";
const EMPLOYER_PREFIXES = ["business.", "farm."];

export const PAID_LEAVE_UNKNOWN_EMPLOYER_GAP =
  "A paid leave employee fact names no Schedule C business or Schedule F farm of the return (employerKey), and the engine lowers the wage deduction only there (irs-8994-inst-2025::sec::line-1::b01).";
export const PAID_LEAVE_MULTI_EMPLOYER_POLICY_GAP =
  "Paid leave employee facts span more than one Schedule C business or Schedule F farm on the return, and the engine holds one return-wide written policy fact (paid_family_leave.policy) instead of a separate policy per employer (irs-8994-inst-2025::sec::eligible-employer::b01; 26 U.S.C. § 45S(c)(1)).";
export const PAID_LEAVE_CAPITALIZED_WAGES_GAP =
  "Paid family and medical leave wages for Form 8994 were capitalized (such as into cost of goods sold, depreciable property basis, or section 263A costs): the amount capitalized must be reduced by the attributable credit (26 CFR § 1.280C-1; irs-8994-inst-2025::sec::line-1::b01), which the engine does not reduce.";
export const PAID_LEAVE_WAGES_ABOVE_DEDUCTION_GAP =
  "The family and medical leave wages of a business or farm are more than the wages it deducts (Schedule C line 26 or Schedule F line 22): part of them is capitalized or not deducted, and the instructions reduce the amount capitalized by the credit on those costs (irs-8994-inst-2025::sec::line-1::b01), which the engine does not figure.";

export function makePaidLeaveEmployeeFactKey(slug: string): string {
  return `${EMPLOYEE_PREFIX}${slug}`;
}

export function isPaidLeaveEmployeeFactKey(key: string): boolean {
  const slug = key.slice(EMPLOYEE_PREFIX.length);
  return key.startsWith(EMPLOYEE_PREFIX) && slug !== "" && !slug.includes(".");
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isAmount = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isOptionalAmount = (value: unknown): boolean => value === undefined || isAmount(value);

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

const finiteNonNeg = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;

function isPeriod(value: unknown): value is LeavePeriod {
  if (!isRecord(value)) return false;
  return (
    isAmount(value.paymentRatePercent) &&
    isAmount(value.weeks) &&
    isAmount(value.hours) &&
    isAmount(value.wagesPaid) &&
    typeof value.employedOneYearOrMore === "boolean" &&
    isOptionalAmount(value.otherCreditWages) &&
    sum(value.otherCreditWages) <= (value.wagesPaid as number)
  );
}

function isEmployee(value: unknown): value is PaidLeaveEmployeeFactValue {
  if (!isRecord(value)) return false;
  return (
    typeof value.name === "string" &&
    typeof value.employerKey === "string" &&
    isAmount(value.priorYearCompensation) &&
    isAmount(value.normalHourlyWage) &&
    Array.isArray(value.leave) &&
    value.leave.length > 0 &&
    value.leave.every(isPeriod) &&
    isOptionalBoolean(value.wagesCapitalized)
  );
}

function isPolicy(value: unknown): value is PaidLeavePolicyFactValue {
  if (!isRecord(value)) return false;
  return ["providesTwoWeeks", "paysHalfOfNormalWages", "nonInterferenceMet"].every(
    (field) => typeof value[field] === "boolean",
  );
}

/* Each employee fact whose fields check, in the order recorded; a malformed one is listed. */
export function readPaidLeaveEmployees(facts: ReadonlyArray<FactRow>): {
  employees: PaidLeaveEmployeeFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === LEAVE_CATEGORY && isPaidLeaveEmployeeFactKey(row.key),
  );
  return {
    employees: rows
      .filter((row) => isEmployee(row.value))
      .map((row) => ({ key: row.key, value: row.value as PaidLeaveEmployeeFactValue })),
    malformedKeys: rows.filter((row) => !isEmployee(row.value)).map((row) => row.key),
  };
}

/* The policy fact; malformed when it is there and its fields do not check. */
export function readPaidLeavePolicy(facts: ReadonlyArray<FactRow>): {
  policy?: PaidLeavePolicyFactValue;
  malformed: boolean;
} {
  const row = facts.find(
    (each) => each.category === LEAVE_CATEGORY && each.key === PAID_LEAVE_POLICY_KEY,
  );
  if (row === undefined) return { malformed: false };
  return isPolicy(row.value) ? { policy: row.value, malformed: false } : { malformed: true };
}

/* A "No" to question A, B or D: "Stop. Do not file Form 8994" (face, lines A to D). */
export const policyStops = (policy: PaidLeavePolicyFactValue): boolean =>
  !policy.providesTwoWeeks || !policy.paysHalfOfNormalWages || !policy.nonInterferenceMet;

type EmployerPlace = "on_return" | "spouse_return" | "unknown";

/* A business or farm fact on this return; a spouse's on a return filed apart; or no such fact. */
function employerPlace(facts: ReadonlyArray<FactRow>, key: string, joint: boolean): EmployerPlace {
  if (!EMPLOYER_PREFIXES.some((prefix) => key.startsWith(prefix))) return "unknown";
  const row = facts.find((fact) => fact.category === LEAVE_CATEGORY && fact.key === key);
  if (row === undefined) return "unknown";
  const owner = (row.value as { owner?: string } | null)?.owner;
  return !joint && owner === "spouse" ? "spouse_return" : "on_return";
}

/*
 * The businesses and farms with another general business credit figured on
 * wages: Form 5884, Form 8844, Form 8932 (an employee fact with payments, or
 * a stated credit of the business's own employees), and the wages of Form
 * 6765 or Form 8820. "The term 'wages'
 * doesn't include any amount taken into account for purposes of determining
 * any other general business credit" (irs-8994-inst-2025::sec::how-to-figure-the-credit::b04),
 * and Example 1 there takes the research credit's wages out.
 */
function employersWithOtherWageCredits(facts: ReadonlyArray<FactRow>, joint: boolean) {
  const keys = new Set<string>();
  const add = (byEmployer: ReadonlyMap<string, number>) => {
    for (const [key, amount] of byEmployer) if (amount > 0) keys.add(key);
  };
  add(workOpportunityCreditByActivity(facts, joint));
  add(empowermentZoneFigures(facts, joint).creditByEmployer);
  if (underReemploymentOrderOf(facts) !== true) {
    for (const { value } of getGeneralBusinessCreditFacts(facts)) {
      if (value.sourceForm === "8932" && isOwnStatedWageCredit(value) && value.businessKey) {
        keys.add(value.businessKey);
      }
    }
    for (const { value } of differentialWageEmployeesOnReturn(facts, joint).employees) {
      if (value.differentialWagePayments > 0) keys.add(value.activityKey);
    }
  }
  const research = readResearchCreditFact(facts).fact?.value;
  if (research && paidByCategory(research.expenses, research.businessComponents).wages > 0) {
    keys.add(research.businessKey);
  }
  const orphanDrug = readOrphanDrugCreditFact(facts).fact?.value;
  if (orphanDrug && sum(orphanDrug.expenses.wages) > 0) keys.add(orphanDrug.businessKey);
  return keys;
}

/*
 * The employees whose otherCreditWages is not stated on a period that gives a
 * credit while their employer has another wage credit. The facts do not name
 * each other, and a name is not a match, so the answer is asked of each such
 * employee rather than read as none.
 */
function waitingOnOtherCredits(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  employees: PaidLeaveEmployeeFact[],
): string[] {
  const employers = employersWithOtherWageCredits(facts, joint);
  return employees
    .filter(({ value }) => employers.has(value.employerKey))
    .filter(({ value }) => meetsCompensationTest(value))
    .filter(({ value }) =>
      value.leave.some((period) => givesCredit(period) && period.otherCreditWages === undefined),
    )
    .map((employee) => employee.key);
}

export interface PaidLeaveFigures {
  /* The employee facts of a business or farm on this return, in the order recorded. */
  employees: PaidLeaveEmployeeFact[];
  /* Employees whose employerKey names no business or farm fact: an engine gap on Form 8994. */
  unknownEmployerKeys: string[];
  /* Employee facts whose shape is wrong: Cade records them again. */
  malformedKeys: string[];
  /* Employees whose otherCreditWages wait (waitingOnOtherCredits). */
  waitingKeys: string[];
  /* The policy fact is missing or malformed while employees are on the return: it is asked. */
  policyMissing: boolean;
  /* A "No" to question A, B or D: no credit. */
  stopped: boolean;
  /* Named unsupported gap stopping Form 8994; undefined when none. */
  gap?: string;
  /* Column (d) of each employee, with cents, by fact key. */
  employeeCredits: Map<string, number>;
  /* Line 1; undefined while an answer waits, a gap stops Form 8994, or the policy stops the form. */
  line1?: number;
  /* Line 1 split among the businesses and farms that paid the wages; empty while line 1 is undefined. */
  creditByEmployer: Map<string, number>;
}

/* The wages the activity deducts: Schedule C line 26 or Schedule F line 22, before the credits. */
function deductedWagesOf(facts: ReadonlyArray<FactRow>, key: string): number {
  const row = facts.find((fact) => fact.category === LEAVE_CATEGORY && fact.key === key);
  if (row === undefined || !isRecord(row.value)) return 0;
  const expenses = isRecord(row.value.expenses) ? row.value.expenses : undefined;
  return (
    (key.startsWith("business.")
      ? finiteNonNeg(expenses?.wages)
      : finiteNonNeg(expenses?.laborHired)) ?? 0
  );
}

const countedWagesOf = (employee: LeaveEmployee): number =>
  sum(...countedPeriodsOf(employee).map((period) => period.wages));

function hasWagesAboveDeduction(
  facts: ReadonlyArray<FactRow>,
  employees: ReadonlyArray<PaidLeaveEmployeeFact>,
): boolean {
  const employers = new Set(employees.map((each) => each.value.employerKey));
  return [...employers].some((key) => {
    const counted = sum(
      ...employees
        .filter((employee) => employee.value.employerKey === key)
        .map((employee) => countedWagesOf(employee.value)),
    );
    return counted > deductedWagesOf(facts, key);
  });
}

function paidLeaveGapReason(
  facts: ReadonlyArray<FactRow>,
  placed: ReturnType<typeof placedEmployees>,
  waitingKeys: ReadonlyArray<string>,
  policyMissing: boolean,
  stopped: boolean,
): string | undefined {
  const distinctEmployers = new Set(placed.employees.map((each) => each.value.employerKey));
  if (distinctEmployers.size > 1) return PAID_LEAVE_MULTI_EMPLOYER_POLICY_GAP;
  if (stopped) return undefined;
  if (placed.unknownEmployerKeys.length > 0) return PAID_LEAVE_UNKNOWN_EMPLOYER_GAP;
  if (placed.malformedKeys.length > 0 || policyMissing || waitingKeys.length > 0) {
    return undefined;
  }
  if (
    placed.employees.some(
      ({ value }) => value.wagesCapitalized === true && countedWagesOf(value) > 0,
    )
  ) {
    return PAID_LEAVE_CAPITALIZED_WAGES_GAP;
  }
  if (hasWagesAboveDeduction(facts, placed.employees)) {
    return PAID_LEAVE_WAGES_ABOVE_DEDUCTION_GAP;
  }
  return undefined;
}

function placedEmployees(facts: ReadonlyArray<FactRow>, joint: boolean) {
  const { employees: all, malformedKeys } = readPaidLeaveEmployees(facts);
  const placeOf = (fact: PaidLeaveEmployeeFact) =>
    employerPlace(facts, fact.value.employerKey, joint);
  return {
    employees: all.filter((fact) => placeOf(fact) === "on_return"),
    unknownEmployerKeys: all.filter((fact) => placeOf(fact) === "unknown").map((fact) => fact.key),
    malformedKeys,
  };
}

/* Form 8994 line 1 for this return, from the employees whose employer is on it. */
export function paidLeaveFigures(facts: ReadonlyArray<FactRow>, joint: boolean): PaidLeaveFigures {
  const placed = placedEmployees(facts, joint);
  const { policy } = readPaidLeavePolicy(facts);
  const employeeCredits = new Map(
    placed.employees.map((each) => [each.key, employeeCreditOf(each.value)]),
  );
  const waitingKeys = waitingOnOtherCredits(facts, joint, placed.employees);
  const policyMissing = placed.employees.length > 0 && policy === undefined;
  const stopped = policy !== undefined && policyStops(policy);
  const gap = paidLeaveGapReason(facts, placed, waitingKeys, policyMissing, stopped);
  const figures: PaidLeaveFigures = {
    ...placed,
    waitingKeys,
    policyMissing,
    stopped,
    gap,
    employeeCredits,
    creditByEmployer: new Map(),
  };
  const waits = waitingKeys.length > 0 || policyMissing || placed.malformedKeys.length > 0;
  if (gap !== undefined || waits || stopped) return figures;
  const line1 = line1Of([...employeeCredits.values()]);
  const byEmployer = new Map<string, number>();
  for (const { key, value } of placed.employees) {
    byEmployer.set(
      value.employerKey,
      sum(byEmployer.get(value.employerKey), employeeCredits.get(key)),
    );
  }
  return { ...figures, line1, creditByEmployer: creditByEmployer(line1, byEmployer) };
}

/*
 * Form 8994 figures a positive credit for the taxpayer's own employees on
 * this return without a stopping gap.
 */
export function form8994Figures(facts: ReadonlyArray<FactRow>, joint = true): boolean {
  const figures = paidLeaveFigures(facts, joint);
  return figures.gap === undefined && (figures.line1 ?? 0) > 0;
}
