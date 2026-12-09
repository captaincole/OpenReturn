/*
 * Form 8941: the credit for small employer health insurance premiums of the
 * taxpayer's own employees (section 45R). Usually one fact per return: a sole
 * proprietor with two businesses treats them "as a single employer" and "will
 * file one Form 8941 for both businesses"
 * (irs-8941-inst-2025::sec::eligible-small-employers::b03). On a joint return,
 * two spouses operating separate businesses that satisfy Treas. Reg. section
 * 1.414(c)-4(b)(5)(ii) (Example 2, ::b04) may each record their own fact
 * (`small_employer_health_credit` or `small_employer_health_credit.<id>`) and
 * file two Forms 8941. The taxpayer states every amount from the payroll and
 * the premium invoices; no information return holds them.
 *
 * The employees are Worksheet 1's rows (irs-8941-inst-2025::sec::worksheet-1-information-needed-to::b01):
 * only "individuals considered employees", so never the owner, a partner, a
 * more-than-2% S corporation shareholder or their family members
 * (column-a-individuals-considered::b02). Household and other nonbusiness
 * employees are included on Worksheet 1 (::b04), marked `household: true` so
 * their credit share does not reduce Schedule C line 14 or Schedule F line 15.
 * Each one's coverage is Worksheet 4's row (worksheet-4-information-needed-to::b01).
 *
 * A credit passed through on a Schedule K-1 is not this fact: the K-1 holds
 * it (box 15 or box 13, code BA), and Form 8941 line 15 shows it. A taxpayer
 * whose only credit is from a K-1 files no Form 8941 (general-instructions::b02).
 *
 * The deduction for the premiums goes down by the credit allocable to each
 * business or farm (premium-deduction-reduced::b01; IRC section 280C(h)):
 * Schedule C line 14 (activitiesOnReturn.ts) or Schedule F line 15 (farm.ts).
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * The two columns of the average premium tables: "Employee-Only" and
 * "Dependent, Family, etc."; "Family coverage includes any coverage other than
 * employee-only coverage" (irs-8941-inst-2025::sec::column-a-enrolled-individuals::b03).
 */
export type HealthCoverageTier = "employee_only" | "family";

/* Rating-area average premiums from the tables at the end of the instructions (column-a-enrolled-individuals::b02, ::b03). */
export interface AveragePremium {
  employeeOnly: number;
  family: number;
}

/* One plan an employee is enrolled in under the qualifying arrangement. */
export interface EmployeeHealthCoverage {
  tier: HealthCoverageTier;
  /* Worksheet 4 column (b): what the employer paid for it in the tax year, not the employee's salary reductions (employer-premiums-paid::b02), and not a state subsidy paid to the insurer (the next field). */
  employerPremiumsPaid: number;
  /*
   * A state premium subsidy paid directly to the insurer for this plan in the
   * tax year: "treat the subsidy amount as an amount you paid for employee
   * health insurance coverage" (irs-8941-inst-2025::sec::employer-premiums-paid::b01),
   * so it is in column (b), and it is also in line 10 (state-premium-subsidy-and-tax::b01).
   * Absent or 0 with none. A subsidy paid to the employer, or a state tax
   * credit, is in stateSubsidiesAndCredits only.
   */
  stateSubsidyPaidToInsurer?: number;
  /* The plan's total premium for a full year of this coverage (employer and employee parts), the rate column (c) scales (column-a-enrolled-individuals::b03, ::b04). */
  annualPremium: number;
  /* Optional rating-area average premium override for this plan (multi-SHOP employers, column-a-enrolled-individuals::b02). */
  averagePremium?: AveragePremium;
}

/* One row of Worksheet 1. */
export interface HealthCreditEmployee {
  /* Column (a): the name or other identifying information. */
  name: string;
  /* Column (b) before the 2,080-hour limit. */
  hoursOfService: number;
  /* Column (c): wages subject to social security and Medicare tax withholding, with no wage base limit (column-a-individuals-considered::b08). */
  wages: number;
  /* Seasonal labor for 120 or fewer days in the tax year: no hours and no wages, but the premiums count (::b04). */
  seasonal?: boolean;
  /* The Schedule C business (`business.<id>`) or farm (`farm.<id>`) for this employee; defaults to the fact-level activityKey when omitted. */
  activityKey?: string;
  /* True for a household or other nonbusiness employee (column-a-individuals-considered::b04): included on Form 8941 lines 1-14, excluded from business deduction reductions. */
  household?: boolean;
  /* Optional rating-area average premium override for this employee when enrolled in a different SHOP Marketplace (column-a-enrolled-individuals::b02). */
  averagePremium?: AveragePremium;
  /* The plans the employee is enrolled in (Worksheet 4); empty or absent when not enrolled. */
  coverage?: EmployeeHealthCoverage[];
}

