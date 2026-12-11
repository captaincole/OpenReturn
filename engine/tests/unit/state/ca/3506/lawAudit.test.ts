/*
 * Law-audit findings of FTB 3506 (docs/law-audit/fixes/3506.md):
 * F1 (2024 expenses paid in 2025), F3 (CA-taxable earned income),
 * F4 (joint W-2 nonqualified pension / inmate wages / statutory employee),
 * F5 (K-1 1065 box 13 code O partnership benefits),
 * F6 (grace-period carryover with $0 W-2 box 10),
 * F7 (qualifying person dependent residency / 8332 / relationship / citizenship),
 * F8 (military pay AGI reduction on Form 540NR gap & FTB 3504 Form 540),
 * F9 (ITIN fallback dependent.tin),
 * F10 (P.O. box rejected on line 1f),
 * F11 (barred relative providers excluded on FTB 3506),
 * F20 (Schedule CA line 1e col B/C from FTB 3506 line 27 vs Form 1040 line 1e),
 * F25 (2024 marital status on Worksheet line 7).
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_CARE_KEYS,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_HSA_EARNINGS_KEYS,
  CA_MILITARY_PAY_KEY,
  CA_RESIDENCY_DECISION_KEY,
  CA_RESIDENCY_FACT_KEYS,
  CA_TRIBAL_MEMBER_KEYS,
  DEPENDENT_CARE_KEYS,
  HSA_COVERAGE_KEYS,
  OTHER_INCOME_KEYS,
  makeDependentCareProviderFactKey,
  makeDependentCareQualifyingPersonFactKey,
  makeDependentFactKey,
  makeForeignEarnedIncomeFactKey,
  makeInterestFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeW2FactKey,
  type CaPriorYearDependentCareFactValue,
  type CaTribalMemberFactValue,
  type DependentCareProviderFactValue,
  type DependentCareQualifyingPersonFactValue,
  type DependentFactValue,
  type ForeignEarnedIncomeFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { figurePartIII } from "../../../../../src/state/ca/3506/lines.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { ottilieScenario as base } from "../../../../scenarios/synthetic/ottilie/index.js";

const PRESCHOOL = makeDependentCareProviderFactKey("sunflower-hill");
const SITTER = makeDependentCareProviderFactKey("lupe-arroyo");
const MATEO = makeDependentCareQualifyingPersonFactKey("mateo-quintana");
const INES = makeDependentCareQualifyingPersonFactKey("ines-varela");
const MATEO_DEP = makeDependentFactKey("mateo-quintana");
const INES_DEP = makeDependentFactKey("ines-varela");
const ORCHARD_W2 = makeW2FactKey("valley-orchard");
const LIBRARY_W2 = makeW2FactKey("fresno-library");
const SIERRA_INT = makeInterestFactKey("sierra-cu");

const LINE_12 = "0.line.12_child_dependent_care_credit";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const factOf = (key: string) => base.facts.find((fact) => fact.key === key)!;

function factsWith(
  replace: Record<string, unknown> = {},
  drop: string[] = [],
  add: TaxFactRow[] = [],
): TaxFactRow[] {
  return [
    ...base.facts
      .filter((fact) => !drop.includes(fact.key))
      .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact)),
    ...add,
  ];
}

const added = (key: string, value: unknown, category = "dependents"): TaxFactRow => ({
  ...factOf(DEPENDENT_CARE_KEYS.expensesIncurred),
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(facts: TaxFactRow[] = base.facts, extra: AIDecisionRow[] = []) {
  const result = evaluateScenario({
    filing: { id: "form-3506-law-audit", taxYear: base.taxYear },
    facts,
    decisions: [
      ...base.decisions.filter(
        (each) => !extra.some((one) => one.decisionKey === each.decisionKey),
      ),
      ...extra,
    ],
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const gap = (formId: string, id: string) => {
    const found = field(formId, id) as { unsupported?: boolean } | undefined;
    return found?.unsupported === true;
  };
  const pending = () => {
    const { pendingDecisions, pendingFacts } = pendingInputs(result);
    return [...pendingDecisions, ...pendingFacts];
  };
  return { files, value, gap, pending };
}

const preschool = factOf(PRESCHOOL).value as DependentCareProviderFactValue;
const sitter = factOf(SITTER).value as DependentCareProviderFactValue;
const mateoCare = factOf(MATEO).value as DependentCareQualifyingPersonFactValue;
const inesCare = factOf(INES).value as DependentCareQualifyingPersonFactValue;
const mateoDep = factOf(MATEO_DEP).value as DependentFactValue;
const inesDep = factOf(INES_DEP).value as DependentFactValue;
const orchard = factOf(ORCHARD_W2).value as W2FactValue;
const library = factOf(LIBRARY_W2).value as W2FactValue;

/* Minimal single filer with one qualifying child and one CA provider, no benefits. */
function singleFilerFacts(overrides?: {
  wages?: number;
  w2?: Partial<W2FactValue>;
  expenses?: number;
  provider?: Partial<DependentCareProviderFactValue>;
  dependent?: Partial<DependentFactValue>;
  extra?: TaxFactRow[];
  drop?: string[];
}): TaxFactRow[] {
  const wages = overrides?.wages ?? 45_000;
  const expenses = overrides?.expenses ?? 3_000;
  return factsWith(
    {
      [ORCHARD_W2]: {
        ...orchard,
        box1: wages,
        box3: wages,
        box5: wages,
        box10: undefined,
        box16: wages,
        ...overrides?.w2,
      },
      [PRESCHOOL]: { ...preschool, amountPaid: expenses, ...overrides?.provider },
      [MATEO_DEP]: { ...mateoDep, ...overrides?.dependent },
      [MATEO]: { ...mateoCare, expensesPaid: expenses },
      [DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover]: 0,
      [DEPENDENT_CARE_KEYS.benefitsForfeited]: 0,
    },
    [
      LIBRARY_W2,
      SITTER,
      INES,
      INES_DEP,
      SIERRA_INT,
      "identity.spouse.name.first",
      "identity.spouse.name.last",
      "identity.spouse.occupation",
      "identity.spouse.ssn",
      "identity.spouse.dob",
      DEPENDENT_CARE_KEYS.studentOrDisabledSpouse,
      ...(overrides?.drop ?? []),
    ],
    overrides?.extra ?? [],
  );
}

