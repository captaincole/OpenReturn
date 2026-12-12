/*
 * Form 8960 and a trade or business of trading in financial instruments or
 * commodities (8960-F9): section 1411(c)(2)(B) (usc-26-2025::sec::s1411::c-2);
 * irs-8960-inst-2025::sec::line-4b-adjustment-for-net-income-or-loss::b01, ::b02;
 * ::special-rules-for-certain-rental-income::b02; ::line-10-additional-modifications::b01
 * and its Line 10 Worksheet for Traders. And a partnership K-1's net income
 * recharacterized as nonpassive (cfr-26-2025::sec::s1.1411-4::g-6-i,
 * ::s1.1411-5::b-2-i).
 */

import { describe, expect, it } from "vitest";
import type { FormAccessor } from "../../../../src/defineForm.js";
import {
  makeBusinessFactKey,
  makeRentalFactKey,
  makeW2FactKey,
  type K1HoldingFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import {
  nonpassiveK1Adjustments,
  nonpassiveRentalAdjustments,
} from "../../../../src/federal/8960/lines.js";
import {
  tradersLine10,
  tradingProfit,
  type TradingBusiness,
} from "../../../../src/federal/8960/traders.js";
import type { Form8960 } from "../../../../src/federal/8960/types.js";
import type {
  PassThroughEntity,
  PassThroughItem,
} from "../../../../src/federal/passThrough/items.js";
import type { Receipt } from "../../../../src/federal/passThrough/receipts.js";
import type { RentalProperty } from "../../../../src/federal/schedule-e/filingInfo.js";
import type { SelfEmployedPerson } from "../../../../src/federal/schedule-se/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { berelainScenario as base } from "../../../scenarios/synthetic/berelain/index.js";

const trader = (netProfit: number, expenses: number): TradingBusiness => ({
  key: "business.trading",
  owner: "taxpayer",
  netProfit,
  expenses,
});

const person = (line3: number) => ({ owner: "taxpayer", line3 }) as unknown as SelfEmployedPerson;

describe("Form 8960 line 10, the traders' worksheet (8960-F9)", () => {
  it("deducts the Schedule C loss when trading is the only business", () => {
    // Schedule C: $15,000 of trading expenses and no income; Schedule SE line 3 is −15,000.
    expect(tradersLine10([trader(-15000, 15000)], [person(-15000)])).toBe(15000);
  });

  it("deducts nothing when the other businesses' profit uses up the expenses (line 2(a))", () => {
    expect(tradersLine10([trader(-15000, 15000)], [person(5000)])).toBe(0);
  });

  it("deducts only the part not used to reduce self-employment income (line 3(b))", () => {
    // Other businesses' profit 10,000: line 3 is −5,000 + 15,000 > 0, so 5,000.
    expect(tradersLine10([trader(-15000, 15000)], [person(-5000)])).toBe(5000);
  });

  it("waits while Schedule SE line 3 waits, and is 0 with no trading loss", () => {
    expect(tradersLine10([trader(-15000, 15000)], [])).toBeUndefined();
    expect(tradersLine10([trader(4000, 1000)], [person(4000)])).toBe(0);
  });

  it("keeps a trading profit in NII on line 4b", () => {
    expect(tradingProfit([trader(4000, 1000)])).toBe(4000);
    expect(tradingProfit([trader(-15000, 15000)])).toBe(0);
  });
});

/* berelain's print shop (line G "Yes") sells its equipment on Form 4797; a 300,000 W-2 puts her over the threshold. */
describe("Form 8960 with a trading business on the whole return (8960-F9)", () => {
  const template = base.facts.find((fact) => fact.category === "wages")!;
  const bigW2: TaxFactRow = {
    ...template,
    id: "f-big-w2",
    key: makeW2FactKey("plains-hospital"),
    value: { ...(template.value as object), box1: 300000, box2: 60000, box5: 300000 },
  };
  const asTrader = (fact: TaxFactRow): TaxFactRow =>
    fact.category === "self_employment" && (fact.value as { activity?: unknown }).activity
      ? { ...fact, value: { ...(fact.value as object), tradesFinancialInstruments: true } }
      : fact;
  const line = (facts: TaxFactRow[], id: string) => {
    const result = evaluateScenario({
      filing: { id: "form-8960-traders-test", taxYear: base.taxYear },
      facts,
      decisions: base.decisions,
      authEmail: null,
    });
    const found = result.forms
      .get("form-8960")
      ?.fields.find((each) => each.fieldId === `form-8960.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };

  it("leaves a trading business's Form 4797 gain in NII on line 5b", () => {
    expect(line([...base.facts, bigW2], "0.line.5b")).toBe(-126360);
    expect(line([...base.facts.map(asTrader), bigW2], "0.line.5b")).toBeUndefined();
  });

  /* A passive cafe (line G "No", no prior year loss): its $20,000 profit is on line 31 (schedule-c-F2). */
  const cafe: TaxFactRow = {
    ...base.facts.find((fact) => fact.category === "self_employment")!,
    id: "f-cafe",
    key: makeBusinessFactKey("cafe"),
    value: {
      owner: "taxpayer",
      activity: "Cafe",
      code: "722511",
      name: "Hub City Cafe",
      accountingMethod: "cash",
      materiallyParticipated: false,
      priorYearUnallowedLoss: 0,
      startedThisYear: false,
      paymentsRequire1099: false,
      sellsGoods: false,
      grossReceipts: 30000,
      expenses: { supplies: 10000 },
      specifiedService: false,
      w2WagesPaid: 0,
      qualifiedPropertyUbia: 0,
    },
  };

  // 10 December re-check: line 4b takes out each nonpassive business, not all or none.
  it("takes out the active shop's profit beside a passive cafe, and keeps the cafe's in NII", () => {
    const facts = [...base.facts, bigW2, cafe];
    expect(line(facts, "0.line.4a")).toBe(69152);
    expect(line(facts, "0.line.4b")).toBe(-49152);
    expect(line(facts, "0.line.4c")).toBe(20000);
  });

  it("a trading loss beside a passive cafe comes out on line 4b, so line 4a and line 10 do not both take it", () => {
    /*
     * The shop trades financial instruments with no receipts: its line 31 is a
     * $10,848 loss, so line 3 is $9,152 with the cafe's $20,000.
     */
    const losing = (fact: TaxFactRow): TaxFactRow =>
      fact.key === makeBusinessFactKey("caprock-print")
        ? {
            ...fact,
            value: {
              ...(fact.value as object),
              tradesFinancialInstruments: true,
              grossReceipts: 0,
              allInvestmentAtRisk: true,
            },
          }
        : fact;
    const facts = [...base.facts.map(losing), bigW2, cafe];
    expect(line(facts, "0.line.4a")).toBe(9152);
    expect(line(facts, "0.line.4b")).toBe(10848);
    /*
     * Line 4c is the cafe's profit; line 10 deducts what the traders' worksheet
     * allows: nothing, as the cafe's profit used the expenses on Schedule SE.
     */
    expect(line(facts, "0.line.4c")).toBe(20000);
    expect(line(facts, "0.line.10")).toBeUndefined();
  });

  it("leaves a trading business's Schedule C profit in NII on line 4b", () => {
    // The shop's line 31 profit, 49,152, is line 4a; line 4b no longer takes it out.
    expect(line([...base.facts, bigW2], "0.line.4b")).toBe(-49152);
    const trading = [...base.facts.map(asTrader), bigW2];
    expect(line(trading, "0.line.4b")).toBeUndefined();
    expect(line(trading, "0.line.4c")).toBe(49152);
  });
});

/* A partnership K-1 receipt of Schedule E Part II items. */
function receipt(
  holding: K1HoldingFactValue,
  items: Array<Pick<PassThroughItem, "type" | "amount">>,
): Receipt {
  const entityItems = items.map(
    (item) => ({ ...item, entityKey: "k1.partnership.p1", box: "1", label: "" }) as PassThroughItem,
  );
  const entity = {
    key: "k1.partnership.p1",
    holdingKey: "k1_holding.p1",
    form: "1065",
    name: "Partners LP",
    holding,
    items: entityItems,
    priorYearItems: [],
  } as unknown as PassThroughEntity;
  return { kind: "received", items: entityItems.map((item) => ({ entity, item })) };
}

describe("Form 8960 line 4b and a partnership K-1", () => {
  it("leaves a trading partnership's business income in NII (8960-F9)", () => {
    const business = [{ type: "ordinary_business_income" as const, amount: 50000 }];
    expect(nonpassiveK1Adjustments(receipt({ materiallyParticipated: true }, business))).toEqual([
      -50000,
    ]);
    const trading = { materiallyParticipated: true, tradesFinancialInstruments: true };
    expect(nonpassiveK1Adjustments(receipt(trading, business))).toEqual([]);
  });

  it("takes out a rental's net income recharacterized as rented to a nonpassive activity", () => {
    const holding: K1HoldingFactValue = {
      materiallyParticipated: false,
      netIncomeSource: "rental_to_nonpassive_activity",
    };
    const rental = [{ type: "net_rental_real_estate_income" as const, amount: 20000 }];
    expect(nonpassiveK1Adjustments(receipt(holding, rental))).toEqual([-20000]);
  });

  it("leaves a nondepreciable rental's recharacterized income in NII", () => {
    const holding: K1HoldingFactValue = {
      materiallyParticipated: false,
      netIncomeSource: "nondepreciable_rental",
    };
    const rental = [{ type: "net_rental_real_estate_income" as const, amount: 20000 }];
    expect(nonpassiveK1Adjustments(receipt(holding, rental))).toEqual([]);
  });
});

describe("Form 8960 line 4b and a self-rental to a trading business (8960-F9)", () => {
  const selfRental = (value: Partial<RentalFactValue>): RentalProperty => ({
    factKey: makeRentalFactKey("office"),
    column: "a",
    passive: true,
    value: {
      propertyType: "self_rental",
      fairRentalDays: 365,
      personalUseDays: 0,
      rentsReceived: 30000,
      priorYearUnallowedLoss: 0,
      ...value,
    } as RentalFactValue,
  });
  const scheduleE = {
    "schedule-e.0.line.21_income_or_loss_a": 10000,
  } as unknown as FormAccessor<Form8960>;

  it("leaves the net rental income in NII when the lessee trades", () => {
    expect(nonpassiveRentalAdjustments(scheduleE, [selfRental({})])).toEqual([-10000]);
    const toTrader = selfRental({ lesseeTradesFinancialInstruments: true });
    expect(nonpassiveRentalAdjustments(scheduleE, [toTrader])).toEqual([]);
  });
});
