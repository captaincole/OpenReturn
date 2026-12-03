/*
 * Source: 2025 Schedule CA (540) instructions, lines 3, 5 and 6: the
 * adjustments "generally are necessary because of the difference between
 * California and federal law relating to depreciation methods, special
 * credits, and accelerated write-offs"
 * (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01,
 * ::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01,
 * ::line-6-farm-income-or-loss::b01), and FTB 3885A line 8a/8b: federal more
 * is column C, California more is column B (ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01).
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeFarmFactKey,
  makeRentalFactKey,
  makeSmallEmployerPlanFactKey,
  RENTAL_KEYS,
  type BusinessFactValue,
  type FarmFactValue,
  type RentalFactValue,
} from "../../../../../src/facts/index.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { jisao, run, stated, withFacts } from "./helpers.js";

/* A consultancy that deducts $10,000 of depreciation on line 13 with no Form 4562 answers. */
const consulting = (californiaDepreciation?: number): BusinessFactValue => ({
  owner: "taxpayer",
  activity: "Data consulting",
  code: "541690",
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 60000,
  expenses: { depreciation: 10000, supplies: 2000 },
  californiaDepreciation,
});

/* A rental house with $6,000 on line 18. */
const house = (californiaDepreciation?: number): RentalFactValue => ({
  propertyType: "single_family",
  address: { street: "12 Linden St", city: "Oakland", state: "CA", zip: "94607" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 24000,
  owner: "taxpayer",
  activeParticipation: true,
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  qualifiedBusiness: false,
  tradeOrBusiness: true,
  expenses: { taxes: 3000, depreciationOrDepletion: 6000 },
  californiaDepreciation,
});

/* A farm with $5,000 on line 14. */
const farm = (californiaDepreciation?: number): FarmFactValue => ({
  owner: "taxpayer",
  activity: "Walnuts",
  code: "111330",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: false,
  productSales: 50000,
  expenses: { depreciation: 5000, supplies: 2000 },
  newDepreciableProperty: false,
  californiaDepreciation,
});

const BUSINESS = makeBusinessFactKey("consulting");
const RENTAL = makeRentalFactKey("linden");
const FARM = makeFarmFactKey("walnuts");

/* A rental's other answers: not a real estate professional, no 1099s, no California carryover. */
const RENTAL_ANSWERS = [
  stated(RENTAL_KEYS.realEstateProfessional, false, "rental"),
  stated(RENTAL_KEYS.paymentsRequire1099, false, "rental"),
  stated("ca_passive.prior_year_unallowed_loss.linden", 0, "rental"),
];

const withActivity = (key: string, value: unknown, category: string) =>
  withFacts(jisao.facts, [
    stated(key, value, category),
    ...(category === "rental" ? RENTAL_ANSWERS : []),
  ]);

const missing = (facts: ReturnType<typeof withActivity>) =>
  evaluateScenario({
    filing: { id: "t", taxYear: jisao.taxYear },
    facts,
    decisions: jisao.decisions,
  }).filingInfo.missingInputs?.["schedule-ca"] ?? [];

describe("Schedule CA line 3: a business's stated depreciation", () => {
  it("adds federal less California in column C: $10,000 federal, $2,000 California, $8,000", () => {
    const { value } = run(withActivity(BUSINESS, consulting(2000), "self_employment"));
    expect(value("schedule-ca.0.line.b3_additions")).toBe(8000);
    expect(value("schedule-ca.0.line.b3_subtractions")).toBeUndefined();
  });

  it("waits for California's amount and asks for it", () => {
    const facts = withActivity(BUSINESS, consulting(), "self_employment");
    expect(run(facts).value("schedule-ca.0.line.b3_additions")).toBeUndefined();
    expect(missing(facts)).toContain(BUSINESS);
  });

  it("prints nothing when California's amount is the same", () => {
    const facts = withActivity(BUSINESS, consulting(10000), "self_employment");
    expect(run(facts).value("schedule-ca.0.line.b3_additions")).toBeUndefined();
    expect(missing(facts)).not.toContain(BUSINESS);
  });
});

describe("Schedule CA line 5: a rental's stated depreciation", () => {
  it("adds federal less California in column C: $6,000 federal, $4,500 California, $1,500", () => {
    const { value } = run(withActivity(RENTAL, house(4500), "rental"));
    expect(value("schedule-ca.0.line.b5_additions")).toBe(1500);
  });

  it("waits for California's amount and asks for it", () => {
    const facts = withActivity(RENTAL, house(), "rental");
    expect(missing(facts)).toContain(RENTAL);
  });
});

describe("Schedule CA line 6: a farm's stated depreciation", () => {
  it("subtracts California more in column B: $5,000 federal, $5,600 California, $600", () => {
    const { value } = run(withActivity(FARM, farm(5600), "self_employment"));
    expect(value("schedule-ca.0.line.b6_subtractions")).toBe(600);
    expect(value("schedule-ca.0.line.b6_additions")).toBeUndefined();
  });

  it("waits for California's amount and asks for it, not a gap", () => {
    const facts = withActivity(FARM, farm(), "self_employment");
    const { gap, value } = run(facts);
    expect(gap("schedule-ca.0.line.b6_subtractions")).toBe(false);
    expect(value("schedule-ca.0.line.b6_subtractions")).toBeUndefined();
    expect(missing(facts)).toContain(FARM);
  });
});

/*
 * schedule-ca-F28: the federal Form 8881 credit takes its amount off the
 * farm's deduction (usc-26-2025::sec::s45e::e-2). California does not apply
 * federal credits (ca-rtc-2025::sec::s17024.5::b-9), and line 6 adjusts for
 * "special credits" (ca-540-sched-ca-inst-2025::sec::line-6-farm-income-or-loss::b01):
 * column B gives the reduction back.
 */
describe("Schedule CA line 6: a farm's Form 8881 startup credit", () => {
  const plan = stated(
    makeSmallEmployerPlanFactKey("walnut-401k"),
    {
      name: "Walnut Farm 401(k)",
      activityKey: FARM,
      startupCosts: {
        creditYear: 1,
        employeesBeforeFirstCreditYear: 10,
        qualifiedCosts: 6000,
        eligibleNonHighlyCompensated: 10,
        deductedOn: "supplies",
      },
    },
    "self_employment",
  );
  const walnuts = { ...farm(5000), expenses: { depreciation: 5000, supplies: 8000 } };

  it("$2,500 off supplies federally (10 employees at $250): column B gives the $2,500 back", () => {
    const { value } = run(withFacts(withActivity(FARM, walnuts, "self_employment"), [plan]));
    expect(value("schedule-ca.0.line.b6_subtractions")).toBe(2500);
  });

  it("no plan: nothing on column B", () => {
    const { value } = run(withActivity(FARM, walnuts, "self_employment"));
    expect(value("schedule-ca.0.line.b6_subtractions")).toBeUndefined();
  });
});