const SINGLE = [decision("decisions.scope.filing_status", "single")];

const tribalCert = (rows: CaTribalMemberFactValue["exemptIncome"]): CaTribalMemberFactValue => ({
  tribeName: "Hoopa Valley Tribe",
  enrollmentNumber: "HV-1001",
  federallyRecognizedCaliforniaTribe: true,
  residesInOwnTribesIndianCountry: true,
  residences: [{ reservation: "Hoopa Valley Reservation", from: "2025-01-01", to: "2025-12-31" }],
  designee: { name: "Ada Council", title: "Tribal Clerk" },
  exemptIncome: rows,
  propertiesOutsideIndianCountry: [],
});

describe("3506-F1: 2024 expenses paid in 2025 without 2025 CA expenses/provider or with 2025 AGI > $100,000", () => {
  const priorWorksheet: CaPriorYearDependentCareFactValue = {
    expensesPaidIn2024: 0,
    qualifyingPersons: 1,
    excludedBenefits: 0,
    yourEarnedIncome: 35_000,
    priorYearLine6: 0,
    federalAgi: 35_000,
    californiaAgi: 35_000,
    marriedIn2024: false,
  };

  it("auto-files FTB 3506 and computes $125 on lines 11 and 12 with $0 2025 expenses and no 2025 provider", () => {
    const facts = singleFilerFacts({
      wages: 35_000,
      drop: [PRESCHOOL, MATEO, MATEO_DEP],
      extra: [
        added(CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 1_000),
        added(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet, priorWorksheet),
      ],
    }).map((fact) =>
      fact.key === DEPENDENT_CARE_KEYS.priorYearExpensesPaid ? { ...fact, value: 1_000 } : fact,
    );
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-3506")).toBe(true);
    // $1,000 * 25% = $250 * 50% = $125.
    expect(run.value("form-3506", "1.worksheet.15_prior_year_expenses_credit")).toBe(125);
    expect(run.value("form-3506", "0.line.11_prior_year_expenses_credit")).toBe(125);
    expect(run.value("form-3506", LINE_12)).toBe(125);
    expect(run.value("form-540", "line.40_child_dependent_care_credit")).toBe(125);
  });

  it("auto-files and waits for CA prior-year expenses when federal prior-year expenses > 0 with no 2025 expenses", () => {
    const facts = singleFilerFacts({
      wages: 35_000,
      drop: [PRESCHOOL, MATEO, MATEO_DEP],
    }).map((fact) =>
      fact.key === DEPENDENT_CARE_KEYS.priorYearExpensesPaid ? { ...fact, value: 1_000 } : fact,
    );
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-3506")).toBe(true);
    expect(run.pending()).toContain(CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid);
  });

  it("still computes line 11 and line 12 when 2025 federal AGI exceeds $100,000", () => {
    const facts = singleFilerFacts({
      wages: 110_000,
      extra: [
        added(CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 1_000),
        added(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet, priorWorksheet),
      ],
    }).map((fact) =>
      fact.key === DEPENDENT_CARE_KEYS.priorYearExpensesPaid ? { ...fact, value: 1_000 } : fact,
    );
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-3506")).toBe(true);
    expect(run.value("form-3506", "0.line.9_california_credit_decimal_amount")).toBeUndefined();
    expect(run.value("form-3506", "0.line.11_prior_year_expenses_credit")).toBe(125);
    expect(run.value("form-3506", LINE_12)).toBe(125);
  });

  it("still computes line 11 and line 12 when 2025 expenses are covered by benefits (line 30 stop)", () => {
    const facts = singleFilerFacts({
      wages: 45_000,
      w2: { box10: 3_000 },
      expenses: 500,
      extra: [
        added(CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 1_000),
        added(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet, priorWorksheet),
      ],
    }).map((fact) => {
      if (fact.key === DEPENDENT_CARE_KEYS.priorYearExpensesPaid) return { ...fact, value: 1_000 };
      if (fact.key === DEPENDENT_CARE_KEYS.expensesIncurred) return { ...fact, value: 3_500 };
      return fact;
    });
    const run = evaluate(facts, SINGLE);
    expect(run.value("form-3506", "1.line.30_limit_minus_benefits")).toBe(0);
    expect(run.value("form-3506", "0.line.11_prior_year_expenses_credit")).toBe(125);
    expect(run.value("form-3506", LINE_12)).toBe(125);
  });

  it("figurePartIII preserves priorYearCredit when 2025 federal AGI exceeds $100,000", () => {
    const lines = figurePartIII({
      columnE: [3_000],
      yourEarnedIncome: 110_000,
      spouseEarnedIncome: 110_000,
      federalAgi: 110_000,
      priorYearCredit: 125,
    });
    expect(lines.line9).toBeUndefined();
    expect(lines.line10).toBeUndefined();
    expect(lines.line11).toBe(125);
    expect(lines.line12).toBe(125);
  });
});

