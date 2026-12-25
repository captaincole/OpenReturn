/*
 * Law audit 1040-F20: a separate return with Form 8958 reports the filer's
 * share, column B (irs-pub-555-2025::sec::separate-return-preparation::b01;
 * cfr-26-2025::sec::s1.66-1::a). The synthetic careane scenario is the base:
 * Texas, married filing separately, her W-2 $72,000 with $19,000 withheld.
 */

import { describe, expect, it } from "vitest";
import {
  isTradeFactKey,
  makeCommunityPropertyItemFactKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeSocialSecurityFactKey,
  SPOUSE_KEYS,
  type CommunityPropertyItemFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { careaneScenario as base } from "../../../scenarios/synthetic/careane/index.js";

const itemKey = makeCommunityPropertyItemFactKey;
type Item = CommunityPropertyItemFactValue;

function fact(category: string, key: string, value: unknown): TaxFactRow {
  return { ...base.facts[0]!, category, key, id: `f-${key}`, value, sourceNote: "Synthetic" };
}

function separate(line: Item["line"], amount: number, owner: Item["owner"] = "taxpayer"): Item {
  return { description: `${owner} ${line}`, line, owner, amount, basis: "separate" };
}

/* The base facts with each item replaced (undefined drops it). */
function factsWith(changes: Record<string, CommunityPropertyItemFactValue | undefined>) {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-1040-community-property", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-1040")?.fields.find((each) => each.fieldId === `form-1040.${id}`)
      ?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value };
}

const davramWages = (amount: number, federalWithholding: number) => ({
  line: "wages" as const,
  description: "Franklin Freight Lines (Davram)",
  amount,
  basis: "community" as const,
  owner: "spouse" as const,
  federalWithholding,
});

describe("1040-F20: Form 1040 reads Form 8958", () => {
  it("balanced items: lines 1a, 2b and 25a are the documents' amounts", () => {
    const run = evaluate(base.facts);
    expect([run.value("line.1a"), run.value("line.2b"), run.value("line.25a")]).toEqual([
      72000, 1200, 19000,
    ]);
  });

  it("line 1a and line 25a take column B: $72,000 of her wages and $40,000 of his", () => {
    const run = evaluate(
      factsWith({
        [itemKey("davram-freight-wages")]: davramWages(40000, 8000),
        [itemKey("davram-hardware-wages")]: undefined,
      }),
    );
    // Half of $72,000 plus half of $40,000; half of $19,000 plus half of $8,000.
    expect(run.value("line.1a")).toBe(56000);
    expect(run.value("line.25a")).toBe(13500);
  });

  it("a split the schedules do not carry makes line 2b a named gap", () => {
    const run = evaluate(
      factsWith({
        [itemKey("davram-savings")]: {
          line: "interest",
          description: "Paso del Norte Bank (Davram)",
          amount: 2000,
          basis: "community",
          owner: "spouse",
        },
      }),
    );
    expect(run.field("line.2b")).toMatchObject({ unsupported: true });
    expect(String((run.field("line.2b") as { reason?: string }).reason)).toContain("$1,800");
    expect(run.value("line.1a")).toBe(72000);
  });

  it("a community wage item with no owner makes line 1a a named gap", () => {
    const { owner: _owner, ...noOwner } = davramWages(48000, 19000);
    const run = evaluate(factsWith({ [itemKey("davram-freight-wages")]: noOwner }));
    expect(run.field("line.1a")).toMatchObject({ unsupported: true });
  });
});

/*
 * The spouse's separate property puts nothing in column B. It cannot explain
 * the filer's own document, even when both people's amounts are the same.
 * Line 12e (itemized rather than standard) is in 8958/splitsIncome.test.ts.
 */
