/*
 * Law audit fixes for Schedule R (schedule-r-F1 through schedule-r-F6):
 * - schedule-r-F1: filesWhenItsLines tests settled Form 1040 line 11a < agiLimit(...)
 *                  when Schedule 1 deductions/losses or Form 4972/8915-F bring AGI under the limit.
 * - schedule-r-F2: age-65 test applies reached65ByDeath with identity[.spouse].date_of_death.
 * - schedule-r-F3: IRC § 22(f) disqualifies nonresident/dual-status aliens on non-joint returns,
 *                  asks eic.nonresident_alien while eligible, and surfaces Form 4563 nonresidentAlienGap.
 * - schedule-r-F4: disability income includes code 3 pensions between minimum and mandatory
 *                  retirement age (leaving 1040 line 1h unchanged) and W-2/§ 105(a) disability pay.
 * - schedule-r-F5: lines 13a and 13c wait when Form 1040 line 6b is waiting while line 6a is present,
 *                  and stay behind gap when line 6b is unsupported.
 * - schedule-r-F6: line 21 surfaces gaps and waits on Schedule 3 lines 1, 2, and 6l.
 */

import { describe, expect, it } from "vitest";
import {
  DATE_OF_DEATH_KEYS,
  DEPENDENT_CARE_KEYS,
  EIC_KEYS,
  ELDERLY_OR_DISABLED_KEYS,
  FEDERAL_RETURN_KEYS,
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  SPOUSE_KEYS,
  STUDENT_LOAN_KEYS,
  makeAmericanSamoaExclusionFactKey,
  makeDependentCareProviderFactKey,
  makeDependentCareQualifyingPersonFactKey,
  makeDisabilityBeforeMandatoryRetirementAgeKey,
  makeDisabilityBeforeMinimumRetirementAgeKey,
  makeDividendFactKey,
  makeForm8986FactKey,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeSocialSecurityFactKey,
  makeStudentLoanInterestFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type RetirementDistributionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { harineScenario } from "../../../scenarios/synthetic/harine/index.js";

const USER_ID = "schedule-r-law-fixes";
const TAX_YEAR = 2025;
const CREATED_AT = "2026-12-06T00:00:00Z";

const MANDATORY_KEY = makeDisabilityBeforeMandatoryRetirementAgeKey;
const TAXPAYER_W2_DISABILITY_KEY = ELDERLY_OR_DISABLED_KEYS.taxpayerW2DisabilityIncome;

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

const behindGap = (result: unknown) =>
  (result as { behindGap?: { fieldId: string } } | undefined)?.behindGap?.fieldId;

function makeW2(wages: number, overrides: Partial<W2FactValue> = {}): W2FactValue {
  return {
    owner: "taxpayer",
    employerName: "Acme Corp",
    employerEin: "00-0001234",
    employerAddress: { line1: "1 Main St", city: "Austin", state: "TX", zip: "78701" },
    employee: {
      firstName: "Pat",
      lastName: "Rivera",
      ssn: "400-00-1234",
      address: { line1: "2 Oak St", city: "Austin", state: "TX", zip: "78701" },
    },
    box1: wages,
    box2: 1000,
    box3: wages,
    box4: wages * 0.062,
    box5: wages,
    box6: wages * 0.0145,
    ...overrides,
  };
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-r-law-fixes", taxYear: TAX_YEAR },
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
  const line = (id: string) => value("schedule-r", id);
  const missing = result.forms.get("schedule-r")?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

/*
 * Baseline MFS filer who lived apart all year, spouse itemizes (standard
 * deduction $0 so tax > 0 at $10k-$11k AGI), age 66, U.S. resident, $0
 * nontaxable pensions.
 */
function mfsApartFiler(opts: {
  wages?: number;
  w2Overrides?: Partial<W2FactValue>;
  dob?: string;
  includeW2?: boolean;
  includeNonresidentFalse?: boolean;
  includeNontaxableZero?: boolean;
  extraFacts?: TaxFactRow[];
  extraDecisions?: AIDecisionRow[];
}) {
  const wages = opts.wages ?? 10000;
  const facts: TaxFactRow[] = [
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.first", value: "Pat" }),
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.last", value: "Rivera" }),
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "ssn", value: "400-00-1234" }),
    identityFact({
      userId: USER_ID,
      taxYear: TAX_YEAR,
      suffix: "dob",
      value: opts.dob ?? "05/10/1959",
    }),
    fact("filing_status", SPOUSE_KEYS.livedApartAllYear, true),
    fact("filing_status", SPOUSE_KEYS.itemizesSeparately, true),
    ...(opts.includeW2 !== false
      ? [fact("wages", makeW2FactKey("acme"), makeW2(wages, opts.w2Overrides))]
      : []),
    ...(opts.includeNonresidentFalse !== false
      ? [fact("other", EIC_KEYS.nonresidentAlien, false)]
      : []),
    ...(opts.includeNontaxableZero !== false
      ? [fact("other", ELDERLY_OR_DISABLED_KEYS.nontaxablePensions, 0)]
      : []),
    ...(opts.extraFacts ?? []),
  ];
  const decisionList: AIDecisionRow[] = [
    decision("decisions.scope.must_file_federal", true),
    decision("decisions.scope.filing_status", "married_filing_separately"),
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

describe("schedule-r-F1: filesWhenItsLines tests settled Form 1040 line 11a", () => {
  it("files when early withdrawal penalty (Schedule 1 line 18) brings MFS AGI from $13,000 to $11,000 (< $12,500)", () => {
    const run = mfsApartFiler({
      wages: 13000,
      extraFacts: [
        fact("investment_income", makeInterestFactKey("bank"), {
          payerName: "Bank",
          box1: 0,
          box2: 2000,
        }),
      ],
    });
    expect(run.value("form-1040", "line.11a")).toBe(11000);
    expect(run.files("schedule-r")).toBe(true);
    expect(run.files("schedule-3")).toBe(true);
    expect(run.line("1.line.12_smaller_line_10_or_11")).toBe(3750);
    expect(run.line("1.line.17_half_excess_agi")).toBe(3000);
    expect(run.line("1.line.19_amount_after_reductions")).toBe(750);
    expect(run.line("1.line.20_tentative_credit")).toBe(113);
    expect(run.line("1.line.22_credit")).toBe(113);
    expect(run.value("schedule-3", "0.line.6d")).toBe(113);
  });

  it("files when student loan interest (Schedule 1 line 21) brings Single AGI from $18,000 to $16,500 (< $17,500)", () => {
    const run = mfsApartFiler({
      wages: 18000,
      extraFacts: [
        fact("education", makeStudentLoanInterestFactKey("loans"), {
          lenderName: "Acme Loans",
          box1: 1500,
        }),
        fact("education", STUDENT_LOAN_KEYS.claimedAsDependent, false),
      ],
      extraDecisions: [
        decision("decisions.scope.filing_status", "single"),
        decision("decisions.itemize_vs_standard", "itemized"),
      ],
    });
    expect(run.value("form-1040", "line.11a")).toBe(16500);
    expect(run.files("schedule-r")).toBe(true);
    expect(run.line("1.line.14_agi")).toBe(16500);
    expect(run.line("1.line.20_tentative_credit")).toBe(75);
  });

  it("does not file when settled AGI is still at or above Table 1 limit", () => {
    const run = mfsApartFiler({ wages: 200000 });
    expect(run.files("schedule-r")).toBe(false);
  });

  it("honors explicit must_file_schedule_r = false even when settled AGI qualifies", () => {
    const run = mfsApartFiler({
      wages: 13000,
      extraFacts: [
        fact("investment_income", makeInterestFactKey("bank"), {
          payerName: "Bank",
          box1: 0,
          box2: 2000,
        }),
      ],
      extraDecisions: [decision("decisions.scope.must_file_schedule_r", false)],
    });
    expect(run.files("schedule-r")).toBe(false);
  });
});

describe("schedule-r-F2: age-65 test respects date of death", () => {
  it("disqualifies MFS taxpayer born Oct 1, 1960 who died June 1, 2025 (age 64 at death)", () => {
    const run = mfsApartFiler({
      dob: "10/01/1960",
      extraFacts: [fact("identity", DATE_OF_DEATH_KEYS.taxpayer, "06/01/2025")],
    });
    expect(run.files("schedule-r")).toBe(false);
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("qualifies taxpayer born Feb 14, 1960 who died Feb 13, 2025 (26 CFR § 1.151-1(c)(2) boundary)", () => {
    const run = mfsApartFiler({
      dob: "02/14/1960",
      extraFacts: [fact("identity", DATE_OF_DEATH_KEYS.taxpayer, "02/13/2025")],
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.line("0.part1.box_8_mfs_65_or_older_lived_apart")).toBe(true);
    expect(run.line("1.line.22_credit")).toBe(188);
  });

  it("disqualifies taxpayer born Feb 14, 1960 who died Feb 12, 2025 (one day before turning 65)", () => {
    const run = mfsApartFiler({
      dob: "02/14/1960",
      extraFacts: [fact("identity", DATE_OF_DEATH_KEYS.taxpayer, "02/12/2025")],
    });
    expect(run.files("schedule-r")).toBe(false);
  });

  it("on MFJ, spouse born Oct 1, 1960 who died June 1, 2025 triggers Box 7 ($5,000), not Box 3 ($7,500)", () => {
    const run = mfsApartFiler({
      wages: 10000,
      dob: "05/10/1959",
      extraFacts: [
        fact("identity", SPOUSE_KEYS.firstName, "Alex"),
        fact("identity", SPOUSE_KEYS.lastName, "Rivera"),
        fact("identity", SPOUSE_KEYS.ssn, "400-00-5678"),
        fact("identity", SPOUSE_KEYS.dob, "10/01/1960"),
        fact("identity", DATE_OF_DEATH_KEYS.spouse, "06/01/2025"),
      ],
      extraDecisions: [
        decision("decisions.scope.filing_status", "married_filing_jointly"),
        decision("decisions.itemize_vs_standard", "itemized"),
      ],
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.line("0.part1.box_7_mfj_one_65_other_not_disabled")).toBe(true);
    expect(run.line("0.part1.box_3_mfj_both_65_or_older")).toBeUndefined();
    expect(run.line("1.line.10_initial_amount")).toBe(5000);
  });
});

describe("schedule-r-F3: IRC § 22(f) U.S. citizen or resident alien requirement", () => {
  it("disqualifies non-joint return when eic.nonresident_alien is true", () => {
    const run = mfsApartFiler({
      includeNonresidentFalse: false,
      extraFacts: [fact("other", EIC_KEYS.nonresidentAlien, true)],
    });
    expect(run.files("schedule-r")).toBe(false);
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("disqualifies non-joint return when federal_return.dual_status_alien is true", () => {
    const run = mfsApartFiler({
      includeNonresidentFalse: false,
      extraFacts: [fact("other", FEDERAL_RETURN_KEYS.dualStatusAlien, true)],
    });
    expect(run.files("schedule-r")).toBe(false);
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("disqualifies non-joint return when Form 4563 has usCitizenOrResident: false", () => {
    const run = mfsApartFiler({
      includeNonresidentFalse: false,
      extraFacts: [
        fact("foreign", makeAmericanSamoaExclusionFactKey("taxpayer"), {
          bonaFideResidentAllYear: true,
          usCitizenOrResident: false,
          residenceBegan: "01/01/2020",
          livingQuarters: ["rented_house"],
          employer: "Samoa Co",
          interest: 500,
        }),
      ],
    });
    expect(run.files("schedule-r")).toBe(false);
  });

  it("asks eic.nonresident_alien and waits on Part I/III while residency is unanswered on non-joint return", () => {
    const run = mfsApartFiler({ includeNonresidentFalse: false });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.missing).toContain(EIC_KEYS.nonresidentAlien);
    expect(run.line("0.part1.box_8_mfs_65_or_older_lived_apart")).toBeUndefined();
    expect(run.line("1.line.10_initial_amount")).toBeUndefined();
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("surfaces nonresidentAlienGap on line 22 when Form 4563 has usCitizenOrResident: false and Schedule R files", () => {
    const run = mfsApartFiler({
      includeNonresidentFalse: false,
      extraFacts: [
        fact("foreign", makeAmericanSamoaExclusionFactKey("taxpayer"), {
          bonaFideResidentAllYear: true,
          usCitizenOrResident: false,
          residenceBegan: "01/01/2020",
          livingQuarters: ["rented_house"],
          employer: "Samoa Co",
          interest: 500,
        }),
      ],
      extraDecisions: [decision("decisions.scope.must_file_schedule_r", true)],
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.line("0.part1.box_8_mfs_65_or_older_lived_apart")).toBeUndefined();
    expect(run.line("1.line.10_initial_amount")).toBeUndefined();
    expect(isGap(run.field("schedule-r", "1.line.22_credit"))).toBe(true);
  });

  it("does not ask eic.nonresident_alien on a joint return (§ 6013(g)/(h))", () => {
    const run = mfsApartFiler({
      includeNonresidentFalse: false,
      extraFacts: [
        fact("identity", SPOUSE_KEYS.firstName, "Alex"),
        fact("identity", SPOUSE_KEYS.lastName, "Rivera"),
        fact("identity", SPOUSE_KEYS.ssn, "400-00-5678"),
        fact("identity", SPOUSE_KEYS.dob, "05/10/1959"),
      ],
      extraDecisions: [
        decision("decisions.scope.filing_status", "married_filing_jointly"),
        decision("decisions.itemize_vs_standard", "itemized"),
      ],
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.missing).not.toContain(EIC_KEYS.nonresidentAlien);
    expect(run.line("0.part1.box_3_mfj_both_65_or_older")).toBe(true);
  });
});

describe("schedule-r-F4: disability income between minimum and mandatory retirement age, and W-2/§ 105(a)", () => {
  const code3Pension: RetirementDistributionFactValue = {
    payerName: "State Pension",
    owner: "taxpayer",
    box1: 10000,
    box2a: 10000,
    box7: "3",
    box7IraSepSimple: false,
  };

  it("asks before_mandatory_retirement_age and waits when under-65 code 3 pension has beforeMinimumRetirementAge: false", () => {
    const run = mfsApartFiler({
      dob: "05/10/1965",
      includeW2: false,
      extraFacts: [
        fact(
          "retirement",
          makeRetirementDistributionFactKey("state-pension", "code-3"),
          code3Pension,
        ),
        fact(
          "retirement",
          makeDisabilityBeforeMinimumRetirementAgeKey("state-pension", "code-3"),
          false,
        ),
      ],
    });
    expect(run.value("form-1040", "line.1h")).toBeUndefined();
    expect(run.value("form-1040", "line.5b")).toBe(10000);
    expect(run.files("schedule-r")).toBe(true);
    expect(run.missing).toContain(MANDATORY_KEY("state-pension", "code-3"));
    expect(run.line("1.line.11_taxable_disability_income")).toBeUndefined();
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("includes code 3 pension on Schedule R line 11 (not 1040 line 1h) when before_mandatory_retirement_age is true", () => {
    const run = mfsApartFiler({
      dob: "05/10/1965",
      includeW2: false,
      extraFacts: [
        fact(
          "retirement",
          makeRetirementDistributionFactKey("state-pension", "code-3"),
          code3Pension,
        ),
        fact(
          "retirement",
          makeDisabilityBeforeMinimumRetirementAgeKey("state-pension", "code-3"),
          false,
        ),
        fact("retirement", MANDATORY_KEY("state-pension", "code-3"), true),
        fact("other", ELDERLY_OR_DISABLED_KEYS.taxpayerRetiredOnDisability, true),
        fact("other", ELDERLY_OR_DISABLED_KEYS.physicianStatementOnFile, false),
      ],
    });
    expect(run.value("form-1040", "line.1h")).toBeUndefined();
    expect(run.value("form-1040", "line.5b")).toBe(10000);
    expect(run.files("schedule-r")).toBe(true);
    expect(run.line("0.part1.box_9_mfs_under_65_disabled_lived_apart")).toBe(true);
    expect(run.line("1.line.11_taxable_disability_income")).toBe(10000);
    expect(run.line("1.line.22_credit")).toBe(188);
  });

  it("excludes code 3 pension when before_mandatory_retirement_age is false", () => {
    const run = mfsApartFiler({
      dob: "05/10/1965",
      includeW2: false,
      extraFacts: [
        fact(
          "retirement",
          makeRetirementDistributionFactKey("state-pension", "code-3"),
          code3Pension,
        ),
        fact(
          "retirement",
          makeDisabilityBeforeMinimumRetirementAgeKey("state-pension", "code-3"),
          false,
        ),
        fact("retirement", MANDATORY_KEY("state-pension", "code-3"), false),
      ],
    });
    expect(run.files("schedule-r")).toBe(false);
  });

  it("asks taxpayer_w2_disability_income and waits when under-65 filer has W-2 box13.thirdPartySickPay: true", () => {
    const run = mfsApartFiler({
      dob: "05/10/1965",
      wages: 10000,
      w2Overrides: { box13: { thirdPartySickPay: true } },
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.missing).toContain(TAXPAYER_W2_DISABILITY_KEY);
    expect(run.line("1.line.11_taxable_disability_income")).toBeUndefined();
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("counts W-2/§ 105(a) disability income when stated for an under-65 filer", () => {
    const run = mfsApartFiler({
      dob: "05/10/1965",
      wages: 10000,
      w2Overrides: { box13: { thirdPartySickPay: true } },
      extraFacts: [
        fact("other", TAXPAYER_W2_DISABILITY_KEY, 10000),
        fact("other", ELDERLY_OR_DISABLED_KEYS.taxpayerRetiredOnDisability, true),
        fact("other", ELDERLY_OR_DISABLED_KEYS.physicianStatementOnFile, false),
      ],
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.line("0.part1.box_9_mfs_under_65_disabled_lived_apart")).toBe(true);
    expect(run.line("1.line.11_taxable_disability_income")).toBe(10000);
    expect(run.line("1.line.22_credit")).toBe(188);
  });

  it("does not qualify when W-2 thirdPartySickPay is answered as $0 disability income", () => {
    const run = mfsApartFiler({
      dob: "05/10/1965",
      wages: 10000,
      w2Overrides: { box13: { thirdPartySickPay: true } },
      extraFacts: [fact("other", TAXPAYER_W2_DISABILITY_KEY, 0)],
    });
    expect(run.files("schedule-r")).toBe(false);
  });

  it("counts optional W-2/§ 105(a) disability income even without box13.thirdPartySickPay", () => {
    const run = mfsApartFiler({
      dob: "05/10/1965",
      wages: 10000,
      extraFacts: [
        fact("other", TAXPAYER_W2_DISABILITY_KEY, 10000),
        fact("other", ELDERLY_OR_DISABLED_KEYS.taxpayerRetiredOnDisability, true),
        fact("other", ELDERLY_OR_DISABLED_KEYS.physicianStatementOnFile, false),
      ],
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.line("1.line.11_taxable_disability_income")).toBe(10000);
    expect(run.line("1.line.22_credit")).toBe(188);
  });

  it("does not ask W-2 disability income or mandatory retirement age for a filer age 65+", () => {
    const run = mfsApartFiler({
      dob: "05/10/1959",
      wages: 10000,
      w2Overrides: { box13: { thirdPartySickPay: true } },
    });
    expect(run.files("schedule-r")).toBe(true);
    expect(run.missing).not.toContain(TAXPAYER_W2_DISABILITY_KEY);
    expect(run.line("1.line.22_credit")).toBe(188);
  });
});

describe("schedule-r-F5: lines 13a and 13c handle unsupported or waiting Form 1040 line 6b", () => {
  it("keeps lines 13a, 13c, and 22 behind Form 1040 line 6b gap (Pub. 590-A IRA contribution)", () => {
    const run = mfsApartFiler({
      wages: 5000,
      w2Overrides: { box13: { retirementPlan: true } },
      extraFacts: [
        fact("retirement", makeSocialSecurityFactKey("ssa"), {
          payerName: "SSA",
          box3: 6000,
          box5: 6000,
        }),
        fact("investment_income", makeInterestFactKey("muni"), {
          payerName: "Muni Bank",
          box1: 0,
          box8: 35000,
        }),
        fact("retirement", makeTraditionalIraFactKey("taxpayer"), {
          contributions: 2000,
        }),
      ],
    });
    expect(isGap(run.field("form-1040", "line.6b"))).toBe(true);
    expect(run.line("1.line.13a_nontaxable_social_security")).toBeUndefined();
    expect(behindGap(run.field("schedule-r", "1.line.13a_nontaxable_social_security"))).toBe(
      "form-1040.line.6b",
    );
    expect(run.line("1.line.13c_total_nontaxable_income")).toBeUndefined();
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("waits on lines 13a and 13c when Form 1040 line 6b waits (incomplete Form 4563)", () => {
    const run = mfsApartFiler({
      wages: 5000,
      extraFacts: [
        fact("retirement", makeSocialSecurityFactKey("ssa"), {
          payerName: "SSA",
          box3: 6000,
          box5: 6000,
        }),
        // Incomplete Form 4563 fact: form-4563 files and waits, making form-1040.line.6b wait.
        fact("foreign", makeAmericanSamoaExclusionFactKey("taxpayer"), {
          bonaFideResidentAllYear: true,
        }),
      ],
    });
    expect(run.value("form-1040", "line.6a")).toBe(6000);
    expect(run.value("form-1040", "line.6b")).toBeUndefined();
    expect(isGap(run.field("form-1040", "line.6b"))).toBe(false);
    expect(run.line("1.line.13a_nontaxable_social_security")).toBeUndefined();
    expect(run.line("1.line.13c_total_nontaxable_income")).toBeUndefined();
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });
});

describe("schedule-r-F6: line 21 handles gaps and waits on Schedule 3 lines 1, 2, and 6l", () => {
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

  it("surfaces foreignTaxCreditGap on line 21 and line 22 (Form 1116 loss-account gap)", () => {
    const run = mfsApartFiler({
      wages: 9900,
      extraFacts: [
        fact("investment_income", makeDividendFactKey("foreign-fund"), {
          payerName: "Foreign Fund",
          box1a: 100,
          box7: 900,
        }),
        fact("other", FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable, false),
        fact("other", PRIOR_YEAR_KEYS.foreignLossAccounts, true),
      ],
    });
    expect(run.files("form-1116")).toBe(true);
    expect(run.line("1.line.20_tentative_credit")).toBe(188);
    expect(isGap(run.field("schedule-r", "1.line.21_tax_liability_limit"))).toBe(true);
    expect(isGap(run.field("schedule-r", "1.line.22_credit"))).toBe(true);
  });

  it("waits on line 21 and line 22 while Schedule 3 line 1 waits on foreign tax creditability", () => {
    const run = mfsApartFiler({
      wages: 10000,
      extraFacts: [
        fact("investment_income", makeDividendFactKey("acme-brokerage"), {
          payerName: "Acme Brokerage",
          box1a: 100,
          box7: 15,
        }),
      ],
    });
    expect(run.line("1.line.20_tentative_credit")).toBeGreaterThan(0);
    expect(run.line("1.line.21_tax_liability_limit")).toBeUndefined();
    expect(isGap(run.field("schedule-r", "1.line.21_tax_liability_limit"))).toBe(false);
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("surfaces Form 2441 gap (NO_PROVIDER) on line 21 and line 22", () => {
    const run = mfsApartFiler({
      wages: 10000,
      extraFacts: [childFact, fact("dependents", DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 0)],
      extraDecisions: [
        decision("decisions.scope.filing_status", "single"),
        decision("decisions.itemize_vs_standard", "itemized"),
      ],
    });
    expect(run.line("1.line.20_tentative_credit")).toBe(563);
    expect(isGap(run.field("schedule-r", "1.line.21_tax_liability_limit"))).toBe(true);
    expect(isGap(run.field("schedule-r", "1.line.22_credit"))).toBe(true);
  });

  it("surfaces Form 2441 gap (Worksheet A prior-year expenses) on line 21 and line 22", () => {
    const run = mfsApartFiler({
      wages: 10000,
      extraFacts: [
        providerFact,
        childFact,
        fact("dependents", DEPENDENT_CARE_KEYS.priorYearExpensesPaid, 1500),
      ],
      extraDecisions: [
        decision("decisions.scope.filing_status", "single"),
        decision("decisions.itemize_vs_standard", "itemized"),
      ],
    });
    expect(run.line("1.line.20_tentative_credit")).toBe(563);
    expect(isGap(run.field("schedule-r", "1.line.21_tax_liability_limit"))).toBe(true);
    expect(isGap(run.field("schedule-r", "1.line.22_credit"))).toBe(true);
  });

  it("waits on line 21 and line 22 while Form 2441 waits on missing prior_year_expenses_paid", () => {
    const run = mfsApartFiler({
      wages: 10000,
      extraFacts: [providerFact, childFact],
      extraDecisions: [
        decision("decisions.scope.filing_status", "single"),
        decision("decisions.itemize_vs_standard", "itemized"),
      ],
    });
    expect(run.line("1.line.20_tentative_credit")).toBe(563);
    expect(run.line("1.line.21_tax_liability_limit")).toBeUndefined();
    expect(isGap(run.field("schedule-r", "1.line.21_tax_liability_limit"))).toBe(false);
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });

  it("surfaces line6lGap (Form 8978 gap) on line 21 and line 22", () => {
    const run = mfsApartFiler({
      wages: 10000,
      extraDecisions: [decision("decisions.scope.must_file_8978", true)],
    });
    expect(run.line("1.line.20_tentative_credit")).toBe(188);
    expect(isGap(run.field("schedule-r", "1.line.21_tax_liability_limit"))).toBe(true);
    expect(isGap(run.field("schedule-r", "1.line.22_credit"))).toBe(true);
  });

  it("waits on line 21 and line 22 while Form 8978 waits on missing partner adjustment year", () => {
    const form8986 = harineScenario.facts.find(
      (row) => row.key === makeForm8986FactKey("fernhollow-orchards-2022"),
    )!;
    const run = mfsApartFiler({
      wages: 10000,
      extraFacts: [{ ...form8986, userId: USER_ID }],
    });
    expect(run.files("form-8978")).toBe(true);
    expect(run.line("1.line.20_tentative_credit")).toBe(188);
    expect(run.line("1.line.21_tax_liability_limit")).toBeUndefined();
    expect(isGap(run.field("schedule-r", "1.line.21_tax_liability_limit"))).toBe(false);
    expect(run.line("1.line.22_credit")).toBeUndefined();
  });
});