describe("3506-F3: California-taxable earned income on lines 4, 5, 19, and 20", () => {
  it("subtracts FTB 3504 California-exempt tribal wages, reducing line 4 and credit to $0", () => {
    const facts = singleFilerFacts({
      wages: 35_000,
      expenses: 3_000,
      extra: [
        added(
          CA_TRIBAL_MEMBER_KEYS.taxpayer,
          tribalCert([{ source: "Tribal Health Clinic", type: "wages", amount: 35_000 }]),
          "other",
        ),
      ],
    });
    const run = evaluate(facts, SINGLE);
    expect(run.value("form-3506", "0.line.4_your_earned_income")).toBe(0);
    expect(run.value("form-3506", "0.line.6_smallest_of_lines_3_4_5")).toBe(0);
    expect(run.value("form-3506", LINE_12)).toBe(0);
  });

  it("adds California-taxable employer HSA contributions (W-2 box 12 code W) per spouse on a joint return", () => {
    const facts = factsWith(
      {
        [ORCHARD_W2]: {
          ...orchard,
          box1: 45_000,
          box3: 45_000,
          box5: 45_000,
          box10: undefined,
          box16: 45_000,
        },
        [LIBRARY_W2]: {
          ...library,
          box1: 0,
          box3: 0,
          box5: 0,
          box12: [{ code: "W", amount: 2_000 }],
          box16: 0,
        },
        [MATEO]: { ...mateoCare, expensesPaid: 3_000 },
        [PRESCHOOL]: { ...preschool, amountPaid: 3_000 },
        [DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover]: 0,
        [DEPENDENT_CARE_KEYS.benefitsForfeited]: 0,
      },
      [SITTER, INES, INES_DEP, SIERRA_INT],
      [
        added("hsa.spouse.coverage_type", "self-only", "hsa"),
        added("hsa.spouse.coverage_months", 12, "hsa"),
        added("hsa.spouse.own_contributions", 0, "hsa"),
        added("hsa.spouse.employer_prior_year_in_code_w", 0, "hsa"),
        added("hsa.spouse.employer_paid_next_year", 0, "hsa"),
      ],
    );
    const run = evaluate(facts);
    expect(run.value("form-3506", "0.line.4_your_earned_income")).toBe(45_000);
    expect(run.value("form-3506", "0.line.5_spouse_rdp_earned_income")).toBe(2_000);
    expect(run.value("form-3506", "0.line.6_smallest_of_lines_3_4_5")).toBe(2_000);
    // $2,000 * 20% = $400 * 43% = $172.
    expect(run.value("form-3506", LINE_12)).toBe(172);
  });

  it("nets federal excess employer HSA contributions out of W-2 box 12 code W", () => {
    const facts = singleFilerFacts({
      wages: 1_000,
      w2: { box12: [{ code: "W", amount: 5_000 }] },
      expenses: 3_000,
      extra: [
        added(HSA_COVERAGE_KEYS.coverageType, "self-only", "hsa"),
        added(HSA_COVERAGE_KEYS.coverageMonths, 12, "hsa"),
        added(HSA_COVERAGE_KEYS.ownContributions, 0, "hsa"),
        added(HSA_COVERAGE_KEYS.employerPriorYearInCodeW, 0, "hsa"),
        added(HSA_COVERAGE_KEYS.employerPaidNextYear, 0, "hsa"),
        added(HSA_COVERAGE_KEYS.excessEmployerInWages, true, "hsa"),
        // $1,000 of wages is a sign that someone could claim the filer: the HSA lines wait for the answer.
        added(CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false, "other"),
      ],
    });
    // Self-only limit is $4,300 -> $700 excess is already in W-2 box 1 -> CA adds $4,300 (not $5,000).
    const run = evaluate(facts, SINGLE);
    expect(run.value("form-3506", "0.line.4_your_earned_income")).toBe(5_300);
  });
});

