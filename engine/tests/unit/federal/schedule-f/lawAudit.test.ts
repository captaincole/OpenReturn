/*
 * Law audit Class 1 fixes and guards for Schedule F:
 * - schedule-f-F1: Form 1099-G boxes 7 and 9 (agriculture payments and market gain)
 * - schedule-f-F2: Form 1099-MISC box 9 (crop insurance proceeds)
 * - schedule-f-F9: Accrual Form 4136 credit gap propagates from line 43 to lines 44, 50, 9, 12, 33, 34, and downstream
 * - schedule-f-F11: Line 12 aggregates gross income from farming across farms (and gaps on shared limit with multiple farms/4835/K-1)
 * - schedule-f-F12: Form 4562 guard fires whenever newDepreciableProperty is true (even when depreciation is 0/absent) and waits on otherExpenses
 * - schedule-f-F13: Section 163(j) business interest limit holds/gaps farm lines 21a, 21b, 33, 34 and triggers Form 8990 on farm-only returns
 * - schedule-f-F20: Profit-year farm with box 36b and larger disposition loss keeps line 34 profit and files Form 6198
 */

import { describe, expect, it } from "vitest";
import { evaluateForm } from "../../../../src/engine.js";
import {
  BUSINESS_INTEREST_LIMIT_KEY,
  makeFarmFactKey,
  makeFarmRentalFactKey,
  makeFuelTaxActivityFactKey,
  makeGovernmentPaymentsFactKey,
  makeMiscIncomeFactKey,
  makePartnershipK1FactKey,
  type BusinessInterestLimitFactValue,
  type FarmFactValue,
  type FarmRentalFactValue,
  type FuelTaxActivityFactValue,
  type GovernmentPaymentsFactValue,
  type K1FactValue,
  type MiscIncomeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form4562Figures } from "../../../../src/federal/4562/lines.js";
import { resolve4562Info } from "../../../../src/federal/4562/resolveInfo.js";
import { resolve8990Info } from "../../../../src/federal/8990/resolveInfo.js";
import { farmNeedsForm6198 } from "../../../../src/federal/schedule-f/atRisk.js";
import { netFarmProfit } from "../../../../src/federal/schedule-f/lines.js";
import { resolveScheduleFInfo } from "../../../../src/federal/schedule-f/resolveInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { catalog as bundledCatalog } from "../../../../src/registry.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { FARM_ID } from "../../../scenarios/synthetic/daise/facts.js";
import { daiseScenario as daise } from "../../../scenarios/synthetic/daise/index.js";
import { edarraScenario as edarra } from "../../../scenarios/synthetic/edarra/index.js";

const FARM_KEY = makeFarmFactKey(FARM_ID);
const NURSERY_KEY = makeFarmFactKey("oak-knoll-nursery");

const row = (key: string, value: unknown, category: string): TaxFactRow => ({
  ...daise.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = daise.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-f-law-audit", taxYear: 2025 },
    facts,
    decisions,
  });
  const field = (fieldId: string) =>
    result.forms.get(fieldId.split(".")[0])?.fields.find((entry) => entry.fieldId === fieldId)
      ?.result;
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const reason = (fieldId: string) => {
    const found = field(fieldId) as { unsupported?: boolean; reason?: string } | undefined;
    return found?.unsupported ? found.reason : undefined;
  };
  const files = (formId: string) => result.forms.get(formId)?.mustFile;
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  const copyField = (copyIndex: number, fieldId: string) => {
    const copyCtx = {
      ...result.ctx,
      filingInfo: { ...result.filingInfo, scheduleFCopyIndex: copyIndex },
    };
    const copy = evaluateForm("schedule-f", copyCtx, bundledCatalog);
    return copy.fields.find((entry) => entry.fieldId === fieldId)?.result;
  };
  return { result, field, value, reason, files, missing, copyField };
}

const withoutFarm = (facts: TaxFactRow[]) => facts.filter((fact) => !fact.key.startsWith("farm."));

const plainFarm = (fields: Partial<FarmFactValue> = {}): FarmFactValue => ({
  activity: "Wheat",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: false,
  newDepreciableProperty: false,
  ...fields,
});

