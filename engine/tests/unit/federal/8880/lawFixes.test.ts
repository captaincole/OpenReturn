/*
 * Law audit fixes for Form 8880 (8880-F1 through 8880-F4):
 * - 8880-F1: W-2 box 12 code G asks for the governmental 457(b) elective deferral part.
 * - 8880-F2: Form 8880 files from settled Form 1040 line 11a when agiFloor is undefined
 *            or over the limit because of Schedule 1 deductions or losses.
 * - 8880-F3: Line 8 adds back section 933 Puerto Rico excluded income (puerto_rico.residence)
 *            and waits while its amount is missing.
 * - 8880-F4: Credit Limit Worksheet line 2 surfaces gaps on Schedule 3 lines 2 and 3 and
 *            waits while any filed upstream credit (lines 1, 2, 3, 6d, 6l) waits.
 */

import { describe, expect, it } from "vitest";
import {
  DEPENDENT_CARE_KEYS,
  EDUCATOR_EXPENSE_KEYS,
  EIC_KEYS,
  ELDERLY_OR_DISABLED_KEYS,
  FORM_8862_KEYS,
  PUERTO_RICO_RESIDENCE_KEY,
  STUDENT_LOAN_KEYS,
  makeDependentCareProviderFactKey,
  makeDependentCareQualifyingPersonFactKey,
  makeDividendFactKey,
  makeEducationCreditStudentFactKey,
  makeForm1098TFactKey,
  makeForm8986FactKey,
  makeInterestFactKey,
  makeRentalFactKey,
  makeSaversCreditFactKey,
  makeStudentLoanInterestFactKey,
  makeW2FactKey,
  type RentalFactValue,
  type SaversCreditFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { harineScenario } from "../../../scenarios/synthetic/harine/index.js";
import {
  COLLEGE_1098T_KEY,
  UNIVERSITY_1098T_KEY,
} from "../../../scenarios/synthetic/perrin/facts.js";
import { perrinScenario } from "../../../scenarios/synthetic/perrin/index.js";

const USER_ID = "form-8880-law-fixes";
const TAX_YEAR = 2025;
const CREATED_AT = "2026-12-06T00:00:00Z";
// The two tuition statements in the AOTC ban test both show the last four digits 8863.
const FILER_SSN = "666-01-8863";
const TAXPAYER_KEY = makeSaversCreditFactKey("taxpayer");

const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: USER_ID,
  taxYear: TAX_YEAR,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: CREATED_AT,
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: USER_ID, taxYear: TAX_YEAR, key, decision: value, rationale: "test" });

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

const saver = (value: Partial<SaversCreditFactValue>): SaversCreditFactValue => ({
  fullTimeStudent: false,
  claimedAsDependent: false,
  otherDistributions: 0,
  ...value,
});

/* A minimal single filer with one W-2 and standard deduction. */
function singleFiler(
  wages: number,
  box12: W2FactValue["box12"],
  opts: {
    dob?: string;
    saverValue?: Partial<SaversCreditFactValue>;
    extraFacts?: TaxFactRow[];
    extraDecisions?: AIDecisionRow[];
  } = {},
) {
  const w2: W2FactValue = {
    owner: "taxpayer",
    employerName: "Acme Corp",
    employerEin: "00-0001234",
    employerAddress: { line1: "1 Main St", city: "Austin", state: "TX", zip: "78701" },
    employee: {
      firstName: "Sam",
      lastName: "Rivera",
      ssn: FILER_SSN,
      address: { line1: "2 Oak St", city: "Austin", state: "TX", zip: "78701" },
    },
    box1: wages,
    box2: 1000,
    box3: wages,
    box4: wages * 0.062,
    box5: wages,
    box6: wages * 0.0145,
    box12,
    box13: { retirementPlan: (box12?.length ?? 0) > 0 },
  };
  const facts: TaxFactRow[] = [
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.first", value: "Sam" }),
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.last", value: "Rivera" }),
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "ssn", value: FILER_SSN }),
    identityFact({
      userId: USER_ID,
      taxYear: TAX_YEAR,
      suffix: "dob",
      value: opts.dob ?? "05/10/1990",
    }),
    fact("wages", makeW2FactKey("acme"), w2),
    fact("retirement", TAXPAYER_KEY, saver(opts.saverValue ?? {})),
    ...(opts.extraFacts ?? []),
  ];
  const decisionList: AIDecisionRow[] = [
    decision("decisions.scope.must_file_federal", true),
    decision("decisions.scope.filing_status", "single"),
    decision("decisions.scope.has_digital_assets", false),
    decision("decisions.scope.has_reportable_sales", false),
    decision("decisions.itemize_vs_standard", "standard"),
    decision("decisions.scope.must_file_ca_540", false),
    decision("decisions.scope.ca_residency", "non_resident"),
    ...(opts.extraDecisions ?? []),
  ];
  const decisions = [...new Map(decisionList.map((entry) => [entry.decisionKey, entry])).values()];
  return evaluate(facts, decisions);
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8880-law-fixes", taxYear: TAX_YEAR },
    facts,
    decisions,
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
  const line = (id: string) => value("form-8880", id);
  const missing = result.forms.get("form-8880")?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

