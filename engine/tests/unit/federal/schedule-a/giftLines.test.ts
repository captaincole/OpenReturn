/*
 * Schedule A lines 11 to 14 and 17 with the limits on gifts by percentage of
 * AGI (irs-1040sa-inst-2025::sec::line-11::b01; Pub. 526 Worksheet 2; law
 * audit finding schedule-a-F7). kari (AGI $320,000, $3,000 of cash gifts and
 * land deducted at $67,500, both to 50% limit organizations) with a gift of
 * stock added.
 */

import { describe, expect, it } from "vitest";
import { makeNoncashGiftFactKey, type NoncashGiftFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { kariScenario as base } from "../../../scenarios/synthetic/kari/index.js";

const ALL_TO_FIFTY = "charitable.all_to_fifty_percent_organizations";
const CASH_TO_OTHER = "charitable.cash_to_other_organizations";

/* Shares of a listed fund, held since 2015: capital gain property deducted at FMV. */
const stock: NoncashGiftFactValue = {
  donee: {
    name: "Sierra Community Foundation",
    street: "1 Main St",
    city: "Nevada City",
    state: "CA",
    zip: "95959",
  },
  propertyType: "publicly_traded_security",
  description: "1,000 shares of a listed index fund",
  contributionDate: "12/01/2025",
  dateAcquired: "03/01/2015",
  howAcquired: "Purchase",
  costBasis: 20000,
  fairMarketValue: 100000,
  valuationMethod: "Market quotation",
};

const row = (category: string, key: string, value: unknown): TaxFactRow =>
  ({ ...base.facts[0], category, key, value, sourceNote: "test" }) as TaxFactRow;

const STOCK_KEY = makeNoncashGiftFactKey("index-fund");

function scheduleA(extra: TaxFactRow[], drop: string[] = []) {
  const replaced = new Set([...drop, ...extra.map((fact) => fact.key)]);
  const facts = [...base.facts.filter((fact) => !replaced.has(fact.key)), ...extra];
  const result = evaluateScenario({
    filing: { id: "schedule-a-gifts", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-a")!;
  const field = (id: string) => form.fields.find((each) => each.fieldId === `schedule-a.0.${id}`)!;
  const value = (id: string) => {
    const { result: outcome } = field(id);
    return outcome.ok ? outcome.value : outcome.unsupported ? "gap" : undefined;
  };
  return { value, missing: form.missingInputs };
}

const allToFifty = (answer: boolean) => row("charitable", ALL_TO_FIFTY, answer);

describe("lines 11 to 14 above 20% of AGI", () => {
  it("limits capital gain property to 30% of AGI (schedule-a-F7)", () => {
    const { value } = scheduleA([row("charitable", STOCK_KEY, stock), allToFifty(true)]);
    // Land $67,500 + stock $100,000 = $167,500 of capital gain property; 30% of $320,000 = $96,000.
    expect(value("line.12_gifts_other_than_cash")).toBe(96000);
    expect(value("line.11_gifts_cash_check")).toBe(3000);
    expect(value("line.14_total_gifts")).toBe(99000);
  });

  it("asks whether every gift went to a 50% limit organization", () => {
    const { value, missing } = scheduleA([row("charitable", STOCK_KEY, stock)], [ALL_TO_FIFTY]);
    expect(missing).toContain(ALL_TO_FIFTY);
    expect(value("line.12_gifts_other_than_cash")).toBeUndefined();
    // The total waits with the gifts: it does not add them as 0.
    expect(value("line.17_total_itemized_deductions")).toBeUndefined();
  });

  it("asks the cash and each gift's donee when not every gift did", () => {
    const { missing } = scheduleA([allToFifty(false)]);
    expect(missing).toContain(CASH_TO_OTHER);
    expect(missing).toContain(makeNoncashGiftFactKey("deer-creek-parcel"));
  });

  it("limits capital gain property given to another organization to 20% of AGI", () => {
    const toFoundation = { ...stock, fiftyPercentOrganization: false };
    const parcel = base.facts.find(
      (fact) => fact.key === makeNoncashGiftFactKey("deer-creek-parcel"),
    )!;
    const land = { ...(parcel.value as NoncashGiftFactValue), fiftyPercentOrganization: true };
    const { value } = scheduleA([
      allToFifty(false),
      row("charitable", CASH_TO_OTHER, 0),
      row("charitable", parcel.key, land),
      row("charitable", STOCK_KEY, toFoundation),
    ]);
    /*
     * Land $67,500 (30% limit, $96,000); stock $100,000 at 20%: the smallest of $64,000,
     * $96,000, $96,000 − $67,500 = $28,500 and $160,000 − $70,500 = $89,500.
     */
    expect(value("line.12_gifts_other_than_cash")).toBe(67500 + 28500);
  });

  it("is a gap with a carryover from an earlier year", () => {
    const { value } = scheduleA([
      row("charitable", STOCK_KEY, stock),
      allToFifty(true),
      row("charitable", "charitable.carryover", 5000),
    ]);
    expect(value("line.13_gifts_carryover")).toBe("gap");
    expect(value("line.17_total_itemized_deductions")).toBe("gap");
  });
});

describe("lines 11 to 14 at or under 20% of AGI", () => {
  it("print the gifts as stated, with no answer on the donees", () => {
    // Without the land: $3,000 of cash gifts, under 20% of $320,000.
    const { value } = scheduleA([], [ALL_TO_FIFTY, makeNoncashGiftFactKey("deer-creek-parcel")]);
    expect(value("line.11_gifts_cash_check")).toBe(3000);
    expect(value("line.14_total_gifts")).toBe(3000);
  });
});
