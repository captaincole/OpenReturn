/*
 * Law audit of Form 2555 (docs/law-audit/forms/2555.md): one block per Class 1
 * finding, each with its statutory/regulatory example. Fixes are recorded in
 * docs/law-audit/fixes/2555.md.
 */

import { describe, expect, it } from "vitest";
import { dailyRate, yearlyAverageRate } from "../../../../src/currency/rates.js";
import {
  getForeignEarnedIncomeFacts,
  makeForeignEarnedIncomeFactKey,
  makeTaxFavoredAccountsFactKey,
  makeW2FactKey,
  SELF_EMPLOYMENT_TAX_KEYS,
  type ForeignEarnedIncomeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { fullDaysAbroad, qualifyingDays } from "../../../../src/federal/2555/dates.js";
import { form2555Filer } from "../../../../src/federal/2555/person.js";
import { qualification } from "../../../../src/federal/2555/qualifies.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { dollarsFromForeign, roundDollars } from "../../../../src/money.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { bairScenario as bair } from "../../../scenarios/synthetic/bair/index.js";
import { romandaScenario as romanda } from "../../../scenarios/synthetic/romanda/index.js";
import type { Scenario } from "../../../types.js";

const KEY = makeForeignEarnedIncomeFactKey("taxpayer");
const SPOUSE_KEY = makeForeignEarnedIncomeFactKey("spouse");

const without2555 = (scenario: Scenario) => scenario.facts.filter((fact) => fact.key !== KEY);
const answersOf = (scenario: Scenario) =>
  scenario.facts.find((fact) => fact.key === KEY)!.value as ForeignEarnedIncomeFactValue;

function withAnswers(scenario: Scenario, change: Record<string, unknown>): TaxFactRow[] {
  const row = scenario.facts.find((fact) => fact.key === KEY)!;
  return [...without2555(scenario), { ...row, value: { ...answersOf(scenario), ...change } }];
}

function evaluate(
  scenario: Scenario,
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = scenario.decisions,
) {
  const result = evaluateScenario({
    filing: { id: "form-2555-law-audit", taxYear: scenario.taxYear },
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
  const isGap = (formId: string, id: string) =>
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  return { result, files, field, value, isGap, pending: pendingInputs(result) };
}

const basePartI: ForeignEarnedIncomeFactValue = {
  foreignAddress: "10 King St, Toronto, Canada",
  occupation: "Consultant",
  citizenship: "United States",
  taxHomes: [{ location: "Toronto, Canada", established: "01/01/2024" }],
};

const baseResidence = {
  began: "01/01/2024",
  livingQuarters: ["rented_house" as const],
  nonresidentStatement: false,
  foreignIncomeTaxRequired: true,
  contractTerms: "Indefinite",
  visaType: "Work permit",
  visaLimitedStay: false,
};

describe("2555-F1: non-foreign locations excluded from fullDaysAbroad", () => {
  it.each([
    "Puerto Rico",
    "Guam",
    "U.S. Virgin Islands",
    "USVI",
    "American Samoa",
    "Northern Mariana Islands",
    "CNMI",
    "Antarctica",
    "Antarctic region",
    "International waters",
    "High seas",
  ])("does not count stays in %s as foreign days", (place) => {
    const presence = {
      from: "01/01/2025",
      through: "12/31/2025",
      principalCountry: "Canada",
      stays: [
        { country: "Canada", arrived: "01/01/2025", left: "11/12/2025", fullDays: 315 },
        { country: place, arrived: "11/12/2025", left: "12/08/2025", fullDays: 25 },
        { country: "United States", arrived: "12/08/2025", left: "12/31/2025", fullDays: 22 },
      ],
    };
    expect(fullDaysAbroad(presence)).toBe(315);
    expect(qualification({ ...basePartI, physicalPresence: presence })).toMatchObject({
      qualifies: false,
    });
  });

  it("still counts independent sovereign countries (Samoa, British Virgin Islands)", () => {
    const presence = {
      from: "01/01/2025",
      through: "12/31/2025",
      principalCountry: "Samoa",
      stays: [
        { country: "Samoa", arrived: "01/01/2025", left: "07/01/2025", fullDays: 180 },
        {
          country: "British Virgin Islands",
          arrived: "07/01/2025",
          left: "12/31/2025",
          fullDays: 160,
        },
      ],
    };
    expect(fullDaysAbroad(presence)).toBe(340);
    expect(qualification({ ...basePartI, physicalPresence: presence })).toEqual({
      qualifies: true,
      test: "physical_presence",
    });
  });
});

describe("2555-F2: foreign tax home test and non-trimmed physical presence qualifying days", () => {
  it("rejects empty taxHomes in both fact extraction and qualification", () => {
    const empty: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      taxHomes: [],
      bonaFideResidence: baseResidence,
    };
    expect(getForeignEarnedIncomeFacts([{ key: KEY, category: "foreign", value: empty }])).toEqual(
      [],
    );
    expect(qualification(empty)).toMatchObject({ qualifies: false });
  });

  it.each([
    "New York, United States",
    "Tampa, FL, USA",
    "San Juan, Puerto Rico",
    "McMurdo Station, Antarctica",
  ])("disqualifies when only non-foreign tax home is listed (%s)", (location) => {
    const value: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      taxHomes: [{ location, established: "01/01/2024" }],
      bonaFideResidence: baseResidence,
    };
    expect(qualification(value)).toMatchObject({ qualifies: false });
  });

  it("disqualifies bona fide residence when foreign tax home is established late (supersedes A32)", () => {
    const value: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      taxHomes: [{ location: "Toronto, Canada", established: "04/01/2025" }],
      bonaFideResidence: baseResidence,
    };
    expect(qualification(value)).toMatchObject({ qualifies: false });
  });

  it("physical presence with Jan 26 foreign tax home (340 days abroad with foreign tax home) gets full 365 qualifying days", () => {
    const value: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      taxHomes: [
        { location: "New York, United States", established: "01/01/2020" },
        { location: "Toronto, Canada", established: "01/26/2025" },
      ],
      physicalPresence: {
        from: "01/01/2025",
        through: "12/31/2025",
        principalCountry: "Canada",
        stays: [
          { country: "United States", arrived: "01/01/2025", left: "01/25/2025", fullDays: 25 },
          { country: "Canada", arrived: "01/26/2025", left: "12/31/2025", fullDays: 340 },
        ],
      },
    };
    expect(qualification(value)).toEqual({ qualifies: true, test: "physical_presence" });
    expect(qualifyingDays(value)).toBe(365);
  });

  it("physical presence with May 1 foreign tax home (245 days with foreign tax home < 330) disqualifies", () => {
    const value: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      taxHomes: [{ location: "Toronto, Canada", established: "05/01/2025" }],
      physicalPresence: {
        from: "01/01/2025",
        through: "12/31/2025",
        principalCountry: "Canada",
        stays: [{ country: "Canada", arrived: "01/01/2025", left: "12/31/2025", fullDays: 365 }],
      },
    };
    expect(qualification(value)).toMatchObject({ qualifies: false });
  });

  it("enforces tax-home test even when qualifyingPeriod is set", () => {
    const value: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      taxHomes: [{ location: "San Juan, Puerto Rico", established: "01/01/2024" }],
      bonaFideResidence: baseResidence,
      qualifyingPeriod: { from: "01/01/2025", through: "12/31/2025" },
    };
    expect(qualification(value)).toMatchObject({ qualifies: false });
  });
});