describe("8880-F1: W-2 box 12 code G (governmental 457(b) elective deferrals only)", () => {
  it("waits and asks for the savers credit fact when W-2 box 12 code G has no governmental 457(b) answer", () => {
    const run = singleFiler(23000, [{ code: "G", amount: 2000 }]);
    expect(run.files("form-8880")).toBe(true);
    expect(run.missing).toContain(TAXPAYER_KEY);
    expect(run.line("0.line.2_elective_deferrals_col_a")).toBeUndefined();
    expect(run.line("0.line.12_retirement_savings_credit")).toBeUndefined();
  });

  it("excludes nongovernmental 457(b) or employer nonelective code G ($0 governmental elective deferrals)", () => {
    const run = singleFiler(23000, [{ code: "G", amount: 2000 }], {
      saverValue: { governmental457bDeferrals: 0 },
    });
    expect(run.files("form-8880")).toBe(false);
    expect(run.value("schedule-3", "0.line.4")).toBeUndefined();
  });

  it("counts only the stated governmental 457(b) elective deferral portion of code G", () => {
    // $2,000 code G: $1,200 employee elective deferral to governmental 457(b) + $800 employer contribution.
    const run = singleFiler(23000, [{ code: "G", amount: 2000 }], {
      saverValue: { governmental457bDeferrals: 1200 },
    });
    expect(run.files("form-8880")).toBe(true);
    expect(run.line("0.line.2_elective_deferrals_col_a")).toBe(1200);
    expect(run.line("0.line.10_line_7_times_line_9")).toBe(600);
    expect(run.line("0.line.12_retirement_savings_credit")).toBe(600);
    expect(run.value("schedule-3", "0.line.4")).toBe(600);
  });

  it("keeps other W-2 deferral codes when code G is nongovernmental ($0)", () => {
    const run = singleFiler(
      23000,
      [
        { code: "D", amount: 1000 },
        { code: "G", amount: 2000 },
      ],
      { saverValue: { governmental457bDeferrals: 0 } },
    );
    expect(run.line("0.line.2_elective_deferrals_col_a")).toBe(1000);
    expect(run.line("0.line.12_retirement_savings_credit")).toBe(500);
  });

  it("does not ask for code G breakdown when the person is a full-time student", () => {
    const run = singleFiler(23000, [{ code: "G", amount: 2000 }], {
      saverValue: { fullTimeStudent: true },
    });
    expect(run.files("form-8880")).toBe(false);
    expect(run.missing).toEqual([]);
  });
});