describe("3506-F4: joint earned income excludes nonqualified pensions, inmate wages, and statutory employee W-2s", () => {
  it("subtracts box 11 nonqualified deferred-comp pension from the sole spouse with box 11", () => {
    const facts = factsWith(
      {
        [ORCHARD_W2]: {
          ...orchard,
          box1: 30_000,
          box3: 30_000,
          box5: 30_000,
          box10: undefined,
          box16: 30_000,
        },
        [LIBRARY_W2]: {
          ...library,
          box1: 30_000,
          box3: 30_000,
          box5: 30_000,
          box11: 30_000,
          box16: 30_000,
        },
        [MATEO]: { ...mateoCare, expensesPaid: 3_000 },
        [PRESCHOOL]: { ...preschool, amountPaid: 3_000 },
        [DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover]: 0,
        [DEPENDENT_CARE_KEYS.benefitsForfeited]: 0,
      },
      [SITTER, INES, INES_DEP, SIERRA_INT],
      [added(OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1, 30_000, "other")],
    );
    const run = evaluate(facts);
    expect(run.value("form-2441", "0.line.5_spouse_earned_income")).toBe(0);
    expect(run.value("form-3506", "0.line.4_your_earned_income")).toBe(30_000);
    expect(run.value("form-3506", "0.line.5_spouse_rdp_earned_income")).toBe(0);
    expect(run.value("form-3506", LINE_12)).toBe(0);
  });

  it("returns unsupported on joint earned income when inmate wages in box 1 cannot be unambiguously attributed", () => {
    const facts = factsWith(
      {
        [ORCHARD_W2]: { ...orchard, box1: 30_000, box10: undefined, box16: 30_000 },
        [LIBRARY_W2]: { ...library, box1: 30_000, box16: 30_000 },
        [DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover]: 0,
        [DEPENDENT_CARE_KEYS.benefitsForfeited]: 0,
      },
      [SIERRA_INT],
      [added(OTHER_INCOME_KEYS.inmateWagesInW2Box1, 5_000, "other")],
    );
    const run = evaluate(facts);
    expect(run.gap("form-2441", "0.line.4_earned_income")).toBe(true);
    expect(run.gap("form-3506", "0.line.4_your_earned_income")).toBe(true);
  });

  it("excludes statutory employee W-2s from joint W-2 wages so they do not misalign with Form 1040 line 1a", () => {
    const facts = factsWith(
      {
        [ORCHARD_W2]: {
          ...orchard,
          box1: 40_000,
          box10: undefined,
          box16: 40_000,
        },
        [LIBRARY_W2]: {
          ...library,
          box1: 20_000,
          box13: { statutoryEmployee: true },
          box16: 20_000,
        },
        [MATEO]: { ...mateoCare, expensesPaid: 3_000 },
        [PRESCHOOL]: { ...preschool, amountPaid: 3_000 },
        [DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover]: 0,
        [DEPENDENT_CARE_KEYS.benefitsForfeited]: 0,
      },
      [SITTER, INES, INES_DEP, SIERRA_INT],
    );
    const run = evaluate(facts);
    expect(run.value("form-1040", "line.1a")).toBe(40_000);
    expect(run.value("form-2441", "0.line.4_earned_income")).toBe(40_000);
    expect(run.value("form-2441", "0.line.5_spouse_earned_income")).toBe(0);
    expect(run.value("form-3506", "0.line.5_spouse_rdp_earned_income")).toBe(0);
  });
});