describe("2555-F3: self-employed taxpayer declining FEIE still gets Part IX housing deduction", () => {
  it("computes lines 46-50 and Schedule 1 line 24j when line36 is 0 and claimsIncomeExclusion is false", () => {
    const run = evaluate(
      romanda,
      withAnswers(romanda, {
        claimsIncomeExclusion: false,
        allSelfEmploymentOnForm: undefined,
        business: { grossIncome: 100_000, expenses: 0, capitalMaterial: false },
        housing: { expenses: 35_000 },
        priorYearHousing: undefined,
        taxHomes: [{ location: "Faro, Portugal", established: "01/01/2025" }],
        physicalPresence: {
          from: "01/01/2025",
          through: "12/31/2025",
          principalCountry: "Portugal",
        },
      }),
    );
    expect(run.value("form-2555", "2.line.33_housing_amount")).toBe(14_200);
    expect(run.value("form-2555", "2.line.36_housing_exclusion")).toBe(0);
    expect(run.value("form-2555", "2.line.43_total_exclusions")).toBeUndefined();
    expect(run.value("form-2555", "2.line.46_housing_amount_less_exclusion")).toBe(14_200);
    expect(run.value("form-2555", "2.line.47_income_less_total_exclusions")).toBe(100_000);
    expect(run.value("form-2555", "2.line.48_smaller_of_line_46_or_47")).toBe(14_200);
    expect(run.value("form-2555", "2.line.50_housing_deduction")).toBe(14_200);
    expect(run.value("schedule-1", "1.line.24j")).toBe(14_200);
  });
});