describe("8880-F2: filing resolver uses settled Form 1040 line 11a", () => {
  it("files when student loan interest (Schedule 1 line 21) brings AGI to $38,500 (<= $39,500)", () => {
    const run = singleFiler(41000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("education", makeStudentLoanInterestFactKey("acme-loans"), {
          lenderName: "Acme Loans",
          box1: 2500,
        }),
        fact("education", STUDENT_LOAN_KEYS.claimedAsDependent, false),
      ],
    });
    expect(run.value("form-1040", "line.11a")).toBe(38500);
    expect(run.files("form-8880")).toBe(true);
    expect(run.files("schedule-3")).toBe(true);
    expect(run.line("0.line.8_adjusted_gross_income")).toBe(38500);
    expect(run.line("0.line.9_applicable_decimal_amount")).toBe("1");
    expect(run.line("0.line.12_retirement_savings_credit")).toBe(200);
    expect(run.value("schedule-3", "0.line.4")).toBe(200);
  });

  it("files when a rental with 10 personal-use days leaves agiFloor undefined but settled AGI is $23,000", () => {
    const rental: RentalFactValue = {
      propertyType: "vacation_short_term",
      address: { street: "9 Shore Rd", city: "Bend", state: "OR", zip: "97701" },
      fairRentalDays: 10,
      personalUseDays: 10,
      rentsReceived: 1000,
      expenses: { insurance: 2000 },
      averageCustomerUseDays: 10,
      significantPersonalServices: false,
      allInvestmentAtRisk: true,
      activeParticipation: true,
      priorYearUnallowedLoss: 0,
      qualifiedBusiness: false,
    };
    const run = singleFiler(23000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("rental", makeRentalFactKey("cabin"), rental),
        fact("rental", "rental.payments_require_1099", false),
        fact("rental", "rental.real_estate_professional", false),
      ],
    });
    expect(run.value("form-1040", "line.11a")).toBe(23000);
    expect(run.files("form-8880")).toBe(true);
    expect(run.files("schedule-3")).toBe(true);
    expect(run.line("0.line.10_line_7_times_line_9")).toBe(1000);
    expect(run.line("0.line.12_retirement_savings_credit")).toBeGreaterThan(0);
  });

  it("files when educator expenses (line 11) and early withdrawal penalty (line 18) bring AGI under $39,500", () => {
    const run = singleFiler(40000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("other", EDUCATOR_EXPENSE_KEYS.taxpayer, 300),
        fact("investment_income", makeInterestFactKey("bank"), {
          payerName: "Bank",
          box1: 0,
          box2: 500,
        }),
      ],
    });
    expect(run.value("form-1040", "line.11a")).toBe(39200);
    expect(run.files("form-8880")).toBe(true);
    expect(run.line("0.line.12_retirement_savings_credit")).toBe(200);
  });

  it("still does not file for a high earner with a personal-use rental", () => {
    const rental: RentalFactValue = {
      propertyType: "vacation_short_term",
      address: { street: "9 Shore Rd", city: "Bend", state: "OR", zip: "97701" },
      fairRentalDays: 10,
      personalUseDays: 10,
      rentsReceived: 1000,
      averageCustomerUseDays: 10,
      allInvestmentAtRisk: true,
      activeParticipation: true,
      priorYearUnallowedLoss: 0,
      qualifiedBusiness: false,
    };
    const run = singleFiler(200000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("rental", makeRentalFactKey("cabin"), rental),
        fact("rental", "rental.payments_require_1099", false),
        fact("rental", "rental.real_estate_professional", false),
      ],
    });
    expect(run.files("form-8880")).toBe(false);
  });

  it("honors an explicit must_file_8880 = false even when settled AGI qualifies", () => {
    const run = singleFiler(41000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("education", makeStudentLoanInterestFactKey("acme-loans"), {
          lenderName: "Acme Loans",
          box1: 2500,
        }),
        fact("education", STUDENT_LOAN_KEYS.claimedAsDependent, false),
      ],
      extraDecisions: [decision("decisions.scope.must_file_8880", false)],
    });
    expect(run.files("form-8880")).toBe(false);
  });
});

describe("8880-F3: line 8 adds back section 933 Puerto Rico excluded income", () => {
  it("adds $25,000 excluded Puerto Rico income to $20,000 wages → line 8 = $45,000, line 9 = 0, no credit", () => {
    const run = singleFiler(20000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("foreign", PUERTO_RICO_RESIDENCE_KEY, {
          excludedIncome: 25000,
          excludedGrossIncome: 25000,
          socialSecurityTaxWithheld: 0,
          medicareTaxWithheld: 0,
        }),
      ],
    });
    expect(run.line("0.line.8_adjusted_gross_income")).toBe(45000);
    expect(run.line("0.line.9_applicable_decimal_amount")).toBe("0");
    expect(run.line("0.line.10_line_7_times_line_9")).toBeUndefined();
    expect(run.line("0.line.12_retirement_savings_credit")).toBeUndefined();
    expect(run.value("schedule-3", "0.line.4")).toBeUndefined();
  });

  it("adds $10,000 excluded Puerto Rico income to $20,000 wages → line 8 = $30,000 (10% rate, $200)", () => {
    const run = singleFiler(20000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("foreign", PUERTO_RICO_RESIDENCE_KEY, {
          excludedIncome: 10000,
          excludedGrossIncome: 10000,
          socialSecurityTaxWithheld: 0,
          medicareTaxWithheld: 0,
        }),
      ],
    });
    expect(run.line("0.line.8_adjusted_gross_income")).toBe(30000);
    expect(run.line("0.line.9_applicable_decimal_amount")).toBe("1");
    expect(run.line("0.line.10_line_7_times_line_9")).toBe(200);
  });

  it("waits and asks for puerto_rico.residence when excludedIncome is missing", () => {
    const run = singleFiler(20000, [{ code: "D", amount: 2000 }], {
      extraFacts: [fact("foreign", PUERTO_RICO_RESIDENCE_KEY, {})],
    });
    expect(run.missing).toContain(PUERTO_RICO_RESIDENCE_KEY);
    expect(run.line("0.line.8_adjusted_gross_income")).toBeUndefined();
    expect(run.line("0.line.12_retirement_savings_credit")).toBeUndefined();
  });
});

