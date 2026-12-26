/*
 * The itemized-or-standard comparison on alex (single, $79,000 of wages and AGI,
 * $4,035 of California tax withheld and SDI, a Form 540), and the choice the
 * return makes from it.
 */

import { describe, expect, it } from "vitest";
import {
  CA_MISC_DEDUCTION_KEYS,
  makeNoncashGiftFactKey,
  MORTGAGE_KEYS,
  type NoncashGiftFactValue,
} from "../../../src/facts/index.js";
import type { TaxFactRow } from "../../../src/facts/rows.js";
import { evaluateScenario } from "../../../src/index.js";
import { decisionRow } from "../../helpers/fixtureBuilders.js";
import { alexScenario as base } from "../../scenarios/alex/index.js";
import { bairScenario } from "../../scenarios/synthetic/bair/index.js";
import { olmiraScenario } from "../../scenarios/synthetic/olmira/index.js";

const ITEMIZE = "decisions.itemize_vs_standard";
const SCHEDULE_A = "decisions.scope.must_file_schedule_a";
const ALL_TO_FIFTY = "charitable.all_to_fifty_percent_organizations";
const CASH_TO_OTHER = "charitable.cash_to_other_organizations";
const CASH = "charitable.cash";

const row = (key: string, value: unknown, category = "other"): TaxFactRow =>
  ({ ...base.facts[0], id: key, category, key, value }) as TaxFactRow;
const decide = (key: string, decision: unknown) =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision, rationale: "test" });

/* His own "Schedule CA does not file" is left out: the California comparison needs the form. */
const decisionsOfAlex = base.decisions.filter(
  ({ decisionKey }) => ![ITEMIZE, "decisions.scope.must_file_schedule_ca"].includes(decisionKey),
);

interface Change {
  facts?: TaxFactRow[];
  assumptions?: TaxFactRow[];
  decisions?: Record<string, unknown>;
  /** Without the W-2. */
  noWages?: boolean;
}

function alex({ facts = [], assumptions = [], decisions = {}, noWages = false }: Change) {
  const own = base.facts.filter(({ category }) => !(noWages && category === "wages"));
  const result = evaluateScenario({
    filing: { id: "comparison", taxYear: base.taxYear },
    facts: [...facts, ...own],
    assumptions,
    decisions: [
      ...Object.entries(decisions).map(([key, decision]) => decide(key, decision)),
      ...decisionsOfAlex,
    ],
    authEmail: null,
  });
  const line = (formId: string, fieldId: string) => {
    const field = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    return field?.result.ok ? field.result.value : undefined;
  };
  const item = (id: string) => result.deductions.items.find((each) => each.id === id)!;
  return { ...result.deductions, item, line };
}

describe("gifts above 20% of AGI", () => {
  const gifts = row(CASH, 20_000, "charitable");

  it("stay open, with no comparison, until it is known who received them", () => {
    const { comparison, item } = alex({ facts: [gifts] });
    expect(item("gifts_cash")).toMatchObject({ status: "open", missing: [ALL_TO_FIFTY] });
    expect(comparison).toBeUndefined();
  });

  it("then count: $4,035 + $20,000 = $24,035 against $15,750, a refund of $2,411", () => {
    // $20,000 is under 60% of $79,000 ($47,400), the limit on cash to a 50% limit organization.
    const answered = [gifts, row(ALL_TO_FIFTY, true, "charitable")];
    const { comparison, item } = alex({ facts: answered });
    expect(item("gifts_cash")).toMatchObject({ status: "exact", amount: 20_000, missing: [] });
    expect(comparison?.federal).toMatchObject({ itemized: 24_035, recommendation: "itemize" });
    expect(comparison?.ca).toMatchObject({ itemized: 20_000, recommendation: "itemize" });
    // Tax on $54,965 is $7,009, not $8,835 on $63,250; $9,420 was withheld.
    const itemized = alex({ facts: answered, decisions: { [ITEMIZE]: "itemized" } });
    expect(itemized.line("form-1040", "form-1040.line.35a")).toBe(2_411);
  });

  it("ask the cash that went to other organizations after a no", () => {
    const { item } = alex({ facts: [gifts, row(ALL_TO_FIFTY, false, "charitable")] });
    expect(item("gifts_cash")).toMatchObject({ status: "open", missing: [CASH_TO_OTHER] });
  });

  it("at 20% or less ask nothing", () => {
    // 20% of $79,000 is $15,800.
    const { comparison, item } = alex({ facts: [row(CASH, 15_800, "charitable")] });
    expect(item("gifts_cash")).toMatchObject({ status: "exact", missing: [] });
    expect(comparison?.federal?.itemized).toBe(19_835);
  });

  it("a rough gift whose double passes 20% can change the result, so it is deciding", () => {
    // $4,035 + $9,000 is under $15,750; with $18,000 (over 20%) it would be $22,035.
    const { comparison } = alex({ assumptions: [row(CASH, 9_000, "charitable")] });
    expect(comparison?.federal).toMatchObject({
      recommendation: "standard",
      decidingItems: ["gifts_cash"],
    });
  });

  it("wait on a listed gift whose deduction depends on who received it, at any amount", () => {
    // Land held 5 years: a gift to a private nonoperating foundation deducts its cost, any other its value.
    const LAND = makeNoncashGiftFactKey("land");
    const gift: NoncashGiftFactValue = {
      donee: { name: "Open Space", street: "1 Main St", city: "Reno", state: "NV", zip: "89501" },
      propertyType: "real_estate",
      description: "A bare lot",
      contributionDate: "06/01/2025",
      dateAcquired: "03/01/2020",
      howAcquired: "Purchase",
      costBasis: 1_000,
      fairMarketValue: 4_000,
      valuationMethod: "Comparable sales",
      depreciationRecapture: 0,
    };
    const { comparison, item } = alex({ facts: [row(LAND, gift, "charitable")] });
    expect(comparison).toBeUndefined();
    expect(item("gifts_property")).toMatchObject({
      status: "open",
      missing: [ALL_TO_FIFTY, LAND],
    });
  });

  it("name the gap when the limits cannot be figured: one total of property gifts", () => {
    const { comparison, gap } = alex({ facts: [row("charitable.noncash", 20_000, "charitable")] });
    expect(comparison).toBeUndefined();
    expect(gap).toContain("more than 20% of AGI");
  });
});

