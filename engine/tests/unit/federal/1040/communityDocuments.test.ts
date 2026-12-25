/*
 * Form 8958 pp. 3–4, "Community or Separate Income" and "How To Complete Form
 * 8958". The Texas sample with both wages stated, then one source at a time.
 * The Form 1040 instructions round the line, not the underlying documents.
 */
import { describe, expect, it } from "vitest";
import {
  CAPITAL_LOSS_CARRYOVER_KEYS,
  COMMUNITY_PROPERTY_KEYS,
  isTradeFactKey,
  makeCommunityPropertyItemFactKey,
  makeDividendFactKey,
  makeGovernmentPaymentsFactKey,
  makeInterestFactKey,
  makeRentalFactKey,
  makeRetirementDistributionFactKey,
  makeSocialSecurityFactKey,
  RENTAL_KEYS,
  SPOUSE_KEYS,
  STATE_REFUND_KEYS,
  type CommunityPropertyItemFactValue as Item,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { careaneScenario as base } from "../../../scenarios/synthetic/careane/index.js";

function fact(key: string, value: unknown, category = "other"): TaxFactRow {
  return { ...base.facts[0]!, id: `f-${key}`, key, category, value, sourceNote: "Synthetic" };
}

function item(line: Item["line"], amount: number, extra: Partial<Item> = {}) {
  const description = `${line}-${extra.owner ?? "taxpayer"}`;
  return fact(makeCommunityPropertyItemFactKey(description), {
    line,
    description,
    amount,
    basis: "separate",
    owner: "taxpayer",
    ...extra,
  });
}

const pay = [
  ...base.facts.filter((row) => ["identity", "filing_status", "wages"].includes(row.category)),
  fact(COMMUNITY_PROPERTY_KEYS.splitsIncome, true),
  fact(COMMUNITY_PROPERTY_KEYS.domicileState, "TX"),
  item("wages", 72000, { basis: "community", federalWithholding: 19000 }),
  item("wages", 40000, { basis: "community", owner: "spouse", federalWithholding: 8000 }),
];

function run(extra: TaxFactRow[], fileScheduleE = false) {
  const decisions = base.decisions.filter(
    (row) => row.decisionKey !== "decisions.scope.has_reportable_sales",
  );
  if (fileScheduleE)
    decisions.push({
      ...base.decisions[0]!,
      decisionKey: "decisions.scope.must_file_schedule_e",
      decision: true,
    });
  const result = evaluateScenario({
    filing: { id: "community-documents", taxYear: base.taxYear },
    facts: [...pay, ...extra],
    decisions,
    authEmail: null,
  });
  const field = (line: string) =>
    result.forms
      .get("form-1040")
      ?.fields.find((entry) => entry.fieldId === `form-1040.line.${line}`)?.result;
  const value = (line: string) => {
    const found = field(line);
    return found?.ok ? found.value : undefined;
  };
  return { value, field, result };
}

const investment = (key: string, boxes: object) =>
  fact(key, { payerName: "Test fund", ...boxes }, "investment_income");
const interest = (amount: number, name = "bank") =>
  investment(makeInterestFactKey(name), { box1: amount });
const pension = (amount: number, withholding = 0) =>
  fact(
    makeRetirementDistributionFactKey("plan", "seven"),
    {
      payerName: "Test plan",
      owner: "taxpayer",
      box1: amount,
      box2a: amount,
      box4: withholding,
      box7: "7",
      box7IraSepSimple: false,
    },
    "retirement",
  );
const sale = base.facts.find((row) => isTradeFactKey(row.key))!;
const business = base.facts.find((row) => row.category === "self_employment")!;
const books = (grossReceipts: number) =>
  fact(business.key, { ...(business.value as object), grossReceipts }, business.category);
const stateRefund = (amount: number) =>
  fact(makeGovernmentPaymentsFactKey("state", "refund"), { payerName: "State", box2: amount });
const refund = STATE_REFUND_KEYS;
const property = "rents_royalties_partnerships_estates_trusts";

function rental(rentsReceived: number, repairs = 500) {
  const value: RentalFactValue = {
    propertyType: "single_family",
    owner: "taxpayer",
    address: { street: "1 Test St", city: "Austin", state: "TX", zip: "78701" },
    fairRentalDays: 180,
    personalUseDays: 0,
    rentsReceived,
    expenses: { repairs },
    activeParticipation: false,
    materiallyParticipated: false,
    allInvestmentAtRisk: true,
    priorYearUnallowedLoss: 0,
    qualifiedBusiness: false,
    tradeOrBusiness: false,
  };
  return [
    fact(makeRentalFactKey("rent"), value, "rental"),
    fact(RENTAL_KEYS.paymentsRequire1099, false, "rental"),
    fact(RENTAL_KEYS.realEstateProfessional, false, "rental"),
    fact(SPOUSE_KEYS.livedApartAllYear, false, "filing_status"),
  ];
}

interface Source {
  name: string;
  line: string;
  dollars: number;
  papers: TaxFactRow[];
  stated: (amount: number) => TaxFactRow;
}

const sources: Source[] = [
  {
    name: "interest",
    line: "2b",
    dollars: 1200,
    papers: [interest(1200.4)],
    stated: (amount) => item("interest", amount),
  },
  {
    name: "dividends",
    line: "3b",
    dollars: 2000,
    papers: [investment(makeDividendFactKey("stock"), { box1a: 2000.4 })],
    stated: (amount) => item("dividends", amount),
  },
  {
    name: "pension",
    line: "5b",
    dollars: 12000,
    papers: [pension(12000.4)],
    stated: (amount) => item("pension", amount),
  },
  {
    name: "social security",
    line: "6a",
    dollars: 900,
    papers: [
      fact(makeSocialSecurityFactKey("ssa"), { payerName: "SSA", box5: 900.4 }, "retirement"),
      fact(SPOUSE_KEYS.livedApartAllYear, false, "filing_status"),
    ],
    stated: (amount) => item("other", amount, { kind: "social_security" }),
  },
  {
    name: "capital gain",
    line: "7a",
    dollars: 5000,
    papers: [fact(sale.key, { ...(sale.value as object), proceeds: 15000.4 }, sale.category)],
    stated: (amount) => item("capital_gain_or_loss", amount),
  },
  {
    name: "state income tax refund",
    line: "8",
    dollars: 100,
    papers: [
      stateRefund(100.4),
      fact(refund.deductedIncomeTaxes2024, true),
      fact(refund.pub525Case, false),
      fact(refund.scheduleALine5d2024, 4000),
      fact(refund.scheduleALine5e2024, 4000),
      fact(refund.scheduleALine17_2024, 20000),
      fact(refund.filingStatus2024, "single"),
      fact(refund.boxesChecked2024, 0),
    ],
    stated: (amount) => item("state_income_tax_refund", amount),
  },
  {
    name: "self-employment income",
    line: "8",
    dollars: 30000,
    papers: [books(36000.4)],
    stated: (amount) => item("self_employment_income", amount),
  },
  {
    name: "royalties",
    line: "8",
    dollars: 3000,
    papers: [
      fact(
        makeRentalFactKey("royalty"),
        {
          owner: "taxpayer",
          propertyType: "royalties",
          royaltiesReceived: 3000.4,
          royaltyActivity: "portfolio",
          allInvestmentAtRisk: true,
          qualifiedBusiness: false,
          tradeOrBusiness: false,
        },
        "rental",
      ),
      fact(RENTAL_KEYS.paymentsRequire1099, false, "rental"),
    ],
    stated: (amount) => item(property, amount),
  },
  {
    name: "rents",
    line: "8",
    dollars: 3000,
    papers: rental(3500.4),
    stated: (amount) => item(property, amount),
  },
  {
    name: "withholding",
    line: "25b",
    dollars: 200,
    papers: [pension(12000, 200.4)],
    stated: (amount) => item("pension", 12000, { federalWithholding: amount }),
  },
];

describe.each(sources)("Form 8958 $name", ({ line, name, dollars, papers, stated }) => {
  it.each([0.4, 0])("accepts the statement with %s fractional dollars", (fraction) => {
    expect(run([...papers, stated(dollars + fraction)]).value(line)).toBe(dollars);
  });

  it("rejects a missing cent on a cents statement", () => {
    expect(run([...papers, stated(dollars + 0.39)]).field(line)).toMatchObject({
      unsupported: true,
    });
  });

  it("names the missing source and holds the total", () => {
    const missing = run([stated(dollars)]);
    expect(missing.field(line)).toMatchObject({
      unsupported: true,
      reason: expect.stringMatching(new RegExp(`Form 8958.*${name}.*missing`, "i")),
    });
    expect(missing.value(line === "25b" ? "25d" : "24")).toBeUndefined();
  });
});

describe("matching the filer's own sources", () => {
  it("keeps the half-dollar boundary inclusive and prints the document total", () => {
    const check = (amount: number) => run([interest(amount), item("interest", 1200)]);
    expect(check(1200.5).value("2b")).toBe(1201);
    expect(check(1199.5).value("2b")).toBe(1200);
    expect(check(1200.51).field("2b")).toMatchObject({ unsupported: true });
    expect(check(1199.49).field("2b")).toMatchObject({ unsupported: true });
  });

  it("gives no rounding allowance for the spouse's whole dollars or two cent amounts totaling $201", () => {
    const statements = [
      item("interest", 100.5),
      fact(makeCommunityPropertyItemFactKey("second"), {
        ...(item("interest", 100.5).value as Item),
        description: "Second",
      }),
      item("interest", 200, { owner: "spouse" }),
    ];
    expect(run([...statements, interest(201.01)]).field("2b")).toMatchObject({ unsupported: true });
  });

  it("checks whole dollars per statement and cannot hide a missing paper under the rounding allowance", () => {
    const stated = [
      item("interest", 101),
      fact(makeCommunityPropertyItemFactKey("second"), {
        ...(item("interest", 101).value as Item),
        description: "Second",
      }),
    ];
    const two = (amount: number) => run([...stated, interest(100.5), interest(amount, "second")]);
    expect(two(100.5).value("2b")).toBe(201);
    expect(two(100.49).field("2b")).toMatchObject({ unsupported: true });
    expect(run([item("interest", 0.01)]).field("2b")).toMatchObject({ unsupported: true });
  });

  it("does not spend a whole-dollar payer's allowance on a second payer reported to the cent", () => {
    const papers = [interest(100.4), interest(200.4, "second")];
    const check = (amount: number) =>
      run([
        ...papers,
        item("interest", amount),
        fact(makeCommunityPropertyItemFactKey("second"), {
          ...(item("interest", 100).value as Item),
          description: "First",
        }),
      ]);
    expect(check(200.4).value("2b")).toBe(301);
    expect(check(200.39).field("2b")).toMatchObject({ unsupported: true });
  });

  it("checks both sides of a loss to half a dollar before applying the loss limit", () => {
    const check = (proceeds: number) =>
      run([
        fact(sale.key, { ...(sale.value as object), proceeds }, sale.category),
        item("capital_gain_or_loss", -5000),
      ]);
    expect(check(5000.5).value("7a")).toBe(-1500);
    expect(check(4999.5).value("7a")).toBe(-1500);
    expect(check(5000.51).field("7a")).toMatchObject({ unsupported: true });
    expect(check(4999.49).field("7a")).toMatchObject({ unsupported: true });
  });

  it("accepts a stated whole-dollar zero for 40 cents, but not 51 cents", () => {
    const zero = item("interest", 0);
    expect(run([interest(0.4)]).field("2b")).toMatchObject({ unsupported: true });
    expect(run([interest(0.4), item("interest", 0.39)]).field("2b")).toMatchObject({
      unsupported: true,
    });
    expect(run([zero, interest(0.4)]).value("2b")).toBe(0);
    expect(run([zero, interest(0.51)]).field("2b")).toMatchObject({ unsupported: true });
  });

  it("distinguishes zero stated withholding from an omitted amount on line 25b", () => {
    const zero = item("pension", 12000, { federalWithholding: 0 });
    const check = (amount: number) => run([pension(12000, amount), zero]);
    expect(run([pension(12000, 0.4), item("pension", 12000)]).field("25b")).toMatchObject({
      unsupported: true,
    });
    expect(check(0.4).value("25b")).toBe(0);
    expect(check(0.5).value("25b")).toBe(1);
    expect(check(0.51).field("25b")).toMatchObject({ unsupported: true });
  });

  it("checks net income after direct purchases including their cents", () => {
    // $36,000 sales - $100.40 purchases - $6,000 expenses = $29,899.60.
    const store = fact(
      business.key,
      {
        ...(business.value as object),
        sellsGoods: true,
        costOfGoodsSold: {
          inventoryMethods: ["cost"],
          inventoryChange: false,
          beginningInventory: 0,
          endingInventory: 0,
          purchases: 100.4,
        },
      },
      business.category,
    );
    expect(run([store, item("self_employment_income", 29899.6)]).value("8")).toBe(29900);
  });

  it("keeps cents from expenses in a business profit and a net rent", () => {
    const net = fact(
      business.key,
      {
        ...(business.value as object),
        expenses: { supplies: 5999.6 },
      },
      business.category,
    );
    expect(run([net, item("self_employment_income", 30000.4)]).value("8")).toBe(30000);
    expect(run([...rental(3500, 499.6), item(property, 3000.4)]).value("8")).toBe(3000);
  });

  it("does not silently omit balanced community interest when no account is on file", () => {
    const items = [
      item("interest", 5000, { basis: "community" }),
      item("interest", 5000, { basis: "community", owner: "spouse" }),
    ];
    // 2025 MFS tax table: $56,000 less $15,750, then add $5,000 of interest.
    expect(run([]).value("24")).toBe(4595);
    expect(run(items).field("2b")).toMatchObject({ unsupported: true });
    expect(run([...items, interest(5000)]).value("24")).toBe(5195);
  });

  it("needs no paper for a spouse's separate account or a stated zero", () => {
    const other = item("interest", 5000, { owner: "spouse" });
    expect(run([other, item("interest", 0)]).value("24")).toBe(4595);
  });

  it.each(Object.values(CAPITAL_LOSS_CARRYOVER_KEYS))("leaves %s out of the sale check", (key) => {
    const loss = fact(key, 2000, "capital_gains");
    const check = (amount: number) => run([sale, loss, item("capital_gain_or_loss", amount)]);
    expect(check(5000).value("7a")).toBe(3000);
    expect(check(3000).field("7a")).toMatchObject({ unsupported: true });
    expect(run([loss]).value("7a")).toBe(-1500);
    expect(run([loss, item("capital_gain_or_loss", 5000)]).field("7a")).toMatchObject({
      unsupported: true,
    });
  });

  it("requires the royalty record even with a matching business on Schedule 1", () => {
    const statements = [books(36000), item("self_employment_income", 30000), item(property, 3000)];
    expect(run(statements).field("8")).toMatchObject({
      unsupported: true,
      reason: expect.stringMatching(/royalties.*missing/i),
    });
  });

  it("checks the business and the refund independently beside a matched rental", () => {
    const papers = [...rental(3500), item(property, 3000)];
    const withoutBooks = run([...papers, item("self_employment_income", 30000)]);
    expect(withoutBooks.field("8")).toMatchObject({
      unsupported: true,
      reason: expect.stringMatching(/self-employment.*missing/i),
    });
    const withoutRefund = run([...papers, item("state_income_tax_refund", 100)]);
    expect(withoutRefund.field("8")).toMatchObject({
      unsupported: true,
      reason: expect.stringMatching(/refund.*missing/i),
    });
  });

  it("keeps a documented nontaxable refund out of taxable income", () => {
    const documented = run([
      stateRefund(100),
      fact(refund.deductedIncomeTaxes2024, false),
      item("state_income_tax_refund", 100),
    ]);
    expect(documented.value("24")).toBe(4595);
  });

  it("does not clear a missing royalty with a Schedule E filing flag or an unrelated suspended loss", () => {
    const claim = item(property, 3000);
    expect(run([claim], true).field("8")).toMatchObject({ unsupported: true });
    expect(run([...rental(3000, 3500), claim]).field("8")).toMatchObject({ unsupported: true });
  });

  it("does not require a second rental record when Form 8582 suspends the loss", () => {
    const documented = run([...rental(3000, 3500), item(property, -500)]);
    const fields = documented.result.forms.get("schedule-e")?.fields;
    const line = (name: string) =>
      fields?.find((entry) => entry.fieldId === `schedule-e.0.line.${name}`)?.result;
    expect(line("21_income_or_loss_a")).toMatchObject({ value: -500 });
    expect(line("26_total_income_or_loss")).toMatchObject({ value: 0 });
    expect(documented.value("24")).toBe(4595);
  });

  it.each([100, 100.4])(
    "keeps unemployment unsupported with an unclassified item of %s",
    (amount) => {
      const check = run([
        fact(makeGovernmentPaymentsFactKey("state", "ui"), { payerName: "State", box1: 100.4 }),
        item("other", amount),
      ]);
      expect(check.field("8")).toMatchObject({ unsupported: true });
    },
  );
});
