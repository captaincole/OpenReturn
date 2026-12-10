/*
 * Law-audit regression tests for FTB 3809:
 * - 3809-F1: 10-year post-2014 TTA hiring credit carryover expiration guards
 *   (origination-year requirement, pre-2015 guard, 2015 col. (g) guard).
 * - 3809-F3: Side 1 operator statutory reporting items E through H required
 *   in resolveInfo when role === "operator".
 * - 3809-F4: FTB 3809 and FTB 3805V compute together on Schedule CA (540).
 * - 3809-F5: locking test for Schedule P (540) Section B2 line 19 cap.
 * - 3809-F12: a pre-2008 TTA NOL with no suspension extension is left out (decision 3809-1)
 *   and one with an extension is a gap.
 * - 3809-F13: Worksheet II line 1 guard for Schedule A / Schedule CA Part II
 *   casualty losses, disaster losses, and uncaptured itemized business deductions.
 * - 3809-F21: qualifying 1987 SIC code requirement (including NOL-only filings); a code
 *   outside the ranges takes no credit and no NOL deduction (decision 3809-2).
 */

import { describe, expect, it } from "vitest";
import {
  CA_CREDIT_LIMITATION_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  CA_NOL_KEYS,
  CA_NOL_SUSPENSION_KEYS,
  CA_TTA_KEYS,
  ITEMIZED_OTHER_KEYS,
  caScheduleCaAdditionKey,
  makeCasualtyEventFactKey,
  type CaTtaBusinessFactValue,
  type CaTtaBusinessIncomeFactValue,
  type CasualtyEventFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { ttaScheduleLine } from "../../../../../src/state/ca/3809/creditUsed.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { zaryaScenario as base } from "../../../../scenarios/synthetic/zarya/index.js";
import type { Scenario } from "../../../../types.js";

const HIRING_ORIGINATION_YEAR_KEY = CA_TTA_KEYS.hiringCreditOriginationYear;

const row = (
  key: string,
  value: unknown,
  category = "other",
  scenario: Scenario = base,
): TaxFactRow => ({
  id: `f-${key}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-07T00:00:00Z",
});

function withFacts(
  overrides: Record<string, unknown>,
  scenario: Scenario = base,
  categories: Record<string, string> = {},
): TaxFactRow[] {
  const kept = scenario.facts.filter((fact) => !(fact.key in overrides));
  const added = Object.entries(overrides)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => row(key, value, categories[key] ?? "other", scenario));
  return [...kept, ...added];
}

const withDecision = (
  key: string,
  value: unknown,
  decisions: AIDecisionRow[] = base.decisions,
): AIDecisionRow[] => [
  ...decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  }),
];

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  name = "form-3809-law-audit",
) {
  const result = evaluateScenario({
    filing: { id: name, taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (fieldId: string) => {
    const formId = fieldId.split(".")[0];
    const found = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    if (!found) return { ok: false, value: undefined, unsupported: false, reason: undefined };
    const outcome = found.result as {
      ok: boolean;
      value?: unknown;
      unsupported?: boolean;
      reason?: string;
    };
    return {
      ok: outcome.ok,
      value: outcome.ok ? outcome.value : undefined,
      unsupported: outcome.unsupported === true,
      reason: outcome.reason,
    };
  };
  return {
    result,
    field,
    value: (id: string) => field(id).value,
    reason: (id: string) => field(id).reason,
    isGap: (id: string) => field(id).unsupported,
    missing: result.forms.get("form-3809")?.missingInputs ?? [],
  };
}

const f3809 = (id: string) => `form-3809.${id}`;
const ZARYA_BUSINESS = base.facts.find((fact) => fact.key === CA_TTA_KEYS.business)
  ?.value as CaTtaBusinessFactValue;

/* Baseline zarya facts with a valid 2016 origination year for hiring credit tests. */
const zaryaWithOriginYear = (extra: Record<string, unknown> = {}) =>
  withFacts({
    [HIRING_ORIGINATION_YEAR_KEY]: 2016,
    ...extra,
  });

/* Minimal complete Schedule A facts so Schedule A evaluates cleanly when itemizing. */
const scheduleABaselineFacts = (): Record<string, unknown> => ({
  "medical.expenses_total": 0,
  "state_local_tax.real_estate": 12_000,
  "state_local_tax.personal_property": 0,
  "mortgage.interest_1098": 15_000,
  "mortgage.outstanding_principal_1098": 300_000,
  "charitable.cash": 5_000,
  "charitable.noncash": 0,
  "charitable.carryover": 0,
});

const SCHEDULE_A_CATEGORIES: Record<string, string> = {
  "medical.expenses_total": "medical",
  "state_local_tax.real_estate": "state_local_tax",
  "state_local_tax.personal_property": "state_local_tax",
  "mortgage.interest_1098": "mortgage",
  "mortgage.outstanding_principal_1098": "mortgage",
  "charitable.cash": "charitable",
  "charitable.noncash": "charitable",
  "charitable.carryover": "charitable",
};

describe("3809-F1: 10-year post-2014 TTA hiring credit carryover expiration guards", () => {
  it("asks for hiringCreditOriginationYear when hiring carryover > 0 and waits", () => {
    const run = evaluate(
      withFacts({ [HIRING_ORIGINATION_YEAR_KEY]: null }),
      base.decisions,
      "3809-f1-missing-origin-year",
    );
    expect(run.missing).toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(pendingInputs(run.result).pendingFacts).toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(run.value(f3809("0.line.1a_hiring_credit_carryover"))).toBeUndefined();
    expect(run.value(f3809("0.line.1d_credit_elected_refundable"))).toBeUndefined();
    expect(run.value(f3809("1.line.8b_hiring_credit_carryover_col_g"))).toBeUndefined();
  });

  it("does not ask for hiringCreditOriginationYear on an NOL-only return", () => {
    const run = evaluate(
      withFacts({
        [CA_TTA_KEYS.hiringCreditCarryover]: 0,
        [HIRING_ORIGINATION_YEAR_KEY]: null,
      }),
      base.decisions,
      "3809-f1-nol-only",
    );
    expect(run.missing).not.toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(pendingInputs(run.result).pendingFacts).not.toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(run.value(f3809("0.line.3b_nol_deduction_current_year"))).toBe(23_000);
  });

  it("guards a pre-2015 hiring credit carryover (2014) on Side 1, Schedule Z Part II, and Form 540", () => {
    const run = evaluate(
      zaryaWithOriginYear({ [HIRING_ORIGINATION_YEAR_KEY]: 2014 }),
      base.decisions,
      "3809-f1-hiring-2014",
    );
    expect(run.isGap(f3809("0.line.1a_hiring_credit_carryover"))).toBe(true);
    expect(run.reason(f3809("0.line.1a_hiring_credit_carryover"))).toMatch(/10/);
    expect(run.isGap(f3809("0.line.1d_credit_elected_refundable"))).toBe(true);
    expect(run.isGap(f3809("1.line.8b_hiring_credit_carryover_col_b"))).toBe(true);
    expect(run.isGap(f3809("1.line.8b_hiring_credit_carryover_col_g"))).toBe(true);
    expect(run.isGap("form-540.line.43_credit_amount")).toBe(true);
    // The NOL deduction does not depend on the hiring credit origination year.
    expect(run.value(f3809("0.line.3b_nol_deduction_current_year"))).toBe(23_000);
  });

  it("guards a pre-2015 hiring credit carryover even when TTA income is a loss (line 7 = 0)", () => {
    const loss: CaTtaBusinessIncomeFactValue = {
      items: [{ line: "schedule_c", description: "Loss", amount: -8_000 }],
    };
    const run = evaluate(
      zaryaWithOriginYear({
        [CA_TTA_KEYS.businessIncome]: loss,
        [HIRING_ORIGINATION_YEAR_KEY]: 2013,
      }),
      base.decisions,
      "3809-f1-hiring-2013-loss",
    );
    expect(run.isGap(f3809("1.line.8b_hiring_credit_carryover_col_g"))).toBe(true);
    expect(run.reason(f3809("1.line.8b_hiring_credit_carryover_col_g"))).toMatch(/10/);
  });

  it("allows a 2015 hiring credit in 2025 but guards unused balance past 2025 on line 8B col. (g)", () => {
    const run = evaluate(
      zaryaWithOriginYear({
        [CA_TTA_KEYS.hiringCreditCarryover]: 20_000,
        [HIRING_ORIGINATION_YEAR_KEY]: 2015,
      }),
      base.decisions,
      "3809-f1-hiring-2015-partial",
    );
    expect(run.value(f3809("0.line.1a_hiring_credit_carryover"))).toBe(12_435);
    expect(run.value("form-540.line.43_credit_amount")).toBe(12_435);
    expect(run.isGap(f3809("1.line.8b_hiring_credit_carryover_col_g"))).toBe(true);
    expect(run.reason(f3809("1.line.8b_hiring_credit_carryover_col_g"))).toMatch(/2025/);
  });

  it("allows a 2015 hiring credit used in full with $0 on line 8B col. (g)", () => {
    const run = evaluate(
      zaryaWithOriginYear({
        [CA_TTA_KEYS.hiringCreditCarryover]: 2_500,
        [HIRING_ORIGINATION_YEAR_KEY]: 2015,
      }),
      base.decisions,
      "3809-f1-hiring-2015-full",
    );
    expect(run.value(f3809("0.line.1a_hiring_credit_carryover"))).toBe(2_500);
    expect(run.value(f3809("1.line.8b_hiring_credit_carryover_col_g"))).toBe(0);
  });
});

describe("3809-F3: Side 1 operator statutory reporting items E through H", () => {
  it("flags ca_tta.business as missing when an operator omits any of items E through H", () => {
    const omitCases: Array<Partial<CaTtaBusinessFactValue>> = [
      { principalBusinessActivityCode: undefined },
      { principalBusinessActivityCode: "   " },
      { employeesInTta: undefined },
      { employeesInTta: -1 },
      { grossAnnualReceipts: undefined },
      { grossAnnualReceipts: -100 },
      { totalAssetValue: undefined },
      { totalAssetValue: Number.NaN },
    ];
    for (const omit of omitCases) {
      const run = evaluate(
        zaryaWithOriginYear({ [CA_TTA_KEYS.business]: { ...ZARYA_BUSINESS, ...omit } }),
        base.decisions,
        "3809-f3-operator-missing",
      );
      expect(run.missing).toContain(CA_TTA_KEYS.business);
    }
  });

  it("accepts 0 for operator numeric items F through H and leaves items E through H optional for investors", () => {
    const zeroOperator = evaluate(
      zaryaWithOriginYear({
        [CA_TTA_KEYS.business]: {
          ...ZARYA_BUSINESS,
          employeesInTta: 0,
          grossAnnualReceipts: 0,
          totalAssetValue: 0,
        },
      }),
      base.decisions,
      "3809-f3-operator-zero",
    );
    expect(zeroOperator.missing).toEqual([]);
    expect(zeroOperator.value(f3809("0.header.f_total_employees_in_tta"))).toBe(0);

    const investor = evaluate(
      zaryaWithOriginYear({
        [CA_TTA_KEYS.business]: {
          role: "investor",
          sicCode: ZARYA_BUSINESS.sicCode,
          businessName: ZARYA_BUSINESS.businessName,
          businessAddress: ZARYA_BUSINESS.businessAddress,
          areaName: ZARYA_BUSINESS.areaName,
        },
        [CA_TTA_KEYS.apportionment]: null,
        [CA_TTA_KEYS.businessIncome]: {
          items: [{ line: "pass_through", description: "K-1", amount: 50_000, ttaPercentage: 0.6 }],
        },
      }),
      base.decisions,
      "3809-f3-investor",
    );
    expect(investor.missing).toEqual([]);
    expect(investor.value(f3809("0.header.e_principal_business_activity_code"))).toBeUndefined();
  });
});

describe("3809-F4: FTB 3809 and FTB 3805V compute together on Schedule CA (540)", () => {
  it("computes FTB 3809 line 3b on line 9b3 before FTB 3805V MTI and line 9b2", () => {
    const facts = zaryaWithOriginYear({
      [CA_NOL_KEYS.priorYearCarryovers]: [
        { yearOfLoss: 2018, type: "GEN", initialLoss: 30_000, carryoverFrom2024: 15_000 },
      ],
    });
    const run = evaluate(facts, base.decisions, "3809-f4-with-3805v");
    expect(run.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(false);
    expect(run.value(f3809("0.line.3b_nol_deduction_current_year"))).toBe(23_000);
    expect(run.value("schedule-ca.2.line.b9b3_subtractions")).toBe(23_000);
    /*
     * Zarya federal AGI is 239,196; after line 9b3 (23,000) and standard deduction (5,706),
     * FTB 3805V MTI is 210,490, so all 15,000 of the 2018 general NOL is deducted on line 9b2.
     */
    expect(run.value("form-3805v.2.part2.6_modified_taxable_income")).toBe(210_490);
    expect(run.value("schedule-ca.2.line.b9b2_subtractions")).toBe(15_000);
    expect(run.value("schedule-ca.2.line.b10_subtractions")).toBe(38_000);
    expect(run.value("form-540.line.14_ca_adjustments_subtractions")).toBe(38_000);
  });
});

describe("3809-F5 (already fixed): Schedule P (540) Section B2 line 19 locking test", () => {
  it("assigns line 19 when three Section B2 credits precede code 210 and gaps only past line 19", () => {
    const cert = (code: number) => ({
      factKey: `ca_film_credit.c${code}`,
      certificateNumber: code,
      yearIssued: 2024,
      copyrightRegistrationNumber: `PA000000${code}`,
      source: "generated" as const,
      credit: 1_000,
      carryover: 0,
      appliedToSalesAndUseTax: 0,
      soldToOthers: 0,
      throughDisregardedEntity: false,
      refundableElection: false,
    });
    const threeFilmCerts = [cert(7001), cert(8001), cert(8301)];
    const infoThree = {
      mustFile: { "form-540": { value: true }, "form-3541": { value: true } },
      filmCertificates: threeFilmCerts,
    } as unknown as Parameters<typeof ttaScheduleLine>[1];
    expect(ttaScheduleLine(() => undefined, infoThree)).toBe(19);

    const infoFour = {
      mustFile: {
        "form-540": { value: true },
        "form-3541": { value: true },
        "form-3805z": { value: true },
      },
      filingStatus: "single",
      filmCertificates: threeFilmCerts,
      enterpriseZone: {
        business: {
          name: "EZ Shop",
          address: "1 Main St",
          zoneName: "Fresno",
          role: "operator",
          sectionA: "entirely_within_zone",
          incomeItems: [{ line: "schedule_c", amount: 50_000 }],
          throughDisregardedEntity: false,
        },
        hiringCarryover: 1_000,
        hiringCreditOriginationYear: 2016,
        salesTaxCarryover: 0,
        nolCarryovers: [],
      },
    } as unknown as Parameters<typeof ttaScheduleLine>[1];
    const overCap = ttaScheduleLine(
      (fieldId) => (fieldId === "form-540.line.35_total_tax_after_credits" ? 10_000 : undefined),
      infoFour,
    ) as {
      unsupported?: boolean;
      reason?: string;
    };
    expect(overCap.unsupported).toBe(true);
    expect(overCap.reason).toMatch(/16 to 19/);
  });
});

describe("3809-F12: pre-2008 15-year TTA NOL carryover period (decision 3809-1)", () => {
  const NOL_PERIOD_KEY = CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn;
  const oldAndNewLosses = {
    rows: [
      { lossYear: 2005, carryover: 10_000 },
      { lossYear: 2011, carryover: 14_000 },
    ],
  };

  it("asks whether a suspension extended a loss from before 2008, and waits", () => {
    const run = evaluate(
      zaryaWithOriginYear({ [CA_TTA_KEYS.nolCarryovers]: oldAndNewLosses }),
      base.decisions,
      "3809-f12-asks",
    );
    expect(run.missing).toContain(NOL_PERIOD_KEY);
    expect(run.value(f3809("0.line.3b_nol_deduction_current_year"))).toBeUndefined();
  });

  it("does not ask with no loss from before 2008", () => {
    const run = evaluate(zaryaWithOriginYear(), base.decisions, "3809-f12-not-asked");
    expect(run.missing).not.toContain(NOL_PERIOD_KEY);
  });

  it("leaves an expired loss from before 2008 out of Worksheet II", () => {
    const run = evaluate(
      zaryaWithOriginYear({
        [CA_TTA_KEYS.nolCarryovers]: oldAndNewLosses,
        [NOL_PERIOD_KEY]: false,
      }),
      base.decisions,
      "3809-f12-expired",
    );
    expect(run.missing).toEqual([]);
    expect(run.value(f3809("0.line.3a_nol_carryover_prior_years"))).toBe(14_000);
    expect(run.value(f3809("0.line.3b_nol_deduction_current_year"))).toBe(14_000);
    expect(run.value(f3809("0.line.3c_nol_carryover_future_years"))).toBe(0);
    expect(run.value("schedule-ca.2.line.b9b3_subtractions")).toBe(14_000);
  });

  it("guards a pre-2008 TTA NOL carryover (2005 and 2007) whose period a suspension extended", () => {
    for (const lossYear of [2005, 2007]) {
      const run = evaluate(
        zaryaWithOriginYear({
          [CA_TTA_KEYS.nolCarryovers]: { rows: [{ lossYear, carryover: 10_000 }] },
          [NOL_PERIOD_KEY]: true,
        }),
        base.decisions,
        `3809-f12-${lossYear}`,
      );
      expect(run.isGap(f3809("0.line.3a_nol_carryover_prior_years"))).toBe(true);
      expect(run.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(true);
      expect(run.isGap(f3809("0.line.3c_nol_carryover_future_years"))).toBe(true);
      expect(run.reason(f3809("0.line.3b_nol_deduction_current_year"))).toMatch(
        /15-year|before 2008/i,
      );
      expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(true);
    }
  });

  it("allows a 2008 20-year TTA NOL carryover", () => {
    const run = evaluate(
      zaryaWithOriginYear({
        [CA_TTA_KEYS.nolCarryovers]: { rows: [{ lossYear: 2008, carryover: 10_000 }] },
      }),
      base.decisions,
      "3809-f12-2008",
    );
    expect(run.value(f3809("0.line.3b_nol_deduction_current_year"))).toBe(10_000);
    expect(run.value("schedule-ca.2.line.b9b3_subtractions")).toBe(10_000);
  });
});

describe("3809-F13: Worksheet II line 1 casualty, disaster, and itemized business deduction guard", () => {
  const itemizeDecisions = withDecision("decisions.itemize_vs_standard", "itemized");

  it("guards Worksheet II when Schedule A line 15 reports a casualty loss and TTA income > 0", () => {
    const casualty: CasualtyEventFactValue = {
      description: "Wildfire",
      date: "08/10/2025",
      federallyDeclaredDisaster: true,
      femaDeclarationNumber: "DR-4800-CA",
      qualifiedDisasterLoss: false,
      properties: [
        {
          type: "House",
          costBasis: 300_000,
          reimbursement: 0,
          fairMarketValueBefore: 300_000,
          fairMarketValueAfter: 240_000,
        },
      ],
    };
    const facts = withFacts(
      {
        [HIRING_ORIGINATION_YEAR_KEY]: 2016,
        ...scheduleABaselineFacts(),
        [makeCasualtyEventFactKey("wildfire")]: casualty,
      },
      base,
      SCHEDULE_A_CATEGORIES,
    );
    const run = evaluate(facts, itemizeDecisions, "3809-f13-casualty-line15");
    expect(run.value("schedule-a.0.line.15_casualty_theft_loss")).toBeGreaterThan(0);
    expect(run.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(true);
    expect(run.reason(f3809("0.line.3b_nol_deduction_current_year"))).toMatch(
      /casualty|disaster|Schedule A/i,
    );
    expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(true);
  });

  it("guards Worksheet II when Schedule CA Part II line 15 column C reports a California-only casualty loss", () => {
    const p215Key = caScheduleCaAdditionKey("p2_15");
    const facts = withFacts(
      {
        [HIRING_ORIGINATION_YEAR_KEY]: 2016,
        ...scheduleABaselineFacts(),
        [p215Key]: 20_000,
      },
      base,
      { ...SCHEDULE_A_CATEGORIES, [p215Key]: "state_local_tax" },
    );
    const run = evaluate(facts, itemizeDecisions, "3809-f13-ca-casualty-col-c");
    expect(run.value("schedule-ca.5.page2.casualty_15_additions")).toBe(20_000);
    expect(run.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(true);
    expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(true);
  });

  it("guards Worksheet II when Form 4684 reports a net qualified disaster loss (even with standard deduction)", () => {
    const disaster: CasualtyEventFactValue = {
      description: "Earthquake",
      date: "05/01/2025",
      federallyDeclaredDisaster: true,
      femaDeclarationNumber: "DR-4801-CA",
      qualifiedDisasterLoss: true,
      properties: [
        {
          type: "House",
          costBasis: 300_000,
          reimbursement: 0,
          fairMarketValueBefore: 300_000,
          fairMarketValueAfter: 270_000,
        },
      ],
    };
    const facts = zaryaWithOriginYear({
      [makeCasualtyEventFactKey("quake")]: disaster,
    });
    const run = evaluate(facts, base.decisions, "3809-f13-qualified-disaster");
    expect(run.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(true);
    expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(true);
  });

  it("guards Worksheet II when Schedule A / Schedule CA Part II reports itemized business deductions", () => {
    const impairmentFacts = withFacts(
      {
        [HIRING_ORIGINATION_YEAR_KEY]: 2016,
        ...scheduleABaselineFacts(),
        [ITEMIZED_OTHER_KEYS.impairmentRelatedWorkExpenses]: 4_000,
      },
      base,
      SCHEDULE_A_CATEGORIES,
    );
    const impairmentRun = evaluate(impairmentFacts, itemizeDecisions, "3809-f13-impairment");
    expect(impairmentRun.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(true);

    const jobExpenseFacts = withFacts(
      {
        [HIRING_ORIGINATION_YEAR_KEY]: 2016,
        ...scheduleABaselineFacts(),
        [CA_MISC_DEDUCTION_KEYS.unreimbursedEmployeeExpenses]: 6_000,
      },
      base,
      SCHEDULE_A_CATEGORIES,
    );
    const jobExpenseRun = evaluate(jobExpenseFacts, itemizeDecisions, "3809-f13-job-expenses");
    expect(jobExpenseRun.value("schedule-ca.5.page2.job_expenses_19")).toBe(6_000);
    expect(jobExpenseRun.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(true);
  });

  it("does not guard an ordinary itemizer without casualty, disaster, or itemized business deductions, nor when TTA income <= 0", () => {
    const ordinaryItemizer = evaluate(
      withFacts(
        {
          [HIRING_ORIGINATION_YEAR_KEY]: 2016,
          ...scheduleABaselineFacts(),
        },
        base,
        SCHEDULE_A_CATEGORIES,
      ),
      itemizeDecisions,
      "3809-f13-ordinary-itemizer",
    );
    expect(ordinaryItemizer.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(false);
    expect(ordinaryItemizer.value(f3809("0.line.3b_nol_deduction_current_year"))).toBe(23_000);

    const p215Key = caScheduleCaAdditionKey("p2_15");
    const lossWithCasualty = evaluate(
      withFacts(
        {
          [HIRING_ORIGINATION_YEAR_KEY]: 2016,
          ...scheduleABaselineFacts(),
          [p215Key]: 20_000,
          [CA_TTA_KEYS.businessIncome]: {
            items: [{ line: "schedule_c", description: "Loss", amount: -8_000 }],
          },
        },
        base,
        { ...SCHEDULE_A_CATEGORIES, [p215Key]: "state_local_tax" },
      ),
      itemizeDecisions,
      "3809-f13-loss-with-casualty",
    );
    expect(lossWithCasualty.isGap(f3809("0.line.3b_nol_deduction_current_year"))).toBe(false);
    expect(lossWithCasualty.value(f3809("0.line.3b_nol_deduction_current_year"))).toBe(0);
    expect(lossWithCasualty.value(f3809("0.line.3c_nol_carryover_future_years"))).toBe(23_000);
  });
});

describe("3809-F21: qualifying 1987 SIC code requirement and range validation", () => {
  it("requires sicCode in missingInputs even on an NOL-only filing", () => {
    const run = evaluate(
      withFacts({
        [CA_TTA_KEYS.hiringCreditCarryover]: 0,
        [CA_TTA_KEYS.business]: { ...ZARYA_BUSINESS, sicCode: "" },
      }),
      base.decisions,
      "3809-f21-nol-missing-sic",
    );
    expect(run.missing).toContain(CA_TTA_KEYS.business);
  });

  it("with a non-qualifying SIC code takes no credit and no NOL deduction, and carries both on", () => {
    for (const sicCode of ["5411", "2111", "1999", "4300", "4600", "5200"]) {
      const run = evaluate(
        zaryaWithOriginYear({
          [CA_TTA_KEYS.business]: { ...ZARYA_BUSINESS, sicCode },
        }),
        base.decisions,
        `3809-f21-invalid-${sicCode}`,
      );
      expect(run.missing).toEqual([]);
      expect(run.value(f3809("0.header.sic_code"))).toBe(sicCode);
      expect(run.value(f3809("0.line.1a_hiring_credit_carryover"))).toBe(0);
      expect(run.value(f3809("0.line.1c_total_credit_carryover"))).toBe(0);
      expect(run.value(f3809("1.line.8b_hiring_credit_carryover_col_g"))).toBe(2_500);
      expect(run.value(f3809("0.line.3a_nol_carryover_prior_years"))).toBe(23_000);
      expect(run.value(f3809("0.line.3b_nol_deduction_current_year"))).toBe(0);
      expect(run.value(f3809("0.line.3c_nol_carryover_future_years"))).toBe(23_000);
      // Nothing deducted: line 9b3 is blank, not a gap.
      expect(run.isGap("schedule-ca.2.line.b9b3_subtractions")).toBe(false);
      expect(run.value("schedule-ca.2.line.b9b3_subtractions")).toBeUndefined();
      // No TTA credit: zarya's other credit ($1,800) moves up to line 43.
      expect(run.value("form-540.line.43_credit_amount")).toBe(1_800);
      expect(run.value("form-540.line.47_total_credits")).toBe(1_800);
    }
  });
});

describe("3809-F1: the period of a sales or use tax credit carryover (decision 3809-1)", () => {
  const SALES_PERIOD_KEY = CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn;

  it("asks whether a credit limitation extended the period, and waits", () => {
    const run = evaluate(
      zaryaWithOriginYear({ [CA_TTA_KEYS.salesUseTaxCreditCarryover]: 16_000 }),
      base.decisions,
      "3809-f1-sales-asks",
    );
    expect(run.missing).toContain(SALES_PERIOD_KEY);
    expect(run.value(f3809("0.line.1b_sales_use_tax_credit_carryover"))).toBeUndefined();
  });

  it("claims none of an expired credit: line 9B column (b) is 0 and nothing carries on", () => {
    const run = evaluate(
      zaryaWithOriginYear({
        [CA_TTA_KEYS.salesUseTaxCreditCarryover]: 16_000,
        [SALES_PERIOD_KEY]: false,
      }),
      base.decisions,
      "3809-f1-sales-expired",
    );
    expect(run.missing).toEqual([]);
    expect(run.value(f3809("1.line.9b_sales_use_tax_credit_carryover_col_b"))).toBe(0);
    expect(run.value(f3809("1.line.9b_sales_use_tax_credit_carryover_col_g"))).toBe(0);
    expect(run.value(f3809("0.line.1b_sales_use_tax_credit_carryover"))).toBe(0);
    expect(run.value(f3809("0.line.1a_hiring_credit_carryover"))).toBe(2_500);
    expect(run.value("form-540.line.43_credit_amount")).toBe(2_500);
  });

  it("does not file for an expired credit alone", () => {
    const run = evaluate(
      withFacts({
        [CA_TTA_KEYS.hiringCreditCarryover]: 0,
        [CA_TTA_KEYS.salesUseTaxCreditCarryover]: 16_000,
        [SALES_PERIOD_KEY]: false,
        [CA_TTA_KEYS.nolCarryovers]: { rows: [] },
      }),
      base.decisions,
      "3809-f1-sales-expired-alone",
    );
    const mustFile = run.result.forms.get("form-3809")?.mustFile;
    expect(mustFile?.ok === true && mustFile.value === true).toBe(false);
  });
});
