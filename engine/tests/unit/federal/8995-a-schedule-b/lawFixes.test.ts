/*
 * Law-audit regression tests for Schedule B (Form 8995-A):
 * - 8995-a-schedule-b-F1: Schedule B files with Form 8995 at/below threshold and asks for missing member answers
 * - 8995-a-schedule-b-F2: Line 1 gated through rowValue/aggregationProblem (no false ownership/Reg. 1.199A-4 text)
 * - 8995-a-schedule-b-F3: Duplicate businessKeys rejected before the two-business check
 * - 8995-a-schedule-b-F5: Partnership K-1s (Form 1065) count in Schedule 1 line 16 retirement plan activities
 * - 8995-a-schedule-b-F6: Schedule C guards aggregated businesses instead of netting individual members
 */

import { describe, expect, it } from "vitest";
import {
  ADJUSTMENT_KEYS,
  makeBusinessFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeQbiAggregationFactKey,
  makeSCorporationK1FactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type PartnershipK1FactValue,
  type QbiAggregationFactValue,
  type SCorporationK1FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { aggregationProblem } from "../../../../src/federal/8995-a-schedule-b/lines.js";
import { resolve8995AScheduleBInfo } from "../../../../src/federal/8995-a-schedule-b/resolveInfo.js";
import type { QbiBusiness } from "../../../../src/federal/qbi/filingInfo.js";
import { PLAN_DEDUCTION_GAP } from "../../../../src/federal/qbi/resolveInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { ADVISORY_KEY, CLINIC_ID, WEALTH_ID } from "../../../scenarios/synthetic/fera/facts.js";
import { feraScenario as fera } from "../../../scenarios/synthetic/fera/index.js";

const FORM_B = "form-8995-a-schedule-b";
const FORM_C = "form-8995-a-schedule-c";
const CLINIC_KEY = makeSCorporationK1FactKey(CLINIC_ID);
const WEALTH_KEY = makeSCorporationK1FactKey(WEALTH_ID);
const AGGREGATION_KEY = makeQbiAggregationFactKey("practices");

const USER_ID = "law-fix-sch-b";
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
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.first", value: "Pat" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.last", value: "Tester" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "ssn", value: "400-00-1234" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "dob", value: "01/15/1980" }),
  identityFact({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    suffix: "address.street",
    value: "1 Main St",
  }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.city", value: "Austin" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.state", value: "TX" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.zip", value: "78701" }),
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

const noSstbFera: TaxFactRow[] = fera.facts.map((entry) => {
  if (entry.key === ADVISORY_KEY) {
    return { ...entry, value: { ...(entry.value as BusinessFactValue), specifiedService: false } };
  }
  if (entry.key !== CLINIC_KEY && entry.key !== WEALTH_KEY) return entry;
  const k1 = entry.value as SCorporationK1FactValue;
  return {
    ...entry,
    value: { ...k1, section199A: { ...k1.section199A, specifiedService: false } },
  };
});

const feraAggregation = (fields: Partial<QbiAggregationFactValue> = {}): TaxFactRow => ({
  id: "f-aggregation",
  userId: fera.userId,
  taxYear: fera.taxYear,
  category: "self_employment",
  key: AGGREGATION_KEY,
  value: {
    description: "Two practices run from one office with shared staff.",
    factors: ["shared_facilities_or_elements", "operated_in_coordination"],
    commonOwnership: true,
    changedFromPriorYear: false,
    businessKeys: [CLINIC_KEY, WEALTH_KEY],
    ...fields,
  },
  sourceNote: "Test",
  createdAt: "2026-12-06T00:00:00Z",
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = fera.decisions) {
  const result = evaluateScenario({
    filing: { id: "law-fix-sch-b-test", taxYear: TAX_YEAR },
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
    reason: (fieldId: string) => {
      const found = field(fieldId);
      return found && !found.ok && found.unsupported ? found.reason : undefined;
    },
    files: (formId: string) => {
      const mustFile = result.forms.get(formId)?.mustFile;
      return mustFile?.ok === true ? mustFile.value : undefined;
    },
    pending: pendingInputs(result).pendingFacts,
  };
}

function partnershipFacts(
  slug: string,
  name: string,
  ein: string,
  qbi: number,
  w2Wages = 0,
  ubia = 0,
): TaxFactRow[] {
  const k1: PartnershipK1FactValue = {
    form: "1065",
    entityName: name,
    entityEin: ein,
    partnerType: "general",
    boxes: [
      { box: "1", amount: qbi },
      { box: "20", code: "Z" },
    ],
    section199A: {
      businessName: name,
      qualifiedBusinessIncome: qbi,
      w2Wages,
      qualifiedPropertyUbia: ubia,
      specifiedService: false,
    },
  };
  return [
    fact("k1", makePartnershipK1FactKey(slug), k1),
    fact("k1", makeK1HoldingFactKey(slug), {
      owner: "taxpayer",
      materiallyParticipated: true,
      allInvestmentAtRisk: true,
      partnershipBasisAtStart: 500_000,
    }),
  ];
}

describe("8995-a-schedule-b-F1: Schedule B files with Form 8995 at or below threshold", () => {
  const bizAKey = makeBusinessFactKey("bakery-north");
  const bizBKey = makeBusinessFactKey("bakery-south");
  const bizValue = (name: string, fields: Partial<BusinessFactValue> = {}): BusinessFactValue => ({
    owner: "taxpayer",
    name,
    activity: "Bakery",
    code: "311811",
    accountingMethod: "cash",
    sellsGoods: false,
    materiallyParticipated: true,
    grossReceipts: 40_000,
    expenses: { supplies: 10_000 },
    specifiedService: false,
    w2WagesPaid: 5_000,
    qualifiedPropertyUbia: 20_000,
    ...fields,
  });

  const lowIncomeFacts = (
    bizAFields: Partial<BusinessFactValue> = {},
    bizBFields: Partial<BusinessFactValue> = {},
  ): TaxFactRow[] => [
    ...baseIdentity(),
    fact("self_employment", bizAKey, bizValue("North Bakery", bizAFields)),
    fact("self_employment", bizBKey, bizValue("South Bakery", bizBFields)),
    fact("self_employment", makeQbiAggregationFactKey("bakeries"), {
      description: "Two neighborhood bakeries sharing recipes and ovens.",
      factors: ["same_products_or_services", "shared_facilities_or_elements"],
      commonOwnership: true,
      changedFromPriorYear: false,
      businessKeys: [bizAKey, bizBKey],
    }),
  ];

  it("files Schedule B alongside Form 8995 when taxable income is at or below the threshold", () => {
    const run = evaluate(lowIncomeFacts(), singleDecisions());
    expect(run.files("form-8995")).toBe(true);
    expect(run.files("form-8995-a")).toBe(false);
    expect(run.files(FORM_B)).toBe(true);
    expect(run.value(`${FORM_B}.0.line.1_aggregation_description_1`)).toContain(
      "Two neighborhood bakeries",
    );
    expect(run.value(`${FORM_B}.0.line.3_col_a_name_a`)).toBe("North Bakery");
    expect(run.value(`${FORM_B}.0.line.3_col_a_name_b`)).toBe("South Bakery");
    expect(run.value(`${FORM_B}.0.line.4_total_w2_wages_col_d`)).toBe(10_000);
    expect(run.value(`${FORM_B}.0.line.4_total_ubia_col_e`)).toBe(40_000);
  });

  it("waits when both Form 8995 and Form 8995-A are undecided", () => {
    const inputs = makeResolverInputs({
      facts: [
        {
          key: makeQbiAggregationFactKey("bakeries"),
          category: "self_employment",
          value: {
            description: "Two bakeries",
            factors: ["same_products_or_services", "shared_facilities_or_elements"],
            commonOwnership: true,
            changedFromPriorYear: false,
            businessKeys: [bizAKey, bizBKey],
          },
        },
        // Unanswered rental leaves both QBI forms open when no business is recorded yet.
        {
          key: "rental.property.open",
          category: "rental",
          value: {
            owner: "taxpayer",
            propertyType: "single_family",
            rentsReceived: 12_000,
          },
        },
      ],
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
    });
    const info = resolve8995AScheduleBInfo(inputs);
    expect(info.mustFile?.[FORM_B]?.value).toBeUndefined();
  });

  it("reports missing specifiedService, w2WagesPaid, or qualifiedPropertyUbia for aggregated members on Form 8995 returns", () => {
    const missingSstb = evaluate(
      lowIncomeFacts({ specifiedService: undefined }),
      singleDecisions(),
    );
    expect(missingSstb.files(FORM_B)).toBe(true);
    expect(missingSstb.pending).toContain(bizAKey);

    const missingWages = evaluate(lowIncomeFacts({ w2WagesPaid: undefined }), singleDecisions());
    expect(missingWages.files(FORM_B)).toBe(true);
    expect(missingWages.pending).toContain(bizAKey);

    const missingUbia = evaluate(
      lowIncomeFacts({}, { qualifiedPropertyUbia: undefined }),
      singleDecisions(),
    );
    expect(missingUbia.files(FORM_B)).toBe(true);
    expect(missingUbia.pending).toContain(bizBKey);
  });
});

describe("8995-a-schedule-b-F2: Line 1 gated through aggregationProblem", () => {
  it("returns unsupported on Line 1 when commonOwnership is false instead of printing 50% ownership text", () => {
    const run = evaluate([...noSstbFera, feraAggregation({ commonOwnership: false })]);
    expect(run.value(`${FORM_B}.0.line.1_aggregation_description_1`)).toBeUndefined();
    expect(run.reason(`${FORM_B}.0.line.1_aggregation_description_1`)).toContain("50%");
    expect(run.reason(`${FORM_B}.0.line.1_aggregation_description_2`)).toContain("50%");
    expect(run.reason(`${FORM_B}.0.line.1_aggregation_description_3`)).toContain("50%");
  });

  it("returns unsupported on Line 1 when an SSTB is in the aggregation", () => {
    const run = evaluate([...fera.facts, feraAggregation()]);
    expect(run.value(`${FORM_B}.0.line.1_aggregation_description_1`)).toBeUndefined();
    expect(run.reason(`${FORM_B}.0.line.1_aggregation_description_1`)).toContain("SSTB");
  });

  it("returns unsupported on Line 1 when fewer than two distinct factors are stated", () => {
    const run = evaluate([
      ...noSstbFera,
      feraAggregation({ factors: ["operated_in_coordination"] }),
    ]);
    expect(run.value(`${FORM_B}.0.line.1_aggregation_description_1`)).toBeUndefined();
    expect(run.reason(`${FORM_B}.0.line.1_aggregation_description_1`)).toContain(
      "two of the three",
    );
  });

  it("leaves Line 1 blank while waiting for a member's specifiedService answer", () => {
    const waitingFacts = noSstbFera.map((entry) => {
      if (entry.key !== CLINIC_KEY) return entry;
      const k1 = entry.value as SCorporationK1FactValue;
      return {
        ...entry,
        value: { ...k1, section199A: { ...k1.section199A, specifiedService: undefined } },
      };
    });
    const run = evaluate([...waitingFacts, feraAggregation()]);
    expect(run.value(`${FORM_B}.0.line.1_aggregation_description_1`)).toBeUndefined();
    expect(run.reason(`${FORM_B}.0.line.1_aggregation_description_1`)).toBeUndefined();
  });
});

describe("8995-a-schedule-b-F3: duplicate businessKeys rejected", () => {
  const member = (factKey: string): QbiBusiness => ({
    factKey,
    kind: "business",
    owner: "taxpayer",
    name: factKey,
    specifiedService: false,
  });

  it("rejects duplicate keys in aggregationProblem before the two-business check", () => {
    const dup: QbiAggregationFactValue = {
      description: "Duplicated business",
      factors: ["same_products_or_services", "shared_facilities_or_elements"],
      commonOwnership: true,
      changedFromPriorYear: false,
      businessKeys: ["business.x", "business.x"],
    };
    const problem = aggregationProblem(dup, [member("business.x"), member("business.x")]);
    expect(problem).toBeDefined();
    expect(problem).not.toBe("waiting");
    expect(problem).toContain("more than once");
  });

  it("emits unsupported on Lines 1, 3, and 4 instead of double-counting QBI, W-2 wages, and UBIA", () => {
    const run = evaluate([
      ...noSstbFera,
      feraAggregation({ businessKeys: [CLINIC_KEY, CLINIC_KEY] }),
    ]);
    expect(run.reason(`${FORM_B}.0.line.1_aggregation_description_1`)).toContain("more than once");
    expect(run.reason(`${FORM_B}.0.line.3_col_c_qbi_a`)).toContain("more than once");
    expect(run.reason(`${FORM_B}.0.line.4_total_qbi_col_c`)).toContain("more than once");
    expect(run.reason(`${FORM_B}.0.line.4_total_w2_wages_col_d`)).toContain("more than once");
    expect(run.reason(`${FORM_B}.0.line.4_total_ubia_col_e`)).toContain("more than once");
  });
});

describe("8995-a-schedule-b-F5: Schedule 1 line 16 retirement plan deduction with partnership K-1s", () => {
  it("guards two aggregated 1065 partnership K-1s with PLAN_DEDUCTION_GAP when Schedule 1 line 16 > 0", () => {
    const k1A = makePartnershipK1FactKey("alpha-lp");
    const k1B = makePartnershipK1FactKey("beta-lp");
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      ...partnershipFacts("alpha-lp", "Alpha LP", "11-1111111", 200_000, 50_000, 100_000),
      ...partnershipFacts("beta-lp", "Beta LP", "22-2222222", 150_000, 40_000, 80_000),
      fact("adjustments", ADJUSTMENT_KEYS.selfEmployedPlanDeduction, 30_000),
      fact("self_employment", makeQbiAggregationFactKey("lps"), {
        description: "Two partnerships",
        factors: ["same_products_or_services", "shared_facilities_or_elements"],
        commonOwnership: true,
        changedFromPriorYear: false,
        businessKeys: [k1A, k1B],
      }),
    ];
    const run = evaluate(facts, singleDecisions());
    expect(run.reason(`${FORM_B}.0.line.3_col_c_qbi_a`)).toBe(PLAN_DEDUCTION_GAP);
    expect(run.reason(`${FORM_B}.0.line.3_col_c_qbi_b`)).toBe(PLAN_DEDUCTION_GAP);
    expect(run.value(`${FORM_B}.0.line.4_total_qbi_col_c`)).toBeUndefined();
  });

  it("guards both a Schedule C business and a 1065 K-1 when Schedule 1 line 16 > 0", () => {
    const bizKey = makeBusinessFactKey("shop");
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      fact("self_employment", bizKey, {
        owner: "taxpayer",
        name: "Shop",
        activity: "Retail",
        code: "445110",
        accountingMethod: "cash",
        sellsGoods: false,
        materiallyParticipated: true,
        grossReceipts: 100_000,
        expenses: { supplies: 20_000 },
        specifiedService: false,
        w2WagesPaid: 0,
        qualifiedPropertyUbia: 0,
      } satisfies BusinessFactValue),
      ...partnershipFacts("alpha-lp", "Alpha LP", "11-1111111", 200_000, 50_000, 0),
      fact("adjustments", ADJUSTMENT_KEYS.selfEmployedPlanDeduction, 20_000),
    ];
    const run = evaluate(facts, singleDecisions());
    expect(run.reason("form-8995-a.0.line.2_a")).toBe(PLAN_DEDUCTION_GAP);
    expect(run.reason("form-8995-a.0.line.2_b")).toBe(PLAN_DEDUCTION_GAP);
  });

  it("subtracts Schedule 1 line 16 from a sole 1065 partnership K-1's QBI", () => {
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      ...partnershipFacts("solo-lp", "Solo LP", "11-1111111", 100_000, 0, 0),
      fact("adjustments", ADJUSTMENT_KEYS.selfEmployedPlanDeduction, 15_000),
    ];
    const run = evaluate(facts, singleDecisions());
    expect(run.value("form-8995.0.line.1i_c")).toBe(85_000);
  });

  it("does not count an S corporation (1120-S) K-1 in self-employed plan activities", () => {
    const bizKey = makeBusinessFactKey("shop");
    const scorpKey = makeSCorporationK1FactKey("scorp");
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      fact("self_employment", bizKey, {
        owner: "taxpayer",
        name: "Shop",
        activity: "Consulting",
        code: "541611",
        accountingMethod: "cash",
        sellsGoods: false,
        materiallyParticipated: true,
        grossReceipts: 80_000,
        expenses: {},
        specifiedService: false,
        w2WagesPaid: 0,
        qualifiedPropertyUbia: 0,
      } satisfies BusinessFactValue),
      fact("k1", scorpKey, {
        form: "1120-S",
        entityName: "SCorp Inc",
        entityEin: "33-3333333",
        finalK1: false,
        amendedK1: false,
        allocationPercent: 100,
        sharesAtStart: 100,
        sharesAtEnd: 100,
        boxes: [
          { box: "1", amount: 40_000 },
          { box: "17", code: "V" },
        ],
        section199A: {
          businessName: "SCorp Inc",
          qualifiedBusinessIncome: 40_000,
          w2Wages: 20_000,
          qualifiedPropertyUbia: 0,
          specifiedService: false,
        },
      } satisfies SCorporationK1FactValue),
      fact("k1", makeK1HoldingFactKey("scorp"), {
        owner: "taxpayer",
        materiallyParticipated: true,
        allInvestmentAtRisk: true,
        stockBasisAtStart: 100_000,
        stockAcquiredAs: "purchased",
      }),
      fact("adjustments", ADJUSTMENT_KEYS.selfEmployedPlanDeduction, 10_000),
    ];
    const run = evaluate(facts, singleDecisions());
    // Schedule C gets the full $10,000 plan deduction (no PLAN_DEDUCTION_GAP); S-corp stays $40,000.
    expect(run.reason("form-8995.0.line.1i_c")).toBeUndefined();
    expect(run.value("form-8995.0.line.1ii_c")).toBe(40_000);
  });
});