describe("the filer's items on every income and withholding line that needs them", () => {
  it.each([
    ["2b", "interest", 1200],
    ["3b", "dividends", 2000],
    ["5b", "pension", 12000],
    ["7a", "capital_gain_or_loss", 5000],
    ["8", "self_employment_income", 30000],
  ] as const)("line %s still needs the filer's %s", (line, source, amount) => {
    const facts = base.facts.filter(
      (row) =>
        !row.key.startsWith("community_property.item.") || (row.value as Item).line !== source,
    );
    const run = evaluate([
      ...facts,
      fact("other", itemKey("separate"), separate(source, amount, "spouse")),
    ]);
    expect(run.field(`line.${line}`)).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("Form 8958"),
    });
    expect(run.value("line.24")).toBeUndefined();
  });

  it("keeps Social Security on line 6a and its taxable part open for the filer's own statement", () => {
    const benefits = [
      ...base.facts,
      fact("retirement", makeSocialSecurityFactKey("ssa"), { payerName: "SSA", box5: 900 }),
      fact("filing_status", SPOUSE_KEYS.livedApartAllYear, false),
    ];
    const statement = (owner: Item["owner"]) =>
      fact("other", itemKey("benefits"), {
        ...separate("other", 900, owner),
        kind: "social_security",
      });
    const run = evaluate([...benefits, statement("spouse")]);
    expect(run.field("line.6a")).toMatchObject({ unsupported: true });
    expect(run.value("line.24")).toBeUndefined();
    const own = evaluate([...benefits, statement("taxpayer")]);
    expect([own.value("line.6a"), own.value("line.6b")]).toEqual([900, 765]);
  });

  it("line 25b needs the filer's $1,200 of withholding even when the pension is stated", () => {
    const run = evaluate(
      factsWith({
        [itemKey("careane-pension")]: separate("pension", 12000),
        [itemKey("davram-pension")]: {
          ...separate("pension", 6000, "spouse"),
          federalWithholding: 1200,
        },
      }),
    );
    expect(run.value("line.5b")).toBe(12000);
    expect(run.field("line.25b")).toMatchObject({ unsupported: true });
    expect(run.value("line.25d")).toBeUndefined();
  });

  it("does not count a separate IRA as a statement for an equally large pension", () => {
    const facts = factsWith({
      [itemKey("careane-pension")]: { ...separate("pension", 12000), kind: "ira" },
      [itemKey("davram-pension")]: undefined,
    });
    expect(evaluate(facts).field("line.5b")).toMatchObject({ unsupported: true });
  });

  it("matches a $5,000 loss before Schedule D line 21 limits line 7a to a $1,500 loss", () => {
    const facts = factsWith({
      [itemKey("careane-share-sale")]: separate("capital_gain_or_loss", -5000),
    }).map((row) =>
      isTradeFactKey(row.key)
        ? { ...row, value: { ...(row.value as object), proceeds: 5000 } }
        : row,
    );
    expect(evaluate(facts).value("line.7a")).toBe(-1500);
  });
});

describe("line 8 checks Schedule 1 sources separately", () => {
  const business = factsWith({
    [itemKey("careane-bookkeeping")]: undefined,
    [itemKey("davram-handyman")]: undefined,
    [itemKey("careane-royalty")]: undefined,
    [itemKey("davram-royalty")]: undefined,
  });
  const withoutRent = business.filter((row) => row.category !== "rental");

  it.each([
    separate("self_employment_income", 200, "spouse"),
    separate("other", 500, "spouse"),
    separate("state_income_tax_refund", 100),
    separate("state_income_tax_refund", 30000),
    separate("other", 30000),
  ])("does not use $owner $line of $amount for the bookkeeping business", (unrelated) => {
    const run = evaluate([...withoutRent, fact("other", itemKey("extra"), unrelated)]);
    expect(run.field("line.8")).toMatchObject({ unsupported: true });
    expect(run.value("line.24")).toBeUndefined();
  });

  it("requires both the $30,000 business and the $3,000 royalty even when the total agrees", () => {
    const combined = fact("other", itemKey("books"), separate("self_employment_income", 33000));
    expect(evaluate([...business, combined]).field("line.8")).toMatchObject({ unsupported: true });
    const books = fact("other", itemKey("books"), separate("self_employment_income", 30000));
    const rent = fact(
      "other",
      itemKey("rent"),
      separate("rents_royalties_partnerships_estates_trusts", 3000),
    );
    expect(evaluate([...business, books, rent]).value("line.8")).toBe(33000);
    expect(evaluate([...withoutRent, books]).value("line.8")).toBe(30000);
  });
});