it("names the gap Schedule A's total is blank behind", () => {
  // The SALT worksheet with excluded foreign income (Form 2555) holds line 5e, and line 17 with it.
  const { comparison, gap } = evaluateScenario({
    filing: { id: "bair", taxYear: bairScenario.taxYear },
    facts: bairScenario.facts,
    decisions: bairScenario.decisions,
    authEmail: null,
  }).deductions;
  expect(comparison?.federal).toBeUndefined();
  expect(gap).toContain("State and local taxes with Form 2555");
});

it("compares California on a Form 540NR too, whose Schedule CA has the same line 29", () => {
  // olmira, a nonresident with $700 of state tax withheld, and $9,000 of property tax.
  const olmira = (mustFile: Record<string, boolean>) =>
    evaluateScenario({
      filing: { id: "olmira", taxYear: olmiraScenario.taxYear },
      facts: [
        row("state_local_tax.real_estate", 9_000, "state_local_tax"),
        row(CA_MISC_DEDUCTION_KEYS.investmentFees, 100, "misc_deductions"),
        ...olmiraScenario.facts,
      ],
      decisions: [
        ...Object.entries(mustFile).map(([key, decision]) => decide(key, decision)),
        ...olmiraScenario.decisions,
      ],
      authEmail: null,
    });
  const { deductions } = olmira({});
  expect(deductions.comparison).toMatchObject({
    federal: { itemized: 9_700, standard: 15_750, recommendation: "standard" },
    ca: { itemized: 9_000, standard: 5_706, recommendation: "itemize" },
  });
  // The fees are under California's 2% floor.
  expect(deductions.items.find(({ id }) => id === "ca_investment_fees")?.status).toBe(
    "below_floor",
  );
  const line18 = olmira({ [SCHEDULE_A]: true })
    .forms.get("form-540nr")
    ?.fields.find(({ fieldId }) => fieldId === "form-540nr.1.line.18_deductions");
  expect(line18?.result).toMatchObject({ ok: true, value: 9_000 });
});

describe("the standard side is the standard deduction the return would take", () => {
  const home = [
    row(MORTGAGE_KEYS.interestForm1098, 7_000, "mortgage"),
    row(MORTGAGE_KEYS.outstandingPrincipalForm1098, 300_000, "mortgage"),
    row("state_local_tax.real_estate", 3_000, "state_local_tax"),
  ];

  it("a dual-status alien has none (Form 1040 line 12c)", () => {
    const facts = [row("federal_return.dual_status_alien", true), ...home];
    const { comparison } = alex({ facts });
    expect(comparison?.federal).toMatchObject({
      itemized: 14_035,
      standard: 0,
      recommendation: "itemize",
    });
    // Itemizing is then not below the standard deduction: line 18 stays unchecked.
    const itemized = alex({ facts, decisions: { [ITEMIZE]: "itemized" } });
    expect(itemized.line("schedule-a", "schedule-a.0.line.18_elect_itemize_below_standard")).toBe(
      false,
    );
  });

  it("a filer someone can claim has the dependents' worksheet, on both returns", () => {
    // $30,000 of interest and no earned income: $1,350, federal and California.
    const { comparison } = alex({
      noWages: true,
      facts: [
        row("ca_return.claimable_as_dependent", true),
        row("investment.1099_int.bank", { payer: "Bank", box1: 30_000 }, "investment_income"),
        row("state_local_tax.real_estate", 5_000, "state_local_tax"),
      ],
    });
    expect(comparison?.federal).toMatchObject({
      itemized: 5_000,
      standard: 1_350,
      recommendation: "itemize",
    });
    expect(comparison?.ca).toMatchObject({ standard: 1_350, recommendation: "itemize" });
  });

  it("the choice to itemize files Schedule A over a recorded 'Schedule A does not file'", () => {
    const decisions = { [ITEMIZE]: "itemized", [SCHEDULE_A]: false };
    const { line } = alex({ facts: home, decisions });
    expect(line("form-1040", "form-1040.line.12e")).toBe(14_035);
    // California starts from Schedule A and takes its larger deduction, $10,000 against $5,706.
    expect(line("form-540", "form-540.line.18_deductions")).toBe(10_000);
  });

  it("a recorded 'Schedule A does not file' still holds with the standard deduction", () => {
    const decisions = { [ITEMIZE]: "standard", [SCHEDULE_A]: false };
    const { line } = alex({ facts: home, decisions });
    expect(line("form-1040", "form-1040.line.12e")).toBe(15_750);
    expect(line("form-540", "form-540.line.18_deductions")).toBe(5_706);
  });
});