describe("2555-F4: prior exclusion revocation 5-year re-election bar (IRC section 911(e)(2))", () => {
  it("disqualifies a 2020-2024 revocation when IRS consent is false", () => {
    const value: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      lastYearFiled: 2021,
      revocation: "FEIE 2022",
      revocationIrsConsent: false,
      bonaFideResidence: baseResidence,
    };
    expect(qualification(value)).toMatchObject({ qualifies: false });
  });

  it("returns a named unsupported gap when revocation is within 2020-2024 and IRS consent is unconfirmed", () => {
    const run = evaluate(bair, withAnswers(bair, { lastYearFiled: 2021, revocation: "FEIE 2022" }));
    expect(run.isGap("form-2555", "1.line.26_foreign_earned_income")).toBe(true);
    expect(run.isGap("schedule-1", "0.line.8d")).toBe(true);
  });

  it("returns a named unsupported gap when revocation year cannot be confirmed", () => {
    const value: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      lastYearFiled: 2021,
      revocation: "FEIE (prior year)",
      bonaFideResidence: baseResidence,
    };
    expect(typeof qualification(value)).toBe("string");
  });

  it("allows re-election when revoked in 2019 or earlier, or with IRS consent", () => {
    const older: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      lastYearFiled: 2018,
      revocation: "FEIE 2019",
      bonaFideResidence: baseResidence,
    };
    expect(qualification(older)).toEqual({ qualifies: true, test: "bona_fide_residence" });

    const consented: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      lastYearFiled: 2021,
      revocation: "FEIE 2022",
      revocationIrsConsent: true,
      bonaFideResidence: baseResidence,
    };
    expect(qualification(consented)).toEqual({ qualifies: true, test: "bona_fide_residence" });
  });
});

describe("2555-F5: Part II bona fide residence citizenship check (line 7)", () => {
  const brazilian = (treatyCountryNational?: boolean): ForeignEarnedIncomeFactValue => ({
    ...basePartI,
    citizenship: "Brazil",
    treatyCountryNational,
    bonaFideResidence: baseResidence,
  });

  it("waits for the treaty answer, and the fact is asked again", () => {
    expect(qualification(brazilian())).toMatchObject({ waiting: expect.any(String) });
    const run = evaluate(bair, withAnswers(bair, { citizenship: "Brazil" }));
    expect(run.pending.pendingFacts).toContain(KEY);
    expect(run.isGap("form-2555", "1.line.26_foreign_earned_income")).toBe(false);
  });

  it("a national of a country with no U.S. income tax treaty does not qualify under Part II", () => {
    expect(qualification(brazilian(false))).toMatchObject({ qualifies: false });
    const run = evaluate(
      bair,
      withAnswers(bair, { citizenship: "Brazil", treatyCountryNational: false }),
    );
    expect(run.files("form-2555")).toBe(false);
  });

  it("a national of a treaty country qualifies, as a U.S. citizen does", () => {
    expect(qualification({ ...brazilian(true), citizenship: "Germany" })).toEqual({
      qualifies: true,
      test: "bona_fide_residence",
    });
    const citizen = evaluate(bair, bair.facts);
    const national = evaluate(
      bair,
      withAnswers(bair, { citizenship: "Germany", treatyCountryNational: true }),
    );
    expect(national.value("form-2555", "1.line.26_foreign_earned_income")).toBe(
      citizen.value("form-2555", "1.line.26_foreign_earned_income"),
    );
  });

  it("still allows non-U.S. citizens under physical presence (Part III)", () => {
    const value: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      citizenship: "Brazil",
      physicalPresence: {
        from: "01/01/2025",
        through: "12/31/2025",
        principalCountry: "Canada",
      },
    };
    expect(qualification(value)).toEqual({ qualifies: true, test: "physical_presence" });
  });
});