/*
 * 2025 Form 1040 instructions, Rounding Off to Whole Dollars: "include cents
 * when adding the amounts and round off only the total." 100.50 twice is
 * 201.00, even though each separate row of Form 8958 shows 101.
 */
describe("matching the documents before rounding", () => {
  it("matches the sale's exact gain before Schedule D rounds proceeds and basis", () => {
    // $15,000.50 less $10,000.01 is $5,000.49. Schedule D prints $15,001 less $10,000.
    const sale = (amount: number) =>
      factsWith({
        [itemKey("careane-share-sale")]: separate("capital_gain_or_loss", amount),
      }).map((row) =>
        isTradeFactKey(row.key)
          ? { ...row, value: { ...(row.value as object), proceeds: 15000.5, costBasis: 10000.01 } }
          : row,
      );
    expect(evaluate(sale(5000.49)).value("line.7a")).toBe(5001);
    expect(evaluate(sale(5000.5)).field("line.7a")).toMatchObject({ unsupported: true });
  });

  it("matches equal community accounts even though each half prints as $50", () => {
    const interest = makeInterestFactKey("franklin-mountain-cu");
    const facts = factsWith({
      [itemKey("careane-savings")]: { ...separate("interest", 100.5), basis: "community" },
      [itemKey("davram-savings")]: { ...separate("interest", 100.5, "spouse"), basis: "community" },
      [itemKey("davram-bonds")]: undefined,
    }).map((row) =>
      row.key === interest ? { ...row, value: { payerName: "One", box1: 100.5 } } : row,
    );
    expect(evaluate(facts).value("line.2b")).toBe(101);
  });

  it.each([
    ["2b", "interest", makeInterestFactKey, { box1: 100.5 }],
    ["3b", "dividends", makeDividendFactKey, { box1a: 100.5 }],
  ] as const)("accepts exact %s amounts but catches a missing cent", (line, source, key, boxes) => {
    const facts = base.facts.filter((row) =>
      row.key.startsWith("community_property.item.")
        ? (row.value as Item).line !== source
        : row.key !== key(source === "interest" ? "franklin-mountain-cu" : "lone-star-energy"),
    );
    const run = (second: number) =>
      evaluate([
        ...facts,
        fact("investment_income", key("one"), { payerName: "One", ...boxes }),
        fact("investment_income", key("two"), { payerName: "Two", ...boxes }),
        fact("other", itemKey("one"), separate(source, 100.5)),
        fact("other", itemKey("two"), separate(source, second)),
      ]);
    expect(run(100.5).value(`line.${line}`)).toBe(201);
    expect(run(100.49).field(`line.${line}`)).toMatchObject({ unsupported: true });
  });

  it("compares the pension and withholding separately, retaining cents on both", () => {
    const facts = factsWith({
      [itemKey("careane-pension")]: undefined,
      [itemKey("davram-pension")]: undefined,
    }).filter((row) => row.category !== "retirement");
    const pension = (name: string) =>
      fact("retirement", makeRetirementDistributionFactKey(name, "seven"), {
        payerName: name,
        owner: "taxpayer",
        box1: 100.5,
        box2a: 100.5,
        box4: 10.5,
        box7: "7",
        box7IraSepSimple: false,
      });
    const run = (amount: number, federalWithholding: number) =>
      evaluate([
        ...facts,
        pension("one"),
        pension("two"),
        fact("other", itemKey("one"), { ...separate("pension", 100.5), federalWithholding: 10.5 }),
        fact("other", itemKey("two"), { ...separate("pension", amount), federalWithholding }),
      ]);
    const exact = run(100.5, 10.5);
    expect([exact.value("line.5b"), exact.value("line.25b")]).toEqual([201, 21]);
    expect(run(100.49, 10.5).field("line.5b")).toMatchObject({ unsupported: true });
    expect(run(100.5, 10.49).field("line.25b")).toMatchObject({ unsupported: true });
  });
});