describe("schedule-f-F1: Form 1099-G boxes 7 and 9", () => {
  const govKey = makeGovernmentPaymentsFactKey("usda", "ag-1");

  it("leaves Schedule F open and lists unsettled 1099-G with box 7 or box 9", () => {
    const gov: GovernmentPaymentsFactValue = {
      payerName: "USDA FSA",
      box7: 5000,
      box9: 1200,
    };
    const info = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [{ key: govKey, category: "other", value: gov }],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(info.mustFile?.["schedule-f"]?.value).toBeUndefined();
    expect(info.missingInputs?.["schedule-f"]).toContain(govKey);
  });

  it("asks for the linked farm when agriculturalProgramPayments/marketGain is missing or below 1099-G totals", () => {
    const gov: GovernmentPaymentsFactValue = {
      payerName: "USDA FSA",
      box7: 5000,
      box9: 1200,
      farmId: "west",
    };
    const westKey = makeFarmFactKey("west");

    const missingBoth = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [
          { key: govKey, category: "other", value: gov },
          { key: westKey, category: "self_employment", value: plainFarm({ productSales: 20000 }) },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(missingBoth.mustFile?.["schedule-f"]?.value).toBe(true);
    expect(missingBoth.missingInputs?.["schedule-f"]).toContain(westKey);
    expect(missingBoth.missingInputs?.["schedule-f"]).not.toContain(govKey);

    const underReported = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [
          { key: govKey, category: "other", value: gov },
          {
            key: westKey,
            category: "self_employment",
            value: plainFarm({
              agriculturalProgramPayments: 5000,
              marketGain: 1200,
              cccLoanElection: false,
            }),
          },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(underReported.missingInputs?.["schedule-f"]).toContain(westKey);

    const complete = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [
          { key: govKey, category: "other", value: gov },
          {
            key: westKey,
            category: "self_employment",
            value: plainFarm({
              agriculturalProgramPayments: 6200,
              marketGain: 1200,
              cccLoanElection: false,
            }),
          },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(complete.missingInputs?.["schedule-f"]).toEqual([]);
  });

  it("accepts box 7 disaster payments reported on line 6a (cropInsurance)", () => {
    const gov: GovernmentPaymentsFactValue = {
      payerName: "USDA FSA",
      box7: 5000,
      farmId: "west",
    };
    const westKey = makeFarmFactKey("west");
    const info = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [
          { key: govKey, category: "other", value: gov },
          { key: westKey, category: "self_employment", value: plainFarm({ cropInsurance: 5000 }) },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(info.missingInputs?.["schedule-f"]).toEqual([]);
  });

  it("is settled when linked to an existing Form 4835 farm rental", () => {
    const rentalKey = makeFarmRentalFactKey("north-40");
    const gov: GovernmentPaymentsFactValue = {
      payerName: "USDA FSA",
      box7: 5000,
      farmRentalId: "north-40",
    };
    const rental: FarmRentalFactValue = {
      activelyParticipated: true,
      agriculturalProgramPayments: 5000,
    };
    const info = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [
          { key: govKey, category: "other", value: gov },
          { key: rentalKey, category: "rental", value: rental },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(info.mustFile?.["schedule-f"]?.value).toBe(false);
    expect(info.missingInputs?.["schedule-f"]).toEqual([]);
  });
});

describe("schedule-f-F2: Form 1099-MISC box 9 (crop insurance proceeds)", () => {
  const miscKey = makeMiscIncomeFactKey("crop-insurer");

  it("leaves Schedule F open and lists unsettled 1099-MISC with box 9", () => {
    const misc: MiscIncomeFactValue = { payerName: "AgriInsure", box9: 8000 };
    const info = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [{ key: miscKey, category: "other", value: misc }],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(info.mustFile?.["schedule-f"]?.value).toBeUndefined();
    expect(info.missingInputs?.["schedule-f"]).toContain(miscKey);
  });

  it("asks for the linked farm when cropInsurance is missing or below box 9 total", () => {
    const westKey = makeFarmFactKey("west");
    const misc: MiscIncomeFactValue = {
      payerName: "AgriInsure",
      box9: 8000,
      farmId: "west",
    };

    const below = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [
          { key: miscKey, category: "other", value: misc },
          { key: westKey, category: "self_employment", value: plainFarm({ cropInsurance: 5000 }) },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(below.missingInputs?.["schedule-f"]).toContain(westKey);
    expect(below.missingInputs?.["schedule-f"]).not.toContain(miscKey);

    const complete = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [
          { key: miscKey, category: "other", value: misc },
          { key: westKey, category: "self_employment", value: plainFarm({ cropInsurance: 8000 }) },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(complete.missingInputs?.["schedule-f"]).toEqual([]);
  });

  it("is settled when linked to an existing Form 4835 farm rental", () => {
    const rentalKey = makeFarmRentalFactKey("north-40");
    const misc: MiscIncomeFactValue = {
      payerName: "AgriInsure",
      box9: 8000,
      farmRentalId: "north-40",
    };
    const rental: FarmRentalFactValue = {
      activelyParticipated: true,
      cropInsuranceReceived: 8000,
    };
    const info = resolveScheduleFInfo(
      makeResolverInputs({
        facts: [
          { key: miscKey, category: "other", value: misc },
          { key: rentalKey, category: "rental", value: rental },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(info.mustFile?.["schedule-f"]?.value).toBe(false);
    expect(info.missingInputs?.["schedule-f"]).toEqual([]);
  });
});

describe("schedule-f-F9: accrual Form 4136 credit gap propagates through Schedule F and downstream", () => {
  it("propagates to lines 44, 50, 9, 12, 33, 34, and Schedule 1 line 6", () => {
    const fuel: FuelTaxActivityFactValue = {
      kind: "business",
      businessKey: NURSERY_KEY,
      principalBusinessActivityCode: "111400",
      equipment: { make: "John Deere", model: "5075E", type: "Tractor" },
      claims: [{ line: "1a", gallons: 845, typeOfUse: 1, actualFuelCost: 2600 }],
    };
    const facts = [
      ...edarra.facts.map((fact) =>
        fact.key === NURSERY_KEY
          ? {
              ...fact,
              value: {
                ...(fact.value as FarmFactValue),
                conservation: { expenses: 5000 },
              },
            }
          : fact,
      ),
      row(makeFuelTaxActivityFactKey("nursery"), fuel, "other"),
    ];
    const run = evaluate(facts, edarra.decisions);
    expect(run.reason("schedule-f.1.line.43_other_income_accrual")).toBeDefined();
    expect(run.reason("schedule-f.1.line.44_total_income_accrual")).toBeDefined();
    expect(run.reason("schedule-f.1.line.50_gross_income_accrual")).toBeDefined();
    expect(run.reason("schedule-f.0.line.9_gross_income")).toBeDefined();
    expect(run.reason("schedule-f.0.line.12_conservation_expenses")).toBeDefined();
    expect(run.reason("schedule-f.0.line.33_total_expenses")).toBeDefined();
    expect(run.reason("schedule-f.0.line.34_net_farm_profit_loss")).toBeDefined();
    expect(run.reason("schedule-1.0.line.6")).toBeDefined();
  });
});

describe("schedule-f-F11: return-wide 25% conservation limit across farming activities", () => {
  it("aggregates gross income across multiple Schedule F farms when one farm claims conservation (positive combined)", () => {
    const farm1 = plainFarm({
      activity: "North pasture",
      productSales: 0,
      conservation: { expenses: 10000 },
      allInvestmentAtRisk: true,
    });
    const farm2 = plainFarm({
      activity: "South ranch",
      productSales: 100000,
    });
    const facts = [
      ...withoutFarm(daise.facts),
      row(makeFarmFactKey("north"), farm1, "self_employment"),
      row(makeFarmFactKey("south"), farm2, "self_employment"),
    ];
    const run = evaluate(facts);
    expect(run.copyField(0, "schedule-f.0.line.12_conservation_expenses")).toMatchObject({
      ok: true,
      value: 10000,
    });
    expect(run.value("schedule-1.0.line.6")).toBe(90000);
  });

  it("aggregates negative gross income from another Schedule F farm to tighten the 25% cap", () => {
    const farm1 = plainFarm({
      activity: "Feeder calves",
      purchasedItemSales: 10000,
      purchasedItemBasis: 30000, // -$20,000 gross income
    });
    const farm2 = plainFarm({
      activity: "Grain farm",
      productSales: 100000,
      conservation: { expenses: 25000 },
    });
    const facts = [
      ...withoutFarm(daise.facts),
      row(makeFarmFactKey("calves"), farm1, "self_employment"),
      row(makeFarmFactKey("grain"), farm2, "self_employment"),
    ];
    const run = evaluate(facts);
    // Aggregate gross farming income = -20,000 + 100,000 = 80,000; 25% = 20,000.
    expect(run.copyField(1, "schedule-f.0.line.12_conservation_expenses")).toMatchObject({
      ok: true,
      value: 20000,
    });
  });

  it("allows both farms when combined claims fit within 25% of aggregate gross farming income", () => {
    const farm1 = plainFarm({
      activity: "Farm 1",
      productSales: 20000,
      conservation: { expenses: 8000 },
    });
    const farm2 = plainFarm({
      activity: "Farm 2",
      productSales: 80000,
      conservation: { expenses: 12000 },
    });
    const facts = [
      ...withoutFarm(daise.facts),
      row(makeFarmFactKey("f1"), farm1, "self_employment"),
      row(makeFarmFactKey("f2"), farm2, "self_employment"),
    ];
    const run = evaluate(facts);
    expect(run.copyField(0, "schedule-f.0.line.12_conservation_expenses")).toMatchObject({
      ok: true,
      value: 8000,
    });
    expect(run.copyField(1, "schedule-f.0.line.12_conservation_expenses")).toMatchObject({
      ok: true,
      value: 12000,
    });
  });

  it("emits an unsupported gap on lines 12, 33, and 34 when multiple farms exceed the shared 25% limit", () => {
    const farm1 = plainFarm({
      activity: "Farm 1",
      productSales: 50000,
      conservation: { expenses: 15000 },
    });
    const farm2 = plainFarm({
      activity: "Farm 2",
      productSales: 50000,
      conservation: { expenses: 15000 },
    });
    const facts = [
      ...withoutFarm(daise.facts),
      row(makeFarmFactKey("f1"), farm1, "self_employment"),
      row(makeFarmFactKey("f2"), farm2, "self_employment"),
    ];
    const run = evaluate(facts);
    for (const copyIndex of [0, 1]) {
      for (const id of [
        "schedule-f.0.line.12_conservation_expenses",
        "schedule-f.0.line.33_total_expenses",
        "schedule-f.0.line.34_net_farm_profit_loss",
      ]) {
        const res = run.copyField(copyIndex, id) as { unsupported?: boolean } | undefined;
        expect(res?.unsupported).toBe(true);
      }
    }
  });

  it("emits an unsupported gap when Form 4835 or K-1 farming income is also on the return", () => {
    const farm1 = plainFarm({
      activity: "Farm 1",
      productSales: 100000,
      conservation: { expenses: 5000 },
    });
    const rental: FarmRentalFactValue = {
      activelyParticipated: true,
      productionIncome: 20000,
    };
    const with4835 = evaluate([
      ...withoutFarm(daise.facts),
      row(makeFarmFactKey("f1"), farm1, "self_employment"),
      row(makeFarmRentalFactKey("crop-share"), rental, "rental"),
    ]);
    expect(with4835.reason("schedule-f.0.line.12_conservation_expenses")).toBeDefined();
    expect(with4835.reason("schedule-f.0.line.33_total_expenses")).toBeDefined();
    expect(with4835.reason("schedule-f.0.line.34_net_farm_profit_loss")).toBeDefined();

    const k1: K1FactValue = {
      form: "1065",
      entityName: "Valley Ag LP",
      entityEin: "12-3456789",
      boxes: [{ box: "14", code: "B", amount: 25000 }],
    };
    const withK1 = evaluate([
      ...withoutFarm(daise.facts),
      row(makeFarmFactKey("f1"), farm1, "self_employment"),
      row(makePartnershipK1FactKey("valley-ag"), k1, "k1"),
    ]);
    expect(withK1.reason("schedule-f.0.line.12_conservation_expenses")).toBeDefined();
    expect(withK1.reason("schedule-f.0.line.33_total_expenses")).toBeDefined();
    expect(withK1.reason("schedule-f.0.line.34_net_farm_profit_loss")).toBeDefined();
  });
});

describe("schedule-f-F12: Form 4562 guard without depreciation > 0", () => {
  it("guards line 32 rows, line 33, line 34, and Form 4562 when newDepreciableProperty is true with $0 depreciation", () => {
    const farm = plainFarm({
      productSales: 50000,
      newDepreciableProperty: true,
      otherExpenses: [{ description: "2025 reforestation amortization", amount: 714 }],
      vehicles: [{ businessMiles: 3000, standardMileageRate: true }],
    });
    const facts = [...withoutFarm(daise.facts), row(FARM_KEY, farm, "self_employment")];
    const run = evaluate(facts);
    expect(run.reason("schedule-f.0.line.32a_other_expenses_amount")).toBeDefined();
    expect(run.reason("schedule-f.0.line.33_total_expenses")).toBeDefined();
    expect(run.reason("schedule-f.0.line.34_net_farm_profit_loss")).toBeDefined();

    const info4562 = resolve4562Info(
      makeResolverInputs({
        facts: [{ key: FARM_KEY, category: "self_employment", value: farm }],
        decisions: [],
      }),
    );
    expect(form4562Figures(info4562.form4562Activities![0].depreciation).gap).toBeDefined();
  });

  it("waits and asks for the farm when otherExpenses is non-empty and newDepreciableProperty is unanswered", () => {
    const farm = plainFarm({
      productSales: 50000,
      newDepreciableProperty: undefined,
      otherExpenses: [{ description: "Startup amortization", amount: 1000 }],
    });
    const facts = [...withoutFarm(daise.facts), row(FARM_KEY, farm, "self_employment")];
    const run = evaluate(facts);
    expect(pendingInputs(run.result).pendingFacts).toContain(FARM_KEY);
    expect(run.value("schedule-f.0.line.33_total_expenses")).toBeUndefined();
    expect(run.value("schedule-f.0.line.34_net_farm_profit_loss")).toBeUndefined();
  });
});

describe("schedule-f-F13: section 163(j) business interest limit on farms", () => {
  const bigFarm: FarmFactValue = plainFarm({
    activity: "Commercial ranch",
    productSales: 35_000_000,
    expenses: { feed: 33_000_000, mortgageInterest: 500_000, otherInterest: 100_000 },
  });

  const smallReceiptsFarm: FarmFactValue = plainFarm({
    activity: "Tax shelter ranch",
    productSales: 1_000_000,
    expenses: { feed: 100_000, mortgageInterest: 500_000 },
  });

  const withInterestAnswers = (
    farm: FarmFactValue,
    answers?: BusinessInterestLimitFactValue,
  ): TaxFactRow[] => [
    ...withoutFarm(daise.facts),
    row(FARM_KEY, farm, "self_employment"),
    ...(answers ? [row(BUSINESS_INTEREST_LIMIT_KEY, answers, "other")] : []),
  ];

  it("waits on business_interest_limit and triggers Form 8990 when farm receipts exceed $31M", () => {
    const facts = withInterestAnswers(bigFarm);
    const run = evaluate(facts);
    expect(run.value("schedule-f.0.line.21a_interest_mortgage")).toBeUndefined();
    expect(run.value("schedule-f.0.line.21b_interest_other")).toBeUndefined();
    expect(run.value("schedule-f.0.line.33_total_expenses")).toBeUndefined();
    expect(run.value("schedule-f.0.line.34_net_farm_profit_loss")).toBeUndefined();
    expect(run.missing("schedule-f")).toContain(BUSINESS_INTEREST_LIMIT_KEY);
    expect(run.files("form-8990")).toMatchObject({ ok: true, value: true });
  });

  it("deducts farm interest in full for a small business taxpayer or electing farming business", () => {
    const smallRun = evaluate(
      withInterestAnswers(bigFarm, { taxShelter: false, averageAnnualGrossReceipts: 28_000_000 }),
    );
    expect(smallRun.value("schedule-f.0.line.21a_interest_mortgage")).toBe(500_000);
    expect(smallRun.value("schedule-f.0.line.21b_interest_other")).toBe(100_000);
    expect(smallRun.value("schedule-f.0.line.34_net_farm_profit_loss")).toBe(1_400_000);
    expect(smallRun.files("form-8990")).toMatchObject({ value: false });

    const electingRun = evaluate(
      withInterestAnswers(bigFarm, {
        taxShelter: false,
        averageAnnualGrossReceipts: 35_000_000,
        rentalsAndFarmsOutsideLimit: true,
      }),
    );
    expect(electingRun.value("schedule-f.0.line.21a_interest_mortgage")).toBe(500_000);
    expect(electingRun.value("schedule-f.0.line.34_net_farm_profit_loss")).toBe(1_400_000);
    expect(electingRun.files("form-8990")).toMatchObject({ value: false });

    // The election made for this farm alone (who-must-file::b02), named in the answers.
    const namedRun = evaluate(
      withInterestAnswers(bigFarm, {
        taxShelter: false,
        averageAnnualGrossReceipts: 35_000_000,
        rentalsAndFarmsOutsideLimit: false,
        exceptedBusinessKeys: [FARM_KEY],
      }),
    );
    expect(namedRun.value("schedule-f.0.line.21a_interest_mortgage")).toBe(500_000);
    expect(namedRun.files("form-8990")).toMatchObject({ value: false });
  });

  it("is a gap, never the whole interest, for a farm under the limit with a loss", () => {
    const losing = plainFarm({
      activity: "Losing ranch",
      allInvestmentAtRisk: true,
      productSales: 1_000_000,
      expenses: { feed: 900_000, mortgageInterest: 500_000 },
    });
    const run = evaluate(
      withInterestAnswers(losing, { taxShelter: true, rentalsAndFarmsOutsideLimit: false }),
    );
    expect(run.reason("schedule-f.0.line.21a_interest_mortgage")).toBeDefined();
    expect(run.reason("schedule-f.0.line.34_net_farm_profit_loss")).toBeDefined();
  });

  /*
   * A tax shelter's farm with $400,000 of profit after $500,000 of interest:
   * line 22 is $900,000 less the self-employment tax deduction on the $400,000
   * ($16,275), $883,725; 30% is $265,118, which line 21a takes
   * (irs-1040sf-inst-2025::sec::lines-21a-and-21b::b01: "include only the amount
   * you are allowed to deduct").
   */
  it("deducts on line 21a what Form 8990 allows, and files Form 8990 on a farm-only return", () => {
    const answers: BusinessInterestLimitFactValue = {
      taxShelter: true,
      rentalsAndFarmsOutsideLimit: false,
    };
    const facts = withInterestAnswers(smallReceiptsFarm, answers);
    const run = evaluate(facts);
    expect(run.value("form-8990.0.line.22_adjusted_taxable_income")).toBe(883_725);
    expect(run.value("schedule-f.0.line.21a_interest_mortgage")).toBe(265_118);
    expect(run.value("schedule-f.0.line.33_total_expenses")).toBe(365_118);
    expect(run.value("schedule-f.0.line.34_net_farm_profit_loss")).toBe(634_882);
    expect(run.value("schedule-1.0.line.6")).toBe(634_882);
    expect(run.files("form-8990")).toMatchObject({ ok: true, value: true });

    const info8990 = resolve8990Info(
      makeResolverInputs({
        facts: facts.map(({ key, category, value }) => ({ key, category, value })),
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );
    expect(info8990.mustFile?.["form-8990"]?.value).toBe(true);
  });
});

describe("schedule-f-F20: profit-year farm with box 36b and larger disposition loss", () => {
  it("keeps line 34 profit and Schedule 1 line 6 instead of blanking, while filing Form 6198", () => {
    const farm = plainFarm({
      productSales: 30000,
      expenses: { feed: 20000 }, // $10,000 net farm profit
      allInvestmentAtRisk: false,
      atRisk: { dispositions: { form4797: -15000 } },
    });
    expect(netFarmProfit(farm)).toEqual({ kind: "amount", amount: 10000 });
    expect(farmNeedsForm6198(farm, 10000)).toBe(true);

    const facts = [...withoutFarm(daise.facts), row(FARM_KEY, farm, "self_employment")];
    const run = evaluate(facts);
    expect(run.value("schedule-f.0.line.34_net_farm_profit_loss")).toBe(10000);
    expect(run.value("schedule-1.0.line.6")).toBe(10000);
    expect(run.files("form-6198")).toMatchObject({ ok: true, value: true });
    expect(run.missing("form-6198")).toContain(FARM_KEY);
  });

  it("still reports a recapture gap in a profit year when amount at risk ends below zero", () => {
    const farm = plainFarm({
      productSales: 30000,
      expenses: { feed: 20000 },
      allInvestmentAtRisk: false,
      atRisk: { simplified: { adjustedBasisAtStart: 5000, decreases: 8000 } },
    });
    const result = netFarmProfit(farm);
    expect(result.kind).toBe("gap");
  });

  it("does not file Form 6198 for a profit year with box 36b and no overall Part I loss", () => {
    const farm = plainFarm({
      productSales: 30000,
      expenses: { feed: 20000 },
      allInvestmentAtRisk: false,
    });
    expect(farmNeedsForm6198(farm, 10000)).toBe(false);
    expect(netFarmProfit(farm)).toEqual({ kind: "amount", amount: 10000 });
  });
});
