/*
 * Law-audit regression tests for Schedule C (Form 8995-A):
 * - 8995-a-schedule-c-F1: Form 461 excessBusinessLossHold enforced on lines 2–6 and columns (b)–(c)
 * - 8995-a-schedule-c-F2: Aggregations guarded with AGGREGATION_GAP on Schedule C
 * - 8995-a-schedule-c-F4: Pass-through and rental qbiGap flags guarded on column (a), line 4, and all netting lines
 * - 8995-a-schedule-c-F5: Locking test — K-1 allowed priorYearQbiLoss triggers and feeds Schedule C line 2
 * - 8995-a-schedule-c-F7: Four or more Part I businesses guarded on Schedule C lines 2–6 and columns (b)–(c)
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeBusinessPropertySaleFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeQbiAggregationFactKey,
  makeRentalFactKey,
  makeSCorporationK1FactKey,
  makeW2FactKey,
  NO_BUSINESS,
  SECTION_1231_KEYS,
  type BusinessFactValue,
  type BusinessPropertySaleFactValue,
  type PartnershipK1FactValue,
  type RentalFactValue,
  type SCorporationK1FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { qbiBeforeExcessBusinessLoss } from "../../../../src/federal/qbi/lines.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";

const FORM_C = "form-8995-a-schedule-c";
const USER_ID = "law-fix-sch-c";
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
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.first", value: "Casey" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.last", value: "Tester" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "ssn", value: "400-00-5678" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "dob", value: "02/20/1982" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.street", value: "2 Oak St" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.city", value: "Austin" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.state", value: "TX" }),
  identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "address.zip", value: "78702" }),
];

const singleDecisions = (extra: AIDecisionRow[] = []): AIDecisionRow[] => [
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
  ...extra,
];

const highW2 = (box1 = 300_000): TaxFactRow =>
  fact("wages", makeW2FactKey("employer"), {
    owner: "taxpayer",
    employerName: "Employer Inc",
    employerEin: "00-0000001",
    box1,
    box2: 50_000,
    box3: 176_100,
    box4: 10_918,
    box5: box1,
    box6: Math.round(box1 * 0.0145),
  });

const business = (
  slug: string,
  name: string,
  grossReceipts: number,
  rentExpense: number,
  extra: Partial<BusinessFactValue> = {},
): TaxFactRow =>
  fact("self_employment", makeBusinessFactKey(slug), {
    owner: "taxpayer",
    name,
    activity: name,
    code: "541611",
    accountingMethod: "cash",
    sellsGoods: false,
    materiallyParticipated: true,
    allInvestmentAtRisk: true,
    grossReceipts,
    expenses: rentExpense > 0 ? { supplies: rentExpense } : {},
    specifiedService: false,
    w2WagesPaid: 50_000,
    qualifiedPropertyUbia: 0,
    ...extra,
  } satisfies BusinessFactValue);

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = singleDecisions()) {
  const result = evaluateScenario({
    filing: { id: "law-fix-sch-c-test", taxYear: TAX_YEAR },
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
  };
}

describe("8995-a-schedule-c-F1: Form 461 excessBusinessLossHold on lines 2–6 and columns (b)–(c)", () => {
  it("guards all Schedule C calculation lines when two losing businesses trigger a Form 461 excess business loss", () => {
    // Single 2025 § 461(l) threshold $313,000: -$200k + -$200k + $50k = -$350k net business loss -> -$37k EBL.
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      highW2(650_000),
      business("loss-a", "Loss A", 0, 200_000),
      business("loss-b", "Loss B", 0, 200_000),
      business("gain-c", "Gain C", 50_000, 0),
    ];
    const run = evaluate(facts);
    expect(run.files("form-461")).toBe(true);
    expect(run.value("form-461.0.line.16_excess_business_loss")).toBe(-37_000);
    expect(run.files(FORM_C)).toBe(true);

    for (const line of [
      "0.line.1_col_a_qbi_a",
      "0.line.1_col_a_qbi_b",
      "0.line.1_col_a_qbi_c",
      "0.line.1_col_b_loss_netting_c",
      "0.line.1_col_c_adjusted_qbi_c",
      "0.line.2_prior_year_carryforward",
      "0.line.3_total_losses",
      "0.line.4_total_income",
      "0.line.5_losses_netted",
      "0.line.6_net_loss_carryforward",
    ]) {
      expect(run.value(`${FORM_C}.${line}`), line).toBeUndefined();
      expect(run.reason(`${FORM_C}.${line}`), line).toContain("461");
    }
  });
});

describe("8995-a-schedule-c-F2: Schedule B aggregations guarded on Schedule C", () => {
  it("guards aggregated column (a), lines 2–6, and columns (b)–(c) without distorting unaggregated Business 3", () => {
    const biz1 = makeBusinessFactKey("biz-1");
    const biz2 = makeBusinessFactKey("biz-2");
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      highW2(300_000),
      business("biz-1", "Business 1", 100_000, 0),
      business("biz-2", "Business 2", 0, 40_000),
      business("biz-3", "Business 3", 100_000, 0),
      fact("self_employment", makeQbiAggregationFactKey("agg-1"), {
        description: "Businesses 1 and 2",
        factors: ["same_products_or_services", "shared_facilities_or_elements"],
        commonOwnership: true,
        changedFromPriorYear: false,
        businessKeys: [biz1, biz2],
      }),
    ];
    const run = evaluate(facts);
    expect(run.files(FORM_C)).toBe(true);
    expect(run.reason(`${FORM_C}.0.line.1_col_a_qbi_a`)).toContain("aggregation");
    expect(run.reason(`${FORM_C}.0.line.1_col_a_qbi_b`)).toContain("aggregation");
    // Unaggregated Business 3's column (a) is its own pre-netting QBI, while netting lines are guarded.
    expect(run.value(`${FORM_C}.0.line.1_col_a_qbi_c`)).toBeGreaterThan(0);
    for (const line of [
      "0.line.2_prior_year_carryforward",
      "0.line.3_total_losses",
      "0.line.4_total_income",
      "0.line.5_losses_netted",
      "0.line.6_net_loss_carryforward",
      "0.line.1_col_b_loss_netting_c",
      "0.line.1_col_c_adjusted_qbi_c",
    ]) {
      expect(run.reason(`${FORM_C}.${line}`), line).toContain("aggregation");
    }
    expect(run.reason("form-8995-a.0.line.2_c")).toContain("aggregation");
  });
});

describe("8995-a-schedule-c-F4: pass-through and rental qbiGap flags guarded across Schedule C", () => {
  it("qbiBeforeExcessBusinessLoss returns undefined early when business.qbiGap is set", () => {
    expect(
      qbiBeforeExcessBusinessLoss(
        {},
        {},
        {
          factKey: "k1.1065.alpha",
          kind: "passThrough",
          owner: "taxpayer",
          name: "Alpha LP",
          statementQbi: 100_000,
          qbiGap: "foreign business gap",
        },
      ),
    ).toBeUndefined();
    expect(
      qbiBeforeExcessBusinessLoss(
        { "schedule-e.0.line.21_income_or_loss_a": 25_000 },
        {
          rentalProperties: [
            {
              factKey: "rental.property.oak",
              column: "a",
              value: { propertyType: "single_family" } as RentalFactValue,
              passive: false,
            },
          ],
        },
        {
          factKey: "rental.property.oak",
          kind: "rental",
          scheduleEColumn: "a",
          owner: "taxpayer",
          name: "1 Oak St",
          qbiGap: "4797 share gap",
        },
      ),
    ).toBeUndefined();
  });

  it("guards column (a), line 4, and all netting lines when a pass-through K-1 has a qbiGap", () => {
    // K-1 with W-2 wages but no QBI amount produces NO_QBI_GAP with statementQbi = 0.
    const k1Key = makePartnershipK1FactKey("gap-lp");
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      highW2(300_000),
      business("loss-a", "Loss A", 0, 30_000),
      business("gain-c", "Gain C", 100_000, 0),
      fact("k1", k1Key, {
        form: "1065",
        entityName: "Gap LP",
        entityEin: "11-1111111",
        partnerType: "limited",
        boxes: [
          { box: "1", amount: 50_000 },
          { box: "20", code: "Z" },
        ],
        section199A: {
          businessName: "Gap LP",
          w2Wages: 20_000,
          qualifiedPropertyUbia: 0,
          specifiedService: false,
        },
      } satisfies PartnershipK1FactValue),
      fact("k1", makeK1HoldingFactKey("gap-lp"), {
        owner: "taxpayer",
        materiallyParticipated: true,
        allInvestmentAtRisk: true,
        taxBasisAtStart: 100_000,
      }),
    ];
    const run = evaluate(facts);
    expect(run.files(FORM_C)).toBe(true);
    // K-1 is row C (businesses before pass-throughs); col (a) and line 4 must report the gap.
    expect(run.value(`${FORM_C}.0.line.1_col_a_qbi_c`)).toBeUndefined();
    expect(run.reason(`${FORM_C}.0.line.1_col_a_qbi_c`)).toBeDefined();
    expect(run.value(`${FORM_C}.0.line.4_total_income`)).toBeUndefined();
    expect(run.reason(`${FORM_C}.0.line.4_total_income`)).toBeDefined();
    expect(run.reason(`${FORM_C}.0.line.3_total_losses`)).toBeDefined();
    expect(run.reason(`${FORM_C}.0.line.5_losses_netted`)).toBeDefined();
    expect(run.reason(`${FORM_C}.0.line.6_net_loss_carryforward`)).toBeDefined();
    expect(run.reason(`${FORM_C}.0.line.1_col_b_loss_netting_b`)).toBeDefined();
    expect(run.reason(`${FORM_C}.0.line.1_col_c_adjusted_qbi_b`)).toBeDefined();
  });

  it("guards all Schedule C lines when a QBI rental has a Form 4797 qbiGap", () => {
    const rentalKey = makeRentalFactKey("oak-duplex");
    const rental: RentalFactValue = {
      owner: "taxpayer",
      propertyType: "single_family",
      address: { street: "10 Oak St", city: "Austin", state: "TX", zip: "78702" },
      fairRentalDays: 365,
      personalUseDays: 0,
      rentsReceived: 40_000,
      expenses: { repairs: 5_000 },
      activeParticipation: true,
      materiallyParticipated: true,
      allInvestmentAtRisk: true,
      priorYearUnallowedLoss: 0,
      qualifiedBusiness: true,
      tradeOrBusiness: true,
      specifiedService: false,
      w2WagesPaid: 0,
      qualifiedPropertyUbia: 100_000,
    };
    // Two § 1231 losses across two activities (rental + business) trigger Form 4797 SHARE_GAP on both.
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      highW2(300_000),
      fact("rental", rentalKey, rental),
      fact("rental", "rental.payments_require_1099", false),
      fact("rental", "rental.real_estate_professional", true),
      fact("other", SECTION_1231_KEYS.nonrecapturedLosses, 0),
      fact("other", makeBusinessPropertySaleFactKey("rental-land"), {
        description: "Rental land parcel",
        kind: "land",
        dateAcquired: "2020-01-10",
        dateSold: "2025-06-15",
        grossSalesPrice: 8_000,
        costOrOtherBasis: 10_000,
        rentalId: "oak-duplex",
      } satisfies BusinessPropertySaleFactValue),
      fact("other", makeBusinessPropertySaleFactKey("other-land"), {
        description: "Other land parcel",
        kind: "land",
        dateAcquired: "2020-01-10",
        dateSold: "2025-06-15",
        grossSalesPrice: 7_000,
        costOrOtherBasis: 10_000,
        businessId: NO_BUSINESS,
      } satisfies BusinessPropertySaleFactValue),
      business("loss-a", "Loss A", 0, 20_000),
    ];
    const run = evaluate(facts);
    expect(run.files(FORM_C)).toBe(true);
    // Rental is row A (rentals before Schedule C businesses).
    expect(run.value(`${FORM_C}.0.line.1_col_a_qbi_a`)).toBeUndefined();
    expect(run.reason(`${FORM_C}.0.line.1_col_a_qbi_a`)).toBeDefined();
    for (const line of [
      "0.line.2_prior_year_carryforward",
      "0.line.3_total_losses",
      "0.line.4_total_income",
      "0.line.5_losses_netted",
      "0.line.6_net_loss_carryforward",
      "0.line.1_col_b_loss_netting_a",
      "0.line.1_col_c_adjusted_qbi_a",
    ]) {
      expect(run.value(`${FORM_C}.${line}`), line).toBeUndefined();
      expect(run.reason(`${FORM_C}.${line}`), line).toBeDefined();
    }
  });
});

describe("8995-a-schedule-c-F5 (locking): K-1 allowed priorYearQbiLoss feeds Schedule C line 2", () => {
  it("combines a Schedule C loss and a K-1's priorYearQbiLoss on line 3 and carries the remainder to line 6", () => {
    const k1Key = makeSCorporationK1FactKey("prior-loss-scorp");
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      highW2(300_000),
      business("loss-a", "Loss A", 0, 10_000),
      business("gain-b", "Gain B", 20_000, 0),
      fact("k1", k1Key, {
        form: "1120-S",
        entityName: "Prior Loss Corp",
        entityEin: "44-4444444",
        finalK1: false,
        amendedK1: false,
        allocationPercent: 100,
        sharesAtStart: 100,
        sharesAtEnd: 100,
        boxes: [
          { box: "1", amount: 50_000 },
          { box: "17", code: "V" },
        ],
        section199A: {
          businessName: "Prior Loss Corp",
          qualifiedBusinessIncome: 0,
          w2Wages: 0,
          qualifiedPropertyUbia: 0,
          specifiedService: false,
        },
      } satisfies SCorporationK1FactValue),
      fact("k1", makeK1HoldingFactKey("prior-loss-scorp"), {
        owner: "taxpayer",
        materiallyParticipated: true,
        allInvestmentAtRisk: true,
        stockBasisAtStart: 0,
        stockAcquiredAs: "purchased",
        carriedLosses: { basis: { ordinaryBusinessLoss: 40_000 } },
        carriedQualifiedBusinessLoss: 40_000,
      }),
    ];
    const run = evaluate(facts);
    expect(run.files(FORM_C)).toBe(true);
    expect(run.value(`${FORM_C}.0.line.2_prior_year_carryforward`)).toBe(40_000);
    // Line 3 = $10,000 loss from A + $40,000 line 2 = $50,000.
    expect(run.value(`${FORM_C}.0.line.3_total_losses`)).toBe(50_000);
    const line4 = run.value(`${FORM_C}.0.line.4_total_income`) as number;
    expect(line4).toBeGreaterThan(0);
    expect(line4).toBeLessThanOrEqual(20_000);
    expect(run.value(`${FORM_C}.0.line.5_losses_netted`)).toBe(line4);
    expect(run.value(`${FORM_C}.0.line.1_col_c_adjusted_qbi_b`)).toBe(0);
    expect(run.value(`${FORM_C}.0.line.6_net_loss_carryforward`)).toBe(50_000 - line4);
  });
});

describe("8995-a-schedule-c-F7: four or more Part I businesses supported across Schedule C copies", () => {
  it("nets losses across all four non-SSTB businesses on Schedule C and feeds Form 8995-A line 16", () => {
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      highW2(300_000),
      business("biz-1", "Business 1", 0, 30_000),
      business("biz-2", "Business 2", 60_000, 0),
      business("biz-3", "Business 3", 60_000, 0),
      business("biz-4", "Business 4", 60_000, 0),
    ];
    const run = evaluate(facts);
    expect(run.files(FORM_C)).toBe(true);
    expect(run.value(`${FORM_C}.0.line.3_total_losses`)).toBe(30_000);
    // Each of the three profitable businesses nets 1/3 of the $30,000 loss.
    const line4 = run.value(`${FORM_C}.0.line.4_total_income`) as number;
    expect(line4).toBeGreaterThan(150_000);
    expect(run.value(`${FORM_C}.0.line.5_losses_netted`)).toBe(30_000);
    expect(run.value(`${FORM_C}.0.line.6_net_loss_carryforward`)).toBe(0);
    expect(run.value(`${FORM_C}.0.line.1_col_b_loss_netting_b`)).toBe(10_000);
    expect(run.value("form-8995-a.0.line.16")).toBeGreaterThan(0);
  });

  it("handles loss netting when the 4th business is an SSTB in the phase-in range", () => {
    // Single phase-in range: $197,300 to $247,300. Total income ~$235k -> taxable ~$220k (in range).
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      highW2(175_000),
      business("biz-1", "Business 1", 0, 30_000),
      business("biz-2", "Business 2", 30_000, 0),
      business("biz-3", "Business 3", 30_000, 0),
      business("biz-4", "Business 4 SSTB", 30_000, 0, { specifiedService: true }),
    ];
    const run = evaluate(facts);
    expect(run.files(FORM_C)).toBe(true);
    expect(run.value(`${FORM_C}.0.line.3_total_losses`)).toBe(30_000);
    expect(run.value(`${FORM_C}.0.line.5_losses_netted`)).toBe(30_000);
    expect(run.value(`${FORM_C}.0.line.6_net_loss_carryforward`)).toBe(0);
    expect(run.value("form-8995-a.0.line.16")).toBeGreaterThan(0);
  });

  it("does not file Schedule C when four businesses all have positive QBI and no carryforward", () => {
    const facts: TaxFactRow[] = [
      ...baseIdentity(),
      highW2(300_000),
      business("biz-1", "Business 1", 40_000, 0),
      business("biz-2", "Business 2", 40_000, 0),
      business("biz-3", "Business 3", 40_000, 0),
      business("biz-4", "Business 4", 40_000, 0),
    ];
    const run = evaluate(facts);
    expect(run.files(FORM_C)).toBe(false);
  });
});