describe("8880-F4: Credit Limit Worksheet line 2 handles upstream credit gaps and waits", () => {
  const providerFact = fact("dependents", makeDependentCareProviderFactKey("sunny-day"), {
    name: "Sunny Day Care",
    address: { line1: "5 Park Ave", city: "Austin", state: "TX", zip: "78701" },
    tin: "99-1234567",
    householdEmployee: false,
    amountPaid: 3000,
  });
  const childFact = fact("dependents", makeDependentCareQualifyingPersonFactKey("kid"), {
    firstName: "Kid",
    lastName: "Rivera",
    ssn: "400-00-1235",
    dob: "04/01/2020",
    expensesPaid: 3000,
  });

  it("Form 2441 gap (2024 prior-year expenses Worksheet A) makes worksheet line 2 and Schedule 3 line 4 unsupported", () => {
    const run = singleFiler(30000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        providerFact,
        childFact,
        fact("dependents", DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 1500),
      ],
    });
    expect(
      isGap(run.field("form-8880", "1.credit_limit_worksheet.2_schedule_3_credits_total")),
    ).toBe(true);
    expect(isGap(run.field("form-8880", "0.line.12_retirement_savings_credit"))).toBe(true);
    expect(isGap(run.field("schedule-3", "0.line.4"))).toBe(true);
  });

  it("Form 2441 gap (no care provider recorded) makes worksheet line 2 and Schedule 3 line 4 unsupported", () => {
    const run = singleFiler(30000, [{ code: "D", amount: 2000 }], {
      extraFacts: [childFact, fact("dependents", DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 0)],
    });
    expect(
      isGap(run.field("form-8880", "1.credit_limit_worksheet.2_schedule_3_credits_total")),
    ).toBe(true);
    expect(isGap(run.field("schedule-3", "0.line.4"))).toBe(true);
  });

  it("Form 2441 waiting on missing prior_year_expenses_paid makes worksheet line 2 wait (not 0 or unsupported)", () => {
    const run = singleFiler(30000, [{ code: "D", amount: 2000 }], {
      extraFacts: [providerFact, childFact],
    });
    expect(run.line("1.credit_limit_worksheet.2_schedule_3_credits_total")).toBeUndefined();
    expect(
      isGap(run.field("form-8880", "1.credit_limit_worksheet.2_schedule_3_credits_total")),
    ).toBe(false);
    expect(run.line("0.line.12_retirement_savings_credit")).toBeUndefined();
    expect(run.value("schedule-3", "0.line.4")).toBeUndefined();
  });

  it("Form 8863 gap (AOTC ban) makes worksheet line 2 and Schedule 3 line 4 unsupported", () => {
    const perrinStudent = perrinScenario.facts.find(
      (row) => row.key === makeEducationCreditStudentFactKey("perrin"),
    )!;
    const perrinUni = perrinScenario.facts.find((row) => row.key === UNIVERSITY_1098T_KEY)!;
    const perrinCollege = perrinScenario.facts.find((row) => row.key === COLLEGE_1098T_KEY)!;
    const run = singleFiler(30000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        { ...perrinUni, userId: USER_ID },
        { ...perrinCollege, userId: USER_ID },
        {
          ...perrinStudent,
          userId: USER_ID,
          value: { ...(perrinStudent.value as object), studentSsn: FILER_SSN },
        },
        fact("education", STUDENT_LOAN_KEYS.claimedAsDependent, false),
        fact("education", FORM_8862_KEYS.aotcBarredByIrs, true),
      ],
    });
    expect(
      isGap(run.field("form-8880", "1.credit_limit_worksheet.2_schedule_3_credits_total")),
    ).toBe(true);
    expect(isGap(run.field("form-8880", "0.line.12_retirement_savings_credit"))).toBe(true);
    expect(isGap(run.field("schedule-3", "0.line.4"))).toBe(true);
  });

  it("Form 8863 waiting on missing student fact makes worksheet line 2 wait (not 0)", () => {
    const run = singleFiler(30000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("education", makeForm1098TFactKey("state-u", "sam"), {
          institutionName: "State U",
          institutionEin: "12-3456789",
          box1: 4000,
        }),
      ],
    });
    expect(run.files("form-8863")).toBe(true);
    expect(run.line("1.credit_limit_worksheet.2_schedule_3_credits_total")).toBeUndefined();
    expect(
      isGap(run.field("form-8880", "1.credit_limit_worksheet.2_schedule_3_credits_total")),
    ).toBe(false);
    expect(run.line("0.line.12_retirement_savings_credit")).toBeUndefined();
  });

  it("Schedule R waiting on missing nontaxable_pensions makes worksheet line 2 wait (not 0)", () => {
    // Born before Jan 2, 1961 (65+) and AGI $16,500 (< $17,500 Table 1 limit): Schedule R files and waits.
    const run = singleFiler(16500, [{ code: "D", amount: 2000 }], {
      dob: "05/10/1955",
      extraDecisions: [decision("decisions.itemize_vs_standard", "itemized")],
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.line("1.credit_limit_worksheet.2_schedule_3_credits_total")).toBeUndefined();
    expect(
      isGap(run.field("form-8880", "1.credit_limit_worksheet.2_schedule_3_credits_total")),
    ).toBe(false);
    expect(run.line("0.line.12_retirement_savings_credit")).toBeUndefined();
  });

  it("Schedule R stopped at line 19 <= 0 does not block Form 8880", () => {
    const run = singleFiler(16500, [{ code: "D", amount: 2000 }], {
      dob: "05/10/1955",
      extraFacts: [
        fact("other", EIC_KEYS.nonresidentAlien, false),
        fact("retirement", ELDERLY_OR_DISABLED_KEYS.nontaxablePensions, 10000),
      ],
      extraDecisions: [decision("decisions.itemize_vs_standard", "itemized")],
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.value("schedule-r", "1.line.22_credit")).toBeUndefined();
    expect(run.line("1.credit_limit_worksheet.2_schedule_3_credits_total")).toBe(0);
    expect(run.line("0.line.12_retirement_savings_credit")).toBeGreaterThan(0);
  });

  it("Schedule 3 line 1 waiting on foreign_tax_credit.some_tax_not_creditable makes worksheet line 2 wait (not 0)", () => {
    const run = singleFiler(30000, [{ code: "D", amount: 2000 }], {
      extraFacts: [
        fact("investment_income", makeDividendFactKey("acme-brokerage"), {
          payerName: "Acme Brokerage",
          box1a: 100,
          box7: 15,
        }),
      ],
    });
    expect(run.line("1.credit_limit_worksheet.2_schedule_3_credits_total")).toBeUndefined();
    expect(
      isGap(run.field("form-8880", "1.credit_limit_worksheet.2_schedule_3_credits_total")),
    ).toBe(false);
    expect(run.line("0.line.12_retirement_savings_credit")).toBeUndefined();
  });

  it("Form 8978 waiting on missing partner adjustment year makes worksheet line 2 wait (not 0)", () => {
    const form8986 = harineScenario.facts.find(
      (row) => row.key === makeForm8986FactKey("fernhollow-orchards-2022"),
    )!;
    const run = singleFiler(30000, [{ code: "D", amount: 2000 }], {
      extraFacts: [{ ...form8986, userId: USER_ID }],
    });
    expect(run.files("form-8978")).toBe(true);
    expect(run.line("1.credit_limit_worksheet.2_schedule_3_credits_total")).toBeUndefined();
    expect(
      isGap(run.field("form-8880", "1.credit_limit_worksheet.2_schedule_3_credits_total")),
    ).toBe(false);
    expect(run.line("0.line.12_retirement_savings_credit")).toBeUndefined();
  });
});