describe("3506-F5: K-1 (Form 1065) box 13 code O partnership dependent care benefits", () => {
  it("triggers Form 2441 Part III and FTB 3506 Part IV and populates lines 12/22 and 13/23", () => {
    const k1Key = makePartnershipK1FactKey("oak-partners");
    const holdingKey = makeK1HoldingFactKey("oak-partners");
    const facts = singleFilerFacts({
      wages: 45_000,
      expenses: 3_000,
      extra: [
        added(
          k1Key,
          {
            form: "1065",
            entityName: "Oak Partners LP",
            entityEin: "12-3456789",
            boxes: [{ box: "13", code: "O", amount: 2_000 }],
          },
          "k1",
        ),
        added(holdingKey, { owner: "taxpayer", materiallyParticipated: true, atRisk: true }, "k1"),
      ],
    }).map((fact) =>
      fact.key === DEPENDENT_CARE_KEYS.expensesIncurred ? { ...fact, value: 5_000 } : fact,
    );
    const run = evaluate(facts, SINGLE);
    // Form 2441 Part III
    expect(run.value("form-2441", "1.line.12_benefits_received")).toBe(2_000);
    expect(run.value("form-2441", "1.line.22_yes")).toBe(true);
    expect(run.value("form-2441", "1.line.22_no")).toBe(false);
    expect(run.value("form-2441", "1.line.22_amount")).toBe(2_000);
    expect(run.value("form-2441", "1.line.24_deductible_benefits")).toBe(2_000);
    expect(run.value("form-2441", "1.line.29_line_27_minus_28")).toBe(1_000);
    expect(run.value("form-2441", "0.line.3_qualified_expenses_total")).toBe(1_000);
    // FTB 3506 Part IV
    expect(run.value("form-3506", "1.line.13_dependent_care_benefits_received")).toBe(2_000);
    expect(run.value("form-3506", "1.line.23_benefits_from_own_business")).toBe(2_000);
    expect(run.value("form-3506", "1.line.25_deductible_benefits")).toBe(2_000);
    expect(run.value("form-3506", "1.line.30_limit_minus_benefits")).toBe(1_000);
    expect(run.value("form-3506", "0.line.3_total_qualified_expenses")).toBe(1_000);
    expect(run.value("form-3506", "0.line.6_smallest_of_lines_3_4_5")).toBe(1_000);
  });
});

describe("3506-F6: grace-period carryover triggers Part III/IV even when W-2 box 10 is $0", () => {
  it("triggers Part III/IV, reduces line 30 to $2,000, and lowers credit from $258 to $172", () => {
    const facts = singleFilerFacts({
      wages: 45_000,
      expenses: 3_000,
    }).map((fact) => {
      if (fact.key === DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover) {
        return { ...fact, value: 1_000 };
      }
      if (fact.key === DEPENDENT_CARE_KEYS.expensesIncurred) {
        return { ...fact, value: 4_000 };
      }
      return fact;
    });
    const run = evaluate(facts, SINGLE);
    expect(run.value("form-2441", "1.line.12_benefits_received")).toBe(0);
    expect(run.value("form-2441", "1.line.13_grace_period_carryover")).toBe(1_000);
    expect(run.value("form-2441", "1.line.29_line_27_minus_28")).toBe(2_000);
    expect(run.value("form-3506", "1.line.13_dependent_care_benefits_received")).toBe(0);
    expect(run.value("form-3506", "1.line.14_carryover_used_grace_period")).toBe(1_000);
    expect(run.value("form-3506", "1.line.30_limit_minus_benefits")).toBe(2_000);
    expect(run.value("form-3506", "0.line.3_total_qualified_expenses")).toBe(2_000);
    // $2,000 * 20% = $400 * 43% = $172.
    expect(run.value("form-3506", LINE_12)).toBe(172);
  });
});

describe("3506-F7: linked dependent eligibility checks (residency, 8332, relationship, citizenship)", () => {
  it("disqualifies a noncustodial parent claiming a child via Form 8332", () => {
    const facts = singleFilerFacts({
      dependent: { monthsLivedWithYou: 3, form8332Release: true },
    });
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-2441")).toBe(false);
    expect(run.files("form-3506")).toBe(false);
  });

  it("disqualifies a disabled dependent living apart (monthsLivedWithYou = 0)", () => {
    const facts = singleFilerFacts({
      dependent: {
        relationship: "Parent",
        dob: "04/10/1955",
        monthsLivedWithYou: 0,
        permanentlyDisabled: true,
      },
    }).map((fact) =>
      fact.key === MATEO
        ? { ...fact, value: { ...(fact.value as object), unableToCareForSelf: true } }
        : fact,
    );
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-2441")).toBe(false);
    expect(run.files("form-3506")).toBe(false);
  });

  it("disqualifies a non-disabled under-13 cousin (Qualifying Relative, not Qualifying Child)", () => {
    const facts = singleFilerFacts({
      dependent: { relationship: "Cousin", dob: "03/14/2020", permanentlyDisabled: false },
    });
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-2441")).toBe(false);
    expect(run.files("form-3506")).toBe(false);
  });

  it("disqualifies a non-citizen/non-resident dependent without a § 152(b)(3) exception, but allows Canada/Mexico resident", () => {
    const disqualified = evaluate(
      singleFilerFacts({ dependent: { usCitizenOrResident: false } }),
      SINGLE,
    );
    expect(disqualified.files("form-2441")).toBe(false);
    expect(disqualified.files("form-3506")).toBe(false);

    const canadaResident = evaluate(
      singleFilerFacts({
        dependent: { usCitizenOrResident: false, residentOfCanadaOrMexico: true },
      }),
      SINGLE,
    );
    expect(canadaResident.files("form-2441")).toBe(true);
    expect(canadaResident.files("form-3506")).toBe(true);
  });
});