export interface SmallEmployerHealthCreditFactValue {
  /* Default Schedule C business (`business.<id>`) or farm (`farm.<id>`) for employees without an employee-level activityKey; optional when every employee sets household or activityKey. */
  activityKey?: string;
  /* Owner of this employer group ("taxpayer" or "spouse"); inferred from the activity owner when omitted (defaults to "taxpayer"). */
  owner?: "taxpayer" | "spouse";
  /* Line A: premiums for coverage through a SHOP Marketplace, or the county exception (irs-8941-inst-2025::sec::line-a::b01). */
  shopCoverage: boolean;
  /*
   * IRC section 45R(d)(4), Treas. Reg. section 1.45R-4(a): true when the
   * employer's arrangement requires a uniform percentage contribution (at
   * least 50%) for each enrolled employee (or satisfies the composite-rate /
   * list-billing rules of Treas. Reg. section 1.45R-4(b)). Omitted waits;
   * false disqualifies the credit (no claim).
   */
  qualifyingArrangement?: boolean;
  /* Line A: the Marketplace identifier, if any. */
  marketplaceIdentifier?: string;
  /* Line B: the EIN used for the employment taxes, when it differs from the identifying number. */
  employmentTaxEin?: string;
  /* Line C: a return for a tax year from 2014 to 2023 had a Form 8941 with line A "Yes" and line 12 above 0 (line-c::b01). */
  creditClaimedBefore2024: boolean;
  employees: HealthCreditEmployee[];
  /*
   * The default average premium for the small group market in the rating area
   * where the employees enroll, generally the county of the primary business
   * address, from the tables at the end of the instructions (column-a-enrolled-individuals::b02, ::b03).
   */
  averagePremium: AveragePremium;
  /* Line 10: state premium subsidies paid to the employer and state tax credits available for the premiums of line 4; 0 with none. The engine adds each plan's stateSubsidyPaidToInsurer to line 10, so it is not stated here again. */
  stateSubsidiesAndCredits: number;
}

export interface SmallEmployerHealthCreditFact {
  key: string;
  value: SmallEmployerHealthCreditFactValue;
}

const HEALTH_CREDIT_CATEGORY = "self_employment";
export const SMALL_EMPLOYER_HEALTH_CREDIT_KEY = "small_employer_health_credit";
export const SMALL_EMPLOYER_HEALTH_CREDIT_PREFIX = `${SMALL_EMPLOYER_HEALTH_CREDIT_KEY}.`;

export function makeSmallEmployerHealthCreditFactKey(id: string): string {
  return `${SMALL_EMPLOYER_HEALTH_CREDIT_PREFIX}${id}`;
}

export function isSmallEmployerHealthCreditFactKey(key: string): boolean {
  return (
    key === SMALL_EMPLOYER_HEALTH_CREDIT_KEY ||
    (key.startsWith(SMALL_EMPLOYER_HEALTH_CREDIT_PREFIX) &&
      key.length > SMALL_EMPLOYER_HEALTH_CREDIT_PREFIX.length)
  );
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const isAmount = (value: unknown): boolean => isNumber(value) && value >= 0;
const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";
const isOptionalText = (value: unknown): boolean => value === undefined || isText(value);
const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";
const isOptionalOwner = (value: unknown): boolean =>
  value === undefined || value === "taxpayer" || value === "spouse";

function isAveragePremium(value: unknown): boolean {
  return isRecord(value) && isAmount(value.employeeOnly) && isAmount(value.family);
}

function isCoverage(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    (value.tier === "employee_only" || value.tier === "family") &&
    isAmount(value.employerPremiumsPaid) &&
    (value.stateSubsidyPaidToInsurer === undefined || isAmount(value.stateSubsidyPaidToInsurer)) &&
    isNumber(value.annualPremium) &&
    value.annualPremium > 0 &&
    (value.averagePremium === undefined || isAveragePremium(value.averagePremium))
  );
}

function isEmployee(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isText(value.name) &&
    isAmount(value.hoursOfService) &&
    isAmount(value.wages) &&
    isOptionalBoolean(value.seasonal) &&
    isOptionalText(value.activityKey) &&
    isOptionalBoolean(value.household) &&
    (value.averagePremium === undefined || isAveragePremium(value.averagePremium)) &&
    (value.coverage === undefined ||
      (Array.isArray(value.coverage) && value.coverage.every(isCoverage)))
  );
}

function isHealthCredit(value: unknown): value is SmallEmployerHealthCreditFactValue {
  if (!isRecord(value)) return false;
  if (
    !isOptionalText(value.activityKey) ||
    !isOptionalOwner(value.owner) ||
    typeof value.shopCoverage !== "boolean" ||
    !isOptionalBoolean(value.qualifyingArrangement) ||
    !isOptionalText(value.marketplaceIdentifier) ||
    !isOptionalText(value.employmentTaxEin) ||
    typeof value.creditClaimedBefore2024 !== "boolean" ||
    !Array.isArray(value.employees) ||
    !value.employees.every(isEmployee) ||
    !isAveragePremium(value.averagePremium) ||
    !isAmount(value.stateSubsidiesAndCredits)
  ) {
    return false;
  }
  // Every non-household employee needs an activity key (either on the employee or on the fact).
  if (value.activityKey === undefined) {
    const employees = value.employees as HealthCreditEmployee[];
    return (
      employees.length > 0 &&
      employees.every((employee) => employee.household === true || isText(employee.activityKey))
    );
  }
  return true;
}

/* All small employer health credit facts on the return; malformed keys are listed so Cade records them again. */
export function readSmallEmployerHealthCreditFacts(facts: ReadonlyArray<FactRow>): {
  facts: SmallEmployerHealthCreditFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (each) =>
      each.category === HEALTH_CREDIT_CATEGORY && isSmallEmployerHealthCreditFactKey(each.key),
  );
  const valid: SmallEmployerHealthCreditFact[] = [];
  const malformedKeys: string[] = [];
  for (const row of rows) {
    if (isHealthCredit(row.value)) valid.push({ key: row.key, value: row.value });
    else malformedKeys.push(row.key);
  }
  return { facts: valid, malformedKeys };
}

/* Backward-compatible single-fact reader. */
export function readSmallEmployerHealthCreditFact(facts: ReadonlyArray<FactRow>): {
  fact?: SmallEmployerHealthCreditFact;
  malformed: boolean;
} {
  const { facts: valid, malformedKeys } = readSmallEmployerHealthCreditFacts(facts);
  if (malformedKeys.length > 0 && valid.length === 0) return { malformed: true };
  return { fact: valid[0], malformed: malformedKeys.length > 0 };
}