describe("2555-F6: unresolved nonresidence statement when lines 13a and 13b are both Yes", () => {
  it("waits when adverseNonresidentDetermination is undefined, disqualifies when false, qualifies when true", () => {
    const base13 = {
      ...baseResidence,
      nonresidentStatement: true,
      foreignIncomeTaxRequired: true,
    };
    expect(qualification({ ...basePartI, bonaFideResidence: base13 })).toHaveProperty("waiting");
    expect(
      qualification({
        ...basePartI,
        bonaFideResidence: {
          ...base13,
          adverseNonresidentDetermination: false,
        },
      }),
    ).toMatchObject({ qualifies: false });
    expect(
      qualification({
        ...basePartI,
        bonaFideResidence: {
          ...base13,
          adverseNonresidentDetermination: true,
        },
      }),
    ).toEqual({ qualifies: true, test: "bona_fide_residence" });
  });
});

describe("2555-F7: dated ForeignAmount converts at H.10 daily rate instead of yearly average", () => {
  it("uses dailyRate for single receipt date and byDate, falling back to yearly average only for undated remainder", () => {
    const janRate = dailyRate("EUR", "2025-01-15");
    const julRate = dailyRate("EUR", "2025-07-15");
    const avgRate = yearlyAverageRate("EUR", 2025);
    expect(janRate.ok && julRate.ok && avgRate.ok).toBe(true);
    if (!janRate.ok || !julRate.ok || !avgRate.ok) return;

    const datedFiler = form2555Filer({
      key: KEY,
      owner: "taxpayer",
      value: {
        ...basePartI,
        bonaFideResidence: baseResidence,
        wages: { amount: 100_000, currency: "EUR", date: "01/15/2025" },
      },
    });
    expect(datedFiler.partIV?.line19).toBe(roundDollars(dollarsFromForeign(100_000, janRate.rate)));

    const splitFiler = form2555Filer({
      key: KEY,
      owner: "taxpayer",
      value: {
        ...basePartI,
        bonaFideResidence: baseResidence,
        wages: {
          amount: 100_000,
          currency: "EUR",
          byDate: [
            { date: "01/15/2025", amount: 60_000 },
            { date: "07/15/2025", amount: 40_000 },
          ],
        },
      },
    });
    expect(splitFiler.partIV?.line19).toBe(
      roundDollars(
        dollarsFromForeign(60_000, janRate.rate) + dollarsFromForeign(40_000, julRate.rate),
      ),
    );

    const partialFiler = form2555Filer({
      key: KEY,
      owner: "taxpayer",
      value: {
        ...basePartI,
        bonaFideResidence: baseResidence,
        wages: {
          amount: 100_000,
          currency: "EUR",
          byDate: [{ date: "01/15/2025", amount: 60_000 }],
        },
      },
    });
    expect(partialFiler.partIV?.line19).toBe(
      roundDollars(
        dollarsFromForeign(60_000, janRate.rate) + dollarsFromForeign(40_000, avgRate.rate),
      ),
    );

    const badDateRun = evaluate(
      bair,
      withAnswers(bair, { wages: { amount: 100_000, currency: "EUR", date: "2025-01-15" } }),
    );
    expect(badDateRun.pending.pendingFacts).toContain(KEY);
    expect(badDateRun.value("form-2555", "1.line.19_total_wages_salaries_bonuses")).toBeUndefined();
  });
});