describe("3506-F8: military pay AGI reduction on Form 540NR gap check and Form 540 FTB 3504", () => {
  it("reports Form 540NR line 50 gap when nonresident military pay brings adjusted federal AGI <= $100,000", () => {
    const facts = singleFilerFacts({
      wages: 120_000,
      expenses: 3_000,
      extra: [
        added(
          CA_RESIDENCY_FACT_KEYS.taxpayer,
          {
            residency: "nonresident",
            domicileState: "TX",
            militaryStationState: "CA",
            nonresidentAllYearState: "TX",
            daysInCalifornia: 365,
            ownedCaliforniaProperty: false,
          },
          "identity",
        ),
        added(CA_MILITARY_PAY_KEY, 60_000, "wages"),
      ],
    });
    const run = evaluate(facts, [
      ...SINGLE,
      decision(CA_RESIDENCY_DECISION_KEY, "non_resident"),
      decision("decisions.scope.must_file_ca_540", false),
      decision("decisions.scope.must_file_540nr", true),
    ]);
    expect(run.gap("form-540nr", "1.line.50_child_dependent_care_credit")).toBe(true);
  });

  it("subtracts FTB 3504 exempt military pay from federal AGI on lines 7 and 9 of Form 540's FTB 3506", () => {
    const facts = singleFilerFacts({
      wages: 80_000,
      expenses: 3_000,
      extra: [
        added(
          CA_TRIBAL_MEMBER_KEYS.taxpayer,
          tribalCert([{ source: "U.S. Army", type: "military", amount: 50_000 }]),
          "other",
        ),
      ],
    });
    const run = evaluate(facts, SINGLE);
    // Earned income = $80,000 - $50,000 = $30,000; refigured AGI = $80,000 - $50,000 = $30,000 -> 27% * 50%.
    expect(run.value("form-3506", "0.line.4_your_earned_income")).toBe(30_000);
    expect(run.value("form-3506", "0.line.7_federal_credit_decimal_amount")).toBe("27");
    expect(run.value("form-3506", "0.line.9_california_credit_decimal_amount")).toBe("50");
    // $3,000 * 27% = $810 * 50% = $405.
    expect(run.value("form-3506", LINE_12)).toBe(405);
  });

  it("errs toward filing on Form 540NR when a nonresident servicemember's military pay is not yet stated", () => {
    const facts = singleFilerFacts({
      wages: 120_000,
      expenses: 3_000,
      extra: [
        added(
          CA_RESIDENCY_FACT_KEYS.taxpayer,
          {
            residency: "nonresident",
            domicileState: "TX",
            militaryStationState: "CA",
            nonresidentAllYearState: "TX",
            daysInCalifornia: 365,
            ownedCaliforniaProperty: false,
          },
          "identity",
        ),
      ],
    });
    const run = evaluate(facts, [
      ...SINGLE,
      decision(CA_RESIDENCY_DECISION_KEY, "non_resident"),
      decision("decisions.scope.must_file_ca_540", false),
      decision("decisions.scope.must_file_540nr", true),
    ]);
    expect(run.gap("form-540nr", "1.line.50_child_dependent_care_credit")).toBe(true);
  });
});

describe("3506-F9: ITIN fallback to dependent.tin on line 2 column (b)", () => {
  it("reads dependent.tin when dependent.ssn is absent and does not flag a missing input", () => {
    const facts = singleFilerFacts({
      dependent: { ssn: undefined, tin: "900-70-1234" },
    });
    const run = evaluate(facts, SINGLE);
    expect(run.value("form-3506", "0.line.2_row1_ssn_col_b")).toBe("900701234");
    expect(run.value("form-2441", "0.line.2_row_1_ssn")).toBe("900701234");
    expect(run.pending()).not.toContain(MATEO);
  });
});

describe("3506-F10: P.O. box address rejected on line 1f", () => {
  it("leaves line 1f blank and flags the provider fact when billing address fallback is a P.O. box", () => {
    const facts = singleFilerFacts({
      provider: {
        address: { line1: "P.O. Box 420", city: "Fresno", state: "CA", zip: "93705" },
      },
    });
    const run = evaluate(facts, SINGLE);
    expect(run.value("form-3506", "0.line.1b_care_provider_address_provider1")).toBe(
      "P.O. Box 420, Fresno, CA 93705",
    );
    expect(
      run.value("form-3506", "0.line.1f_address_where_care_provided_provider1"),
    ).toBeUndefined();
    expect(run.pending()).toContain(PRESCHOOL);
  });
});

