/*
 * Law-audit regression tests for Schedule D (Form 8995-A):
 * - 8995-a-schedule-d-F1: Stated cooperativeQualifiedPayments > 0 honored even when cooperativeDistributions is 0/omitted
 * - 8995-a-schedule-d-F2: Schedule D line 4 capped at Form 8995-A line 4 and zeroed when Form 8995-A line 2 <= 0
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeFarmFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type FarmFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { FARM_KEY } from "../../../scenarios/synthetic/harilin/facts.js";
import { harilinScenario as harilin } from "../../../scenarios/synthetic/harilin/index.js";

const FORM_D = "form-8995-a-schedule-d";
const USER_ID = "law-fix-sch-d";
const TAX_YEAR = 2025;

const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: USER_ID,
  taxYear: TAX_YEAR,
  category,
  key,
  value,
  sourceNote: "Test",
  createdAt: "2026-12-06T00:00:00Z",
});

const baseIdentity = (): TaxFactRow[] => [
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.first", value: "Dale" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.last", value: "Farmer" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "ssn", value: "400-00-9012" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "dob", value: "05/10/1975" }),
  identityFact({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    suffix: "address.street",
    value: "5 Farm Rd",
  }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.city", value: "Ames" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.state", value: "IA" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.zip", value: "50010" }),
];

const singleDecisions = (): AIDecisionRow[] => [
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.scope.must_file_federal",
    decision: true,
    rationale: "Test",
  }),
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.scope.filing_status",
    decision: "single",
    rationale: "Test",
  }),
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.scope.has_digital_assets",
    decision: false,
    rationale: "Test",
  }),
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.scope.has_reportable_sales",
    decision: false,
    rationale: "Test",
  }),
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.itemize_vs_standard",
    decision: "standard",
    rationale: "Test",
  }),
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.scope.has_foreign_financial_account",
    decision: false,
    rationale: "Test",
  }),
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.scope.has_foreign_trust",
    decision: false,
    rationale: "Test",
  }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = harilin.decisions) {
  const result = evaluateScenario({
    filing: { id: "law-fix-sch-d-test", taxYear: TAX_YEAR },
    facts,
    decisions,
  });
  const field = (fieldId: string) =>
    [...result.forms.values()]
      .flatMap((form) => form.fields)
      .find((each) => each.fieldId === fieldId)?.result;
  return {
    value: (fieldId: string) => {
      const found = field(fieldId);
      return found?.ok ? found.value : undefined;
    },
    files: (formId: string) => {
      const mustFile = result.forms.get(formId)?.mustFile;
      return mustFile?.ok === true ? mustFile.value : undefined;
    },
    pending: pendingInputs(result).pendingFacts,
  };
}

describe("8995-a-schedule-d-F1: stated cooperativeQualifiedPayments without cooperativeDistributions", () => {
  const soloFarmKey = makeFarmFactKey("prairie-grain");
  const farmWithNoLine3a = (fields: Partial<FarmFactValue> = {}): FarmFactValue => ({
    owner: "taxpayer",
    activity: "Grain farming",
    code: "111150",
    ein: "00-0099111",
    accountingMethod: "cash",
    materiallyParticipated: true,
    allInvestmentAtRisk: true,
    paymentsRequire1099: false,
    // Qualified payments reported under productSales rather than cooperativeDistributions (line 3a omitted/0).
    productSales: 100_000,
    cooperativeQualifiedPayments: 50_000,
    cooperativeSection199AgDeduction: 0,
    qbiAllocableToQualifiedPayments: 20_000,
    w2WagesAllocableToQualifiedPayments: 10_000,
    expenses: { supplies: 46_467 },
    newDepreciableProperty: false,
    w2WagesPaid: 10_000,
    qualifiedPropertyUbia: 100_000,
    ...fields,
  });

  it("routes below-threshold farmer to Form 8995-A, files Schedule D, and applies the $1,800 patron reduction", () => {
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      fact("self_employment", soloFarmKey, farmWithNoLine3a()),
    ];
    const run = evaluate(facts, singleDecisions());
    expect(run.files("form-8995")).toBe(false);
    expect(run.files("form-8995-a")).toBe(true);
    expect(run.files(FORM_D)).toBe(true);
    expect(run.value(`${FORM_D}.0.line.2_qbi_qualified_payments_a`)).toBe(20_000);
    expect(run.value(`${FORM_D}.0.line.3_qbi_times_9_percent_a`)).toBe(1_800);
    expect(run.value(`${FORM_D}.0.line.4_w2_wages_qualified_payments_a`)).toBe(10_000);
    expect(run.value(`${FORM_D}.0.line.5_wages_times_50_percent_a`)).toBe(5_000);
    expect(run.value(`${FORM_D}.0.line.6_patron_reduction_a`)).toBe(1_800);
    expect(run.value("form-8995-a.0.line.14_a")).toBe(1_800);
    const line13 = run.value("form-8995-a.0.line.13_a") as number;
    expect(run.value("form-8995-a.0.line.15_a")).toBe(line13 - 1_800);
  });

  it("preserves cooperativeSection199AgDeduction on Form 8995-A line 38 when cooperativeDistributions is 0", () => {
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      fact(
        "self_employment",
        soloFarmKey,
        farmWithNoLine3a({ cooperativeDistributions: 0, cooperativeSection199AgDeduction: 1_500 }),
      ),
    ];
    const run = evaluate(facts, singleDecisions());
    expect(run.files(FORM_D)).toBe(true);
    expect(run.value("form-8995-a.1.line.38")).toBe(1_500);
  });

  it("asks for missing patron allocations when cooperativeQualifiedPayments > 0 and cooperativeDistributions is omitted", () => {
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      fact(
        "self_employment",
        soloFarmKey,
        farmWithNoLine3a({ w2WagesAllocableToQualifiedPayments: undefined }),
      ),
    ];
    const run = evaluate(facts, singleDecisions());
    expect(run.files(FORM_D)).toBe(true);
    expect(run.pending).toContain(soloFarmKey);
  });
});

describe("8995-a-schedule-d-F2: Schedule D line 4 capped at Form 8995-A line 4 and zeroed when line 2 <= 0", () => {
  const withHarilinFarm = (fields: Partial<FarmFactValue>, extraFacts: TaxFactRow[] = []) => [
    ...harilin.facts.map((entry) =>
      entry.key === FARM_KEY
        ? { ...entry, value: { ...(entry.value as FarmFactValue), ...fields } }
        : entry,
    ),
    ...extraFacts,
  ];

  it("caps Schedule D line 4 at Form 8995-A line 4 when stated allocable W-2 wages exceed total W-2 wages", () => {
    // High W-2 puts Harilin above the threshold; farm w2WagesPaid = $4,000, allocable W-2 wages stated = $10,000.
    const highW2: W2FactValue = {
      owner: "taxpayer",
      employerName: "Extra Co",
      employerEin: "00-0089999",
      box1: 250_000,
      box2: 50_000,
      box3: 176_100,
      box4: 10_918,
      box5: 250_000,
      box6: 3_625,
    };
    const run = evaluate(
      withHarilinFarm(
        {
          w2WagesPaid: 4_000,
          qbiAllocableToQualifiedPayments: 50_000,
          w2WagesAllocableToQualifiedPayments: 10_000,
        },
        [fact("wages", makeW2FactKey("extra-co"), highW2)],
      ),
    );
    expect(run.value("form-8995-a.0.line.4_a")).toBe(4_000);
    expect(run.value(`${FORM_D}.0.line.4_w2_wages_qualified_payments_a`)).toBe(4_000);
    expect(run.value(`${FORM_D}.0.line.3_qbi_times_9_percent_a`)).toBe(4_500);
    expect(run.value(`${FORM_D}.0.line.5_wages_times_50_percent_a`)).toBe(2_000);
    expect(run.value(`${FORM_D}.0.line.6_patron_reduction_a`)).toBe(2_000);
    expect(run.value("form-8995-a.0.line.14_a")).toBe(2_000);
  });

  it("zeroes Schedule D line 4 when Form 8995-A line 2 for the farm is zero or less", () => {
    // Farm has a Schedule F loss -> Schedule C zeroes adjusted QBI -> Form 8995-A line 2_a = 0 -> line 4_a = 0.
    const run = evaluate(
      withHarilinFarm({
        productSales: 0,
        allInvestmentAtRisk: true,
        qbiAllocableToQualifiedPayments: 10_000,
        w2WagesAllocableToQualifiedPayments: 15_000,
      }),
    );
    expect(run.value("form-8995-a.0.line.2_a")).toBe(0);
    expect(run.value("form-8995-a.0.line.4_a")).toBe(0);
    expect(run.value(`${FORM_D}.0.line.4_w2_wages_qualified_payments_a`)).toBe(0);
    expect(run.value(`${FORM_D}.0.line.5_wages_times_50_percent_a`)).toBe(0);
    expect(run.value(`${FORM_D}.0.line.6_patron_reduction_a`)).toBe(0);
  });

  it("reads the farm's matching Part I column on Form 8995-A when a non-patron business precedes it", () => {
    const biz: BusinessFactValue = {
      owner: "taxpayer",
      name: "Consulting",
      activity: "Consulting",
      code: "541611",
      accountingMethod: "cash",
      sellsGoods: false,
      materiallyParticipated: true,
      grossReceipts: 200_000,
      expenses: {},
      specifiedService: false,
      w2WagesPaid: 100_000,
      qualifiedPropertyUbia: 0,
    };
    // Consulting is Part I column A ($100k wages); Harilin's farm is Part I column B ($4k wages) and Schedule D column A.
    const run = evaluate(
      withHarilinFarm(
        {
          w2WagesPaid: 4_000,
          qbiAllocableToQualifiedPayments: 50_000,
          w2WagesAllocableToQualifiedPayments: 10_000,
        },
        [fact("self_employment", makeBusinessFactKey("consulting"), biz)],
      ),
    );
    expect(run.value("form-8995-a.0.line.4_a")).toBe(100_000);
    expect(run.value("form-8995-a.0.line.4_b")).toBe(4_000);
    expect(run.value(`${FORM_D}.0.line.4_w2_wages_qualified_payments_a`)).toBe(4_000);
    expect(run.value(`${FORM_D}.0.line.6_patron_reduction_a`)).toBe(2_000);
  });
});