describe("2555-F8: time in Cuba (IRC section 911(d)(8))", () => {
  const viaStay = (cubaTravelViolation?: boolean, fullDays = 40): ForeignEarnedIncomeFactValue => ({
    ...basePartI,
    cubaTravelViolation,
    physicalPresence: {
      from: "01/01/2025",
      through: "12/31/2025",
      principalCountry: "Canada",
      stays: [
        { country: "Canada", arrived: "01/01/2025", left: "10/31/2025", fullDays: 302 },
        { country: "Cuba", arrived: "11/01/2025", left: "12/31/2025", fullDays },
      ],
    },
  });

  it("waits for whether the time in Cuba broke U.S. travel restrictions", () => {
    expect(qualification(viaStay())).toMatchObject({ waiting: expect.any(String) });
    const run = evaluate(
      bair,
      withAnswers(bair, { foreignAddress: "Calle Obispo 10, Havana, Cuba" }),
    );
    expect(run.pending.pendingFacts).toContain(KEY);
  });

  it("lawful time in Cuba counts like any foreign country: 302 + 40 = 342 days", () => {
    expect(qualification(viaStay(false))).toEqual({ qualifies: true, test: "physical_presence" });
    const run = evaluate(
      bair,
      withAnswers(bair, {
        foreignAddress: "Calle Obispo 10, Havana, Cuba",
        cubaTravelViolation: false,
      }),
    );
    expect(run.isGap("form-2555", "1.line.26_foreign_earned_income")).toBe(false);
  });

  it("in violation, the 40 days in Cuba do not count: 302 days do not qualify", () => {
    expect(qualification(viaStay(true))).toMatchObject({ qualifies: false });
  });

  it("in violation with 330 days left, income earned in Cuba stays a named gap", () => {
    const longer = viaStay(true, 40);
    longer.physicalPresence!.stays![0]!.fullDays = 331;
    expect(typeof qualification(longer)).toBe("string");
    const principal: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      cubaTravelViolation: true,
      physicalPresence: { from: "01/01/2025", through: "12/31/2025", principalCountry: "Cuba" },
    };
    expect(qualification(principal)).toMatchObject({ qualifies: false });
    const residence: ForeignEarnedIncomeFactValue = {
      ...basePartI,
      cubaTravelViolation: true,
      taxHomes: [{ location: "Havana, Cuba", established: "01/01/2024" }],
      bonaFideResidence: baseResidence,
    };
    expect(typeof qualification(residence)).toBe("string");
  });
});

describe("2555-F9: line 44 does not stall when self-employed filer does not file Schedule SE", () => {
  it("treats SE deduction as 0 when exempt under a social security totalization agreement", () => {
    const exemptFact: TaxFactRow = {
      ...romanda.facts[0],
      id: "f-se-exempt",
      category: "self_employment",
      key: SELF_EMPLOYMENT_TAX_KEYS.socialSecurityAgreementExempt,
      value: true,
    };
    const run = evaluate(romanda, [...romanda.facts, exemptFact]);
    expect(run.files("schedule-se")).toBe(false);
    /*
     * Romanda: line 43 = 108,940, line 27 = 150,000, share = 0.7263, expenses = 20,000, SE deduction = 0.
     * Line 44 = round(0.7263 * 20,000) = 14,526; line 45 = 108,940 - 14,526 = 94,414.
     */
    expect(run.value("form-2555", "2.line.44_deductions_allocable_excluded_income")).toBe(14_526);
    expect(run.value("form-2555", "2.line.45_net_exclusion")).toBe(94_414);
    expect(run.value("schedule-1", "0.line.8d")).toBe(94_414);
  });
});