describe("3506-F11: barred relative care providers excluded on FTB 3506", () => {
  it("excludes a claimed dependent provider matching dependent SSN and reduces credit to $0", () => {
    const facts = singleFilerFacts({
      wages: 45_000,
      expenses: 3_000,
      provider: { name: "Teen Quintana", tin: "400-00-0399", providerType: "person" },
      extra: [
        added(makeDependentFactKey("teen"), {
          firstName: "Teen",
          lastName: "Quintana",
          relationship: "Son",
          ssn: "400-00-0399",
          dob: "05/05/2008",
          monthsLivedWithYou: 12,
          usCitizenOrResident: true,
        }),
      ],
    });
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-3506")).toBe(false);
  });

  it("subtracts a barred CA provider's payments for 1 child and reports a split gap for 2+ children", () => {
    const oneChild = evaluate(
      singleFilerFacts({
        wages: 45_000,
        expenses: 5_000,
        provider: { amountPaid: 2_000 },
        extra: [
          added(makeDependentCareProviderFactKey("other-parent"), {
            ...sitter,
            name: "Pat Roe",
            tin: "400-00-0999",
            amountPaid: 3_000,
            barredRelative: true,
          }),
        ],
      }),
      SINGLE,
    );
    expect(oneChild.value("form-3506", "0.line.1a_care_provider_name_provider2")).toBeUndefined();
    expect(oneChild.value("form-3506", "0.line.2_row1_qualified_expenses_col_e")).toBe(2_000);
    // $2,000 * 20% = $400 * 43% = $172.
    expect(oneChild.value("form-3506", LINE_12)).toBe(172);

    const twoChildren = evaluate(
      factsWith(
        {
          [SITTER]: { ...sitter, barredRelative: true },
        },
        [],
      ),
    );
    expect(twoChildren.gap("form-3506", "1.line.31_total_column_e_expenses")).toBe(true);
  });
});