describe("8995-a-schedule-b-F6: Schedule C guards aggregated businesses", () => {
  it("guards Schedule C and Form 8995-A line 2 for an unaggregated business when an aggregated member has a loss", () => {
    const k1A = makePartnershipK1FactKey("part-a");
    const k1B = makePartnershipK1FactKey("part-b");
    const bizC = makeBusinessFactKey("biz-c");
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      fact("wages", makeW2FactKey("emp"), {
        owner: "taxpayer",
        employerName: "Employer",
        employerEin: "00-0000001",
        box1: 250_000,
        box2: 40_000,
        box3: 176_100,
        box4: 10_918,
        box5: 250_000,
        box6: 3_625,
      }),
      fact("self_employment", bizC, {
        owner: "taxpayer",
        name: "Business C",
        activity: "Design",
        code: "541430",
        accountingMethod: "cash",
        sellsGoods: false,
        materiallyParticipated: true,
        grossReceipts: 100_000,
        expenses: {},
        specifiedService: false,
        w2WagesPaid: 40_000,
        qualifiedPropertyUbia: 0,
      } satisfies BusinessFactValue),
      ...partnershipFacts("part-a", "Partnership A", "11-1111111", 200_000, 80_000, 0),
      ...partnershipFacts("part-b", "Partnership B", "22-2222222", -50_000, 20_000, 0),
      fact("self_employment", makeQbiAggregationFactKey("group-1"), {
        description: "Two partnerships",
        factors: ["same_products_or_services", "shared_facilities_or_elements"],
        commonOwnership: true,
        changedFromPriorYear: false,
        businessKeys: [k1A, k1B],
      }),
    ];
    const run = evaluate(facts, singleDecisions());
    expect(run.files(FORM_C)).toBe(true);
    // Aggregated K-1s are rows B and C; unaggregated Business C is row A.
    expect(run.reason(`${FORM_C}.0.line.1_col_a_qbi_b`)).toContain("aggregation");
    expect(run.reason(`${FORM_C}.0.line.1_col_a_qbi_c`)).toContain("aggregation");
    for (const line of [
      "0.line.2_prior_year_carryforward",
      "0.line.3_total_losses",
      "0.line.4_total_income",
      "0.line.5_losses_netted",
      "0.line.6_net_loss_carryforward",
      "0.line.1_col_b_loss_netting_a",
      "0.line.1_col_c_adjusted_qbi_a",
    ]) {
      expect(run.reason(`${FORM_C}.${line}`), line).toContain("aggregation");
    }
    // Unaggregated Business C on Form 8995-A must not get distorted netted QBI.
    expect(run.value("form-8995-a.0.line.2_a")).toBeUndefined();
    expect(run.reason("form-8995-a.0.line.2_a")).toContain("aggregation");
  });
});