function jointBairWithSpouse(
  spouseChange: Partial<ForeignEarnedIncomeFactValue>,
  taxpayerChange: Partial<ForeignEarnedIncomeFactValue> = {},
  extraFacts: TaxFactRow[] = [],
) {
  const row = bair.facts.find((fact) => fact.key === KEY)!;
  const taxpayer2555: ForeignEarnedIncomeFactValue = {
    ...answersOf(bair),
    housing: undefined,
    wages: 120_000,
    noncash: undefined,
    allowances: undefined,
    otherIncome: undefined,
    excludableMealsAndLodging: undefined,
    ...taxpayerChange,
  };
  const spouse2555: ForeignEarnedIncomeFactValue = {
    ...taxpayer2555,
    ...spouseChange,
  };
  const w2Row = bair.facts.find((fact) => fact.category === "wages")!;
  const baseW2 = w2Row.value as W2FactValue;
  const taxpayerW2: W2FactValue = { ...baseW2, box1: 135_000 };
  const spouseW2: W2FactValue = {
    ...baseW2,
    owner: "spouse",
    employee: { ...baseW2.employee!, firstName: "Sera", ssn: "400-00-2559" },
    box1: 135_000,
  };
  const facts: TaxFactRow[] = [
    ...bair.facts.filter(
      (fact) =>
        fact.key !== KEY &&
        fact.category !== "wages" &&
        fact.category !== "investment_income" &&
        fact.category !== "dependents",
    ),
    identityFact({
      userId: bair.userId,
      taxYear: bair.taxYear,
      suffix: "spouse.name.first",
      value: "Sera",
    }),
    identityFact({
      userId: bair.userId,
      taxYear: bair.taxYear,
      suffix: "spouse.name.last",
      value: "Halloran",
    }),
    identityFact({
      userId: bair.userId,
      taxYear: bair.taxYear,
      suffix: "spouse.ssn",
      value: "400-00-2559",
    }),
    identityFact({
      userId: bair.userId,
      taxYear: bair.taxYear,
      suffix: "spouse.dob",
      value: "06/01/1980",
    }),
    { ...w2Row, value: taxpayerW2 },
    { ...w2Row, id: "f-spouse-w2", key: makeW2FactKey("spouse-employer"), value: spouseW2 },
    { ...row, value: taxpayer2555 },
    { ...row, id: "f-spouse-2555", key: SPOUSE_KEY, value: spouse2555 },
    ...extraFacts,
  ];
  const decisions: AIDecisionRow[] = [
    ...bair.decisions.filter((entry) => entry.decisionKey !== "decisions.scope.filing_status"),
    decisionRow({
      userId: bair.userId,
      taxYear: bair.taxYear,
      key: "decisions.scope.filing_status",
      decision: "married_filing_jointly",
      rationale: "test",
    }),
  ];
  return { facts, decisions };
}