describe("3506-F20: Schedule CA line 1e wires FTB 3506 line 27 vs Form 1040 line 1e", () => {
  it("subtracts $5,000 on Schedule CA line 1e col B when Form 2555 makes federal line 1e = $5,000 and CA line 27 = $0", () => {
    const form2555: ForeignEarnedIncomeFactValue = {
      foreignAddress: "10 Rue de Rivoli, Paris, France",
      occupation: "Orchard manager",
      employer: {
        name: "Valley Orchard Cooperative",
        usAddress: "900 Packing House Rd, Fresno, CA 93706",
        foreignAddress: "10 Rue de Rivoli, Paris, France",
        types: ["us_company"],
      },
      lastYearFiled: 2024,
      citizenship: "United States",
      taxHomes: [{ location: "Paris, France", established: "01/01/2024" }],
      bonaFideResidence: {
        began: "01/01/2024",
        livingQuarters: ["rented_house"],
        nonresidentStatement: false,
        foreignIncomeTaxRequired: true,
        usVisits: [],
        contractTerms: "Multi-year Paris assignment.",
        visaType: "Work visa",
        visaLimitedStay: false,
      },
      wages: 60_000,
    };
    const facts = singleFilerFacts({
      wages: 60_000,
      w2: { box10: 5_000 },
      expenses: 0,
      drop: [PRESCHOOL, MATEO, MATEO_DEP],
      extra: [added(makeForeignEarnedIncomeFactKey("taxpayer"), form2555, "foreign")],
    }).map((fact) =>
      fact.key === DEPENDENT_CARE_KEYS.expensesIncurred ? { ...fact, value: 5_000 } : fact,
    );
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-3506")).toBe(true);
    expect(run.value("form-2441", "1.line.26_taxable_benefits")).toBe(5_000);
    expect(run.value("form-1040", "line.1e")).toBe(5_000);
    expect(run.value("form-3506", "1.line.27_taxable_benefits")).toBe(0);
    expect(run.value("schedule-ca", "0.line.1e_federal")).toBe(5_000);
    expect(run.value("schedule-ca", "0.line.1e_subtractions")).toBe(5_000);
    expect(run.value("schedule-ca", "0.line.1e_additions")).toBeUndefined();
    expect(run.value("form-540", "line.17_ca_agi")).toBe(60_000);
  });

  it("subtracts $2,000 on Schedule CA line 1e col B when spouse employer HSA lifts CA earned income on a joint return", () => {
    const facts = factsWith(
      {
        [ORCHARD_W2]: {
          ...orchard,
          box1: 110_000,
          box3: 110_000,
          box5: 110_000,
          box10: 2_000,
          box16: 110_000,
        },
        [LIBRARY_W2]: {
          ...library,
          box1: 0,
          box3: 0,
          box5: 0,
          box12: [{ code: "W", amount: 2_000 }],
          box16: 0,
        },
        [DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover]: 0,
        [DEPENDENT_CARE_KEYS.benefitsForfeited]: 0,
        [DEPENDENT_CARE_KEYS.expensesIncurred]: 2_000,
      },
      [PRESCHOOL, SITTER, MATEO, INES, MATEO_DEP, INES_DEP, SIERRA_INT],
      [
        added("hsa.spouse.coverage_type", "self-only", "hsa"),
        added("hsa.spouse.coverage_months", 12, "hsa"),
        added("hsa.spouse.own_contributions", 0, "hsa"),
        added("hsa.spouse.employer_prior_year_in_code_w", 0, "hsa"),
        added("hsa.spouse.employer_paid_next_year", 0, "hsa"),
        // Schedule CA lines 2b and 3b column C: the spouse's HSA earned nothing.
        added(CA_HSA_EARNINGS_KEYS.spouse, { interest: 0, dividends: 0 }, "state_local_tax"),
      ],
    );
    const run = evaluate(facts);
    expect(run.files("form-3506")).toBe(true);
    expect(run.value("form-2441", "1.line.26_taxable_benefits")).toBe(2_000);
    expect(run.value("form-3506", "1.line.27_taxable_benefits")).toBe(0);
    expect(run.value("schedule-ca", "0.line.1e_subtractions")).toBe(2_000);
    expect(run.value("schedule-ca", "0.line.1e_additions")).toBeUndefined();
    expect(run.value("form-540", "line.17_ca_agi")).toBe(112_000);
  });

  it("adds $5,000 on Schedule CA line 1e col C when FTB 3504 tribal wages make CA line 27 = $5,000 and federal line 1e = $0", () => {
    const facts = singleFilerFacts({
      wages: 35_000,
      w2: { box10: 5_000 },
      expenses: 0,
      drop: [PRESCHOOL, MATEO, MATEO_DEP],
      extra: [
        added(
          CA_TRIBAL_MEMBER_KEYS.taxpayer,
          tribalCert([{ source: "Tribal Health Clinic", type: "wages", amount: 35_000 }]),
          "other",
        ),
      ],
    }).map((fact) =>
      fact.key === DEPENDENT_CARE_KEYS.expensesIncurred ? { ...fact, value: 5_000 } : fact,
    );
    const run = evaluate(facts, SINGLE);
    expect(run.files("form-3506")).toBe(true);
    expect(run.value("form-2441", "1.line.26_taxable_benefits")).toBe(0);
    expect(run.value("form-3506", "1.line.27_taxable_benefits")).toBe(5_000);
    expect(run.value("schedule-ca", "0.line.1e_subtractions")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.1e_additions")).toBe(5_000);
    expect(run.value("form-540", "line.17_ca_agi")).toBe(5_000);
  });
});

describe("3506-F25: Worksheet line 7 uses 2024 marital status instead of 2025 filing status", () => {
  it("uses spouse's $0 2024 earned income when married in 2024 even though filing Single in 2025", () => {
    const facts = singleFilerFacts({
      wages: 50_000,
      expenses: 0,
      drop: [PRESCHOOL, MATEO, MATEO_DEP],
      extra: [
        added(CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 1_000),
        added(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet, {
          expensesPaidIn2024: 2_000,
          qualifyingPersons: 1,
          excludedBenefits: 0,
          yourEarnedIncome: 50_000,
          spouseEarnedIncome: 0,
          priorYearLine6: 0,
          federalAgi: 50_000,
          californiaAgi: 50_000,
          marriedIn2024: true,
        }),
      ],
    }).map((fact) =>
      fact.key === DEPENDENT_CARE_KEYS.priorYearExpensesPaid ? { ...fact, value: 1_000 } : fact,
    );
    const run = evaluate(facts, SINGLE);
    expect(run.value("form-3506", "1.worksheet.7_smaller_prior_year_earned_income")).toBe(0);
    expect(run.value("form-3506", "0.line.11_prior_year_expenses_credit")).toBe(0);
    expect(run.value("form-3506", LINE_12)).toBe(0);
  });

  it("ignores spouse earned income when single in 2024 even though filing MFJ in 2025", () => {
    const facts = factsWith(
      { [DEPENDENT_CARE_KEYS.priorYearExpensesPaid]: 1_000 },
      [],
      [
        added(CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 1_000),
        added(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet, {
          expensesPaidIn2024: 0,
          qualifyingPersons: 1,
          excludedBenefits: 0,
          yourEarnedIncome: 50_000,
          priorYearLine6: 0,
          federalAgi: 50_000,
          californiaAgi: 50_000,
          marriedIn2024: false,
        }),
      ],
    );
    const run = evaluate(facts);
    expect(run.value("form-3506", "1.worksheet.7_smaller_prior_year_earned_income")).toBe(50_000);
    // $1,000 * 20% = $200 * 43% = $86.
    expect(run.value("form-3506", "0.line.11_prior_year_expenses_credit")).toBe(86);
  });

  it("waits and flags priorYearWorksheet when marriedIn2024 is absent", () => {
    const facts = factsWith(
      { [DEPENDENT_CARE_KEYS.priorYearExpensesPaid]: 1_000 },
      [],
      [
        added(CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 1_000),
        added(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet, {
          expensesPaidIn2024: 0,
          qualifyingPersons: 1,
          excludedBenefits: 0,
          yourEarnedIncome: 50_000,
          spouseEarnedIncome: 40_000,
          priorYearLine6: 0,
          federalAgi: 50_000,
          californiaAgi: 50_000,
        }),
      ],
    );
    const run = evaluate(facts);
    expect(run.pending()).toContain(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet);
    expect(run.value("form-3506", "0.line.11_prior_year_expenses_credit")).toBeUndefined();
  });
});
