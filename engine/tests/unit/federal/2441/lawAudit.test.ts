/*
 * Law-audit findings of Form 2441 (docs/law-audit/fixes/2441.md): 2024
 * expenses paid in 2025 behind a closed Part II (F1), nontaxable combat pay
 * (F2), and a care provider who is a barred relative (F3).
 */

import { describe, expect, it } from "vitest";
import {
  DEPENDENT_CARE_KEYS,
  makeDependentCareProviderFactKey,
  makeDependentCareQualifyingPersonFactKey,
  makeDependentFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import { form2441Bindings } from "../../../../src/federal/2441/bindings.js";
import type {
  DependentCarePersonRow,
  Form2441FilingInfo,
} from "../../../../src/federal/2441/filingInfo.js";
import { resolve2441Info } from "../../../../src/federal/2441/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Binding = (form: Record<string, unknown>, info: Form2441FilingInfo) => unknown;
type Fact = { key: string; category: string; value: unknown };

const row = (slug: string, expensesPaid: number): DependentCarePersonRow => ({
  factKey: makeDependentCareQualifyingPersonFactKey(slug),
  firstName: "Kid",
  lastName: slug,
  ssn: "400000001",
  ageAtYearEnd: 5,
  expensesPaid,
});

const PROVIDER = {
  name: "ABC Care",
  address: { line1: "1 Main St", city: "Town", state: "CA", zip: "90000" },
  tin: "12-3456789",
  householdEmployee: false,
  amountPaid: 4000,
};

/* Evaluates every binding against each other and the other forms' lines. */
function evaluate(info: Form2441FilingInfo, otherForms: Record<string, unknown>) {
  const bindings = form2441Bindings() as Record<string, Binding>;
  const form: Record<string, unknown> = new Proxy(otherForms, {
    get: (values: Record<string, unknown>, key: string) =>
      key in bindings ? bindings[key](form, info) : values[key],
  });
  return Object.fromEntries(Object.keys(bindings).map((key) => [key, form[key]]));
}

const UNSUPPORTED = { unsupported: true };

describe("2441-F1: 2024 expenses paid in 2025 when Part II is closed", () => {
  /* One child, $5,000 of box 10 benefits excluded, $4,000 more paid, $600 of 2024 care paid in 2025. */
  const info: Form2441FilingInfo = {
    filingStatus: "single",
    dependentCareProviders: [PROVIDER],
    dependentCarePersons: [row("kid", 4000)],
    dependentCarePriorYearExpensesPaid: 600,
    dependentCareBenefits: 5000,
    dependentCareBenefitsByW2: [5000],
    dependentCareGracePeriodCarryover: 0,
    dependentCareBenefitsForfeited: 0,
    dependentCareExpensesIncurred: 9000,
    dependentCarePlanExclusionLimit: 5000,
    hasBusiness: false,
  };
  const otherForms = {
    "form-1040.line.1a": 80000,
    "form-1040.line.1z": 80000,
    "form-1040.line.11a": 80000,
    "form-1040.line.18": 9000,
  };

  it("line 29 is 0, and line 9b is still the Worksheet A gap, not a blank", () => {
    const lines = evaluate(info, otherForms);
    expect(lines["1.line.29_line_27_minus_28"]).toBe(0);
    expect(lines["0.line.9b_prior_year_expenses"]).toMatchObject(UNSUPPORTED);
    expect(lines["0.line.10_tax_liability_limit"]).toBe(9000);
  });

  it("the only payment in 2025 was for 2024 care: the form files and asks nothing new", () => {
    const facts: Fact[] = [
      {
        key: makeDependentCareQualifyingPersonFactKey("kid"),
        category: "dependents",
        value: {
          firstName: "Kid",
          lastName: "Doe",
          ssn: "400000001",
          dob: "01/01/2020",
          expensesPaid: 0,
        },
      },
      { key: DEPENDENT_CARE_KEYS.priorYearExpensesPaid, category: "dependents", value: 600 },
    ];
    const resolved = resolve2441Info(
      makeResolverInputs({
        facts,
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(resolved.mustFile?.["form-2441"]?.value).toBe(true);
    const lines = evaluate(
      { ...resolved, filingStatus: "single", dependentCareProviders: [PROVIDER] },
      otherForms,
    );
    expect(lines["0.line.9b_prior_year_expenses"]).toMatchObject(UNSUPPORTED);
  });
});

describe("2441-F2: nontaxable combat pay in earned income", () => {
  /* Single, no taxable wages, $30,000 in W-2 box 12 code Q, two children, $6,000 of care. */
  const info: Form2441FilingInfo = {
    filingStatus: "single",
    dependentCareProviders: [{ ...PROVIDER, amountPaid: 6000 }],
    dependentCarePersons: [row("one", 3000), row("two", 3000)],
    dependentCarePriorYearExpensesPaid: 0,
    dependentCareCombatPay: { taxpayer: 30000, spouse: 0 },
    hasBusiness: false,
  };
  const otherForms = {
    "form-1040.line.1z": 0,
    "form-1040.line.11a": 20000,
    "form-1040.line.18": 2000,
  };

  it("the election lifts line 4 to $30,000, so line 6 is $6,000, not $0", () => {
    const lines = evaluate(info, otherForms);
    expect(lines["0.line.4_earned_income"]).toBe(30000);
    expect(lines["0.line.6_smallest_of_3_4_5"]).toBe(6000);
  });

  it("not elected when the other earned income already covers line 3", () => {
    const lines = evaluate(info, { ...otherForms, "form-1040.line.1z": 40000 });
    expect(lines["0.line.4_earned_income"]).toBe(40000);
  });

  it("the resolver adds each person's W-2 box 12 code Q", () => {
    const resolved = resolve2441Info(
      makeResolverInputs({
        facts: [
          {
            key: makeW2FactKey("army"),
            category: "wages",
            value: { box1: 0, box12: [{ code: "Q", amount: 30000 }] },
          },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(resolved.dependentCareCombatPay).toEqual({ taxpayer: 30000, spouse: 0 });
  });
});

describe("2441-F3: a care provider who is a barred relative", () => {
  const person = (expensesPaid: number): Fact => ({
    key: makeDependentCareQualifyingPersonFactKey("kid"),
    category: "dependents",
    value: { firstName: "Kid", lastName: "Doe", ssn: "400000001", dob: "01/01/2020", expensesPaid },
  });
  const provider = (slug: string, value: object): Fact => ({
    key: makeDependentCareProviderFactKey(slug),
    category: "dependents",
    value: { ...PROVIDER, ...value },
  });
  const resolve = (facts: Fact[]) =>
    resolve2441Info(
      makeResolverInputs({
        facts,
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );

  it("$3,000 paid to the filer's 17-year-old dependent child does not count: line 2 (d) is $0, not $3,000", () => {
    const resolved = resolve([
      person(3000),
      {
        key: makeDependentFactKey("teen"),
        category: "dependents",
        value: {
          firstName: "Teen",
          lastName: "Doe",
          relationship: "Son",
          ssn: "400000002",
          dob: "03/03/2008",
        },
      },
      provider("teen", { name: "Teen Doe", tin: "400-00-0002", amountPaid: 3000 }),
    ]);
    expect(resolved.dependentCarePersons?.[0]?.expensesPaid).toBe(0);
    expect(resolved.dependentCareProviders).toEqual([]);
    expect(resolved.mustFile?.["form-2441"]?.value).toBe(false);
  });

  it("the child's other parent, stated as a barred relative, does not count either", () => {
    const resolved = resolve([
      person(5000),
      provider("center", { amountPaid: 2000 }),
      provider("other-parent", {
        name: "Pat Roe",
        tin: "400-00-0009",
        amountPaid: 3000,
        barredRelative: true,
      }),
    ]);
    expect(resolved.dependentCarePersons?.[0]?.expensesPaid).toBe(2000);
    expect(resolved.dependentCareProviders?.map((each) => each.name)).toEqual(["ABC Care"]);
  });
});