describe("2555-F10: Form 5329 Roth IRA MAGI includes both spouses' Forms 2555 and propagates gaps/waits", () => {
  it("adds spouse's Form 2555 copy to Roth IRA MAGI on Form 5329 Part IV and Schedule 2 line 8", () => {
    const rothFact: TaxFactRow = {
      ...bair.facts[0],
      id: "f-roth",
      category: "retirement",
      key: makeTaxFavoredAccountsFactKey("taxpayer"),
      value: { rothIraContributions: 7_000, rothIraYearEndValue: 10_000 },
    };
    /*
     * Total wages $270,000, each spouse excludes $120,000 -> AGI = $30,000;
     * Roth MAGI = $30,000 + $120,000 + $120,000 = $270,000 (> $246,000 MFJ phaseout) -> $7,000 excess -> $420 tax.
     */
    const { facts, decisions } = jointBairWithSpouse({ wages: 120_000 }, {}, [rothFact]);
    const run = evaluate(bair, facts, decisions);
    expect(run.value("form-1040", "line.11a")).toBe(30_000);
    expect(run.value("form-5329", "0.line.23_roth_ira_excess_2025")).toBe(7_000);
    expect(run.value("form-5329", "0.line.25_additional_tax_roth_ira")).toBe(420);
    expect(run.value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(420);
  });

  it("propagates a gap on spouse's Form 2555 (copy 1) to Form 5329 Part IV and Schedule 2 line 8", () => {
    const rothFact: TaxFactRow = {
      ...bair.facts[0],
      id: "f-roth",
      category: "retirement",
      key: makeTaxFavoredAccountsFactKey("taxpayer"),
      value: { rothIraContributions: 7_000, rothIraYearEndValue: 10_000 },
    };
    const { facts, decisions } = jointBairWithSpouse(
      { wages: { amount: 100_000, currency: "XYZ" } },
      {},
      [rothFact],
    );
    const run = evaluate(bair, facts, decisions);
    expect(run.isGap("form-5329", "0.line.25_additional_tax_roth_ira")).toBe(true);
    expect(run.isGap("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(true);
  });

  it("waits on Form 5329 Part IV and Schedule 2 line 8 when spouse's Form 2555 (copy 1) is waiting", () => {
    const rothFact: TaxFactRow = {
      ...bair.facts[0],
      id: "f-roth",
      category: "retirement",
      key: makeTaxFavoredAccountsFactKey("taxpayer"),
      value: { rothIraContributions: 7_000, rothIraYearEndValue: 10_000 },
    };
    const { facts, decisions } = jointBairWithSpouse({ bonaFideResidence: undefined }, {}, [
      rothFact,
    ]);
    const run = evaluate(bair, facts, decisions);
    expect(run.value("form-5329", "0.line.25_additional_tax_roth_ira")).toBeUndefined();
    expect(
      run.value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts"),
    ).toBeUndefined();
  });
});

describe("2555-F22: MFJ spouses who both claim Part VI housing (line-28::b03, b04; 26 CFR 1.911-5(a)(3))", () => {
  const housing = (
    householdWithSpouse?: "same_household" | "apart_beyond_commuting" | "apart_within_commuting",
  ) => ({
    housing: { expenses: 35_000, householdWithSpouse },
  });

  it("waits and asks each spouse who has not said how they kept house", () => {
    const { facts, decisions } = jointBairWithSpouse(housing(), housing("apart_beyond_commuting"));
    const run = evaluate(bair, facts, decisions);
    expect(run.isGap("form-2555", "2.line.28_qualified_housing_expenses")).toBe(false);
    expect(run.value("form-2555", "2.line.36_housing_exclusion")).toBeUndefined();
    expect(run.value("schedule-1", "0.line.8d")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(SPOUSE_KEY);
    expect(run.pending.pendingFacts).not.toContain(KEY);
  });

  it("asks both again when they lived apart within commuting distance: only one may claim", () => {
    const { facts, decisions } = jointBairWithSpouse(
      housing("apart_within_commuting"),
      housing("apart_within_commuting"),
    );
    const run = evaluate(bair, facts, decisions);
    expect(run.value("schedule-1", "0.line.8d")).toBeUndefined();
    expect(run.pending.pendingFacts).toEqual(expect.arrayContaining([KEY, SPOUSE_KEY]));
  });

  it("asks both again when their answers disagree", () => {
    const { facts, decisions } = jointBairWithSpouse(
      housing("same_household"),
      housing("apart_beyond_commuting"),
    );
    const run = evaluate(bair, facts, decisions);
    expect(run.pending.pendingFacts).toEqual(expect.arrayContaining([KEY, SPOUSE_KEY]));
  });

  for (const answer of ["same_household", "apart_beyond_commuting"] as const) {
    it(`both claim, each with their own base housing amount, when both answer ${answer}`, () => {
      const { facts, decisions } = jointBairWithSpouse(housing(answer), housing(answer));
      const run = evaluate(bair, facts, decisions);
      expect(run.isGap("form-2555", "2.line.28_qualified_housing_expenses")).toBe(false);
      expect(run.value("form-2555", "2.line.36_housing_exclusion")).toBe(14_200);
      // Each spouse: $120,000 total foreign earned income, $14,200 housing exclusion + $105,800 FEIE = $120,000 each -> $240,000 total.
      expect(run.value("schedule-1", "0.line.8d")).toBe(240_000);
      expect(run.pending.pendingFacts).not.toContain(SPOUSE_KEY);
    });
  }
});
