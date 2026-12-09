/*
 * A partner's net earnings from self-employment, Schedule K-1 (Form 1065)
 * box 14 code A, on Schedule SE: line 2 for a nonfarm partnership, line 1a for
 * a farm partnership (irs-1040sse-face-2025::sec::face-part-i::b01), the
 * general partner's reductions and the deductible part of a loss
 * (irs-1065k1-inst-2025::sec::box-14-self-employment-earnings::b02), and the
 * optional methods (irs-1040sse-inst-2025::sec::instructions-for-part-ii::b03,
 * ::b04). Law audit finding schedule-se-F3.
 */

import { describe, expect, it } from "vitest";
import {
  SELF_EMPLOYMENT_TAX_KEYS as KEYS,
  makeBusinessFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type BusinessFactValue,
  type K1Box,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveScheduleSEInfo } from "../../../../src/federal/schedule-se/resolveInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { caralineScenario as base } from "../../../scenarios/synthetic/caraline/index.js";

const identity = base.facts.filter((fact) => fact.category === "identity");
const template = base.facts[0];

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const business = (slug: string, receipts: number, supplies: number): TaxFactRow =>
  row("self_employment", makeBusinessFactKey(slug), {
    owner: "taxpayer",
    activity: slug,
    code: "811490",
    name: slug,
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: receipts,
    expenses: { supplies },
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue);

const WORKING_PARTNER: K1HoldingFactValue = {
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 50000,
};

function k1(
  id: string,
  boxes: K1Box[],
  extra: Partial<PartnershipK1FactValue> = {},
  holding: K1HoldingFactValue = WORKING_PARTNER,
): TaxFactRow[] {
  return [
    row("k1", makePartnershipK1FactKey(id), {
      form: "1065",
      entityName: `${id} LLP`,
      entityEin: "00-0006514",
      partnerType: "general",
      boxes,
      ...extra,
    } satisfies PartnershipK1FactValue),
    row("k1", makeK1HoldingFactKey(id), holding),
  ];
}

/* The person's answer that Schedule SE files, as Cade records it while the lines cannot settle it. */
const filesDecision = {
  ...base.decisions[0],
  id: "dec-must-file-se",
  decisionKey: "decisions.scope.must_file_schedule_se",
  decision: true,
};

function evaluate(facts: TaxFactRow[], decided = false) {
  const result = evaluateScenario({
    filing: { id: "schedule-se-partnership-test", taxYear: base.taxYear },
    facts: [...identity, ...facts],
    decisions: decided ? [...base.decisions, filesDecision] : base.decisions,
    authEmail: null,
  });
  const fieldOf = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === id)?.result;
  const value = (formId: string, id: string) => {
    const field = fieldOf(formId, id);
    return field?.ok ? field.value : undefined;
  };
  const line = (id: string) => value("schedule-se", `schedule-se.${id}`);
  const gap = (id: string) => {
    const field = fieldOf("schedule-se", `schedule-se.${id}`);
    return field?.ok === false && field.unsupported ? field.reason : undefined;
  };
  const form = result.forms.get("schedule-se");
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const asks = form?.missingInputs ?? [];
  return { line, gap, value, files, asks, pending: pendingInputs(result).pendingFacts };
}

const consultingBoxes: K1Box[] = [
  { box: "1", amount: 100000 },
  { box: "14", code: "A", amount: 100000 },
  { box: "14", code: "C", amount: 240000 },
];
const consulting = k1("ridge-consulting", consultingBoxes);

describe("box 14 code A on line 2 (the finding's example)", () => {
  it("a general partner with $100,000 and a $10,000 Schedule C: line 12 is $15,543", () => {
    const result = evaluate([...consulting, business("tuning", 12000, 2000)]);
    expect(result.files).toBe(true);
    expect(result.line("0.line.2")).toBe(110000);
    expect(result.line("0.line.3")).toBe(110000);
    // 110,000 × 92.35% = 101,585; × 12.4% = 12,596.54 → 12,597; × 2.9% = 2,945.97 → 2,946.
    expect(result.line("0.line.4a")).toBe(101585);
    expect(result.line("0.line.12")).toBe(15543);
    expect(result.line("0.line.13")).toBe(7772);
    expect(result.value("schedule-2", "schedule-2.0.line.4_self_employment_tax")).toBe(15543);
    expect(result.value("schedule-1", "schedule-1.1.line.15")).toBe(7772);
  });

  it("a partner with no business files Schedule SE from the K-1 alone", () => {
    const result = evaluate(consulting);
    expect(result.files).toBe(true);
    expect(result.line("0.line.2")).toBe(100000);
    // 92,350 × 12.4% = 11,451.40 → 11,451; × 2.9% = 2,678.15 → 2,678.
    expect(result.line("0.line.12")).toBe(14129);
  });

  it("Schedule E line 41 is no longer a gap for the item", () => {
    const result = evaluate(consulting);
    expect(result.value("schedule-e", "schedule-e.1.line.41_total_income_or_loss")).toBe(100000);
  });
});

describe("a farm partnership: line 1a", () => {
  it("box 14 code A of a K-1 with gross farming income goes on line 1a", () => {
    const result = evaluate(
      k1("valley-orchards", [
        { box: "1", amount: 30000 },
        { box: "14", code: "A", amount: 30000 },
        { box: "14", code: "B", amount: 90000 },
      ]),
    );
    expect(result.line("0.line.1a")).toBe(30000);
    expect(result.line("0.line.2")).toBeUndefined();
    expect(result.line("0.line.3")).toBe(30000);
  });
});

describe("the general partner's reductions", () => {
  it("a limited partner's box 14 code A goes on as printed", () => {
    const result = evaluate(
      k1(
        "quiet-fund",
        [
          { box: "1", amount: 20000 },
          { box: "4a", amount: 8000 },
          { box: "14", code: "A", amount: 8000 },
          { box: "14", code: "C", amount: 8000 },
        ],
        { partnerType: "limited" },
      ),
    );
    expect(result.line("0.line.2")).toBe(8000);
  });

  it("a general partner with a box 12 section 179 deduction: line 2 is a gap", () => {
    const steelWorks = k1("steel-works", [
      { box: "1", amount: 60000 },
      { box: "12", amount: 5000 },
      { box: "14", code: "A", amount: 55000 },
    ]);
    // The lines cannot settle who files, as with a farm whose line 34 is a gap.
    expect(evaluate(steelWorks).files).toBeUndefined();
    const result = evaluate(steelWorks, true);
    expect(result.gap("0.line.2")).toContain("section 179");
    expect(result.gap("0.line.3")).toContain("section 179");
  });

  it("a K-1 with a reduction and no item G answer waits on the K-1", () => {
    const result = evaluate(
      k1(
        "steel-works",
        [
          { box: "1", amount: 60000 },
          { box: "12", amount: 5000 },
          { box: "14", code: "A", amount: 55000 },
        ],
        { partnerType: undefined },
      ),
    );
    expect(result.line("0.line.2")).toBeUndefined();
    expect(result.asks).toContain(makePartnershipK1FactKey("steel-works"));
  });
});

describe("a loss in box 14 code A", () => {
  it("a loss the limits allow in full goes on line 2 in full", () => {
    const result = evaluate([
      ...k1("lean-start", [
        { box: "1", amount: -4000 },
        { box: "14", code: "A", amount: -4000 },
        { box: "14", code: "C", amount: 1000 },
      ]),
      business("tuning", 12000, 2000),
    ]);
    expect(result.line("0.line.2")).toBe(6000);
  });

  it("only the deductible part when the basis holds back half of the loss", () => {
    const result = evaluate([
      ...k1(
        "lean-start",
        [
          { box: "1", amount: -4000 },
          { box: "14", code: "A", amount: -4000 },
          { box: "14", code: "C", amount: 1000 },
        ],
        {},
        { ...WORKING_PARTNER, partnershipBasisAtStart: 2000 },
      ),
      business("tuning", 12000, 2000),
    ]);
    expect(result.line("0.line.2")).toBe(8000);
  });
});

describe("the nonfarm optional method with a K-1", () => {
  it("net nonfarm profits and gross nonfarm income include the K-1's codes A and C", () => {
    const result = evaluate([
      ...k1("side-shop", [
        { box: "1", amount: 1000 },
        { box: "14", code: "A", amount: 1000 },
        { box: "14", code: "C", amount: 6000 },
      ]),
      row("self_employment", KEYS.nonfarmOptionalMethod, true),
      row("self_employment", KEYS.regularlySelfEmployed, true),
      row("self_employment", KEYS.nonfarmOptionalPriorYears, 0),
    ]);
    // Profits 1,000 < 72.189% of 6,000; line 17 is 2/3 of 6,000 = 4,000.
    expect(result.line("0.line.2")).toBeUndefined();
    expect(result.line("1.line.17")).toBe(4000);
    expect(result.line("0.line.4b")).toBe(4000);
  });
});

describe("the part of line 13 each business carries, for QBI", () => {
  const sharesOf = (facts: TaxFactRow[]) => {
    const inputs = makeResolverInputs({
      facts: [...identity, ...facts],
      decisions: base.decisions,
    });
    return resolveScheduleSEInfo(inputs).scheduleSEPeople?.[0]?.activityShares ?? [];
  };

  it("shares line 13 by gross income: Schedule C line 7 and the K-1's box 14 code C", () => {
    const shares = sharesOf([...consulting, business("tuning", 12000, 2000)]);
    expect(shares).toEqual([
      { key: makeBusinessFactKey("tuning"), share: 12000 / 252000 },
      { key: makePartnershipK1FactKey("ridge-consulting"), share: 240000 / 252000 },
    ]);
  });

  it("a K-1 that prints no gross income makes the shares a gap", () => {
    const shares = sharesOf([
      ...k1("ridge-consulting", [
        { box: "1", amount: 100000 },
        { box: "14", code: "A", amount: 100000 },
      ]),
      business("tuning", 12000, 2000),
    ]);
    expect(shares.every((share) => share.gap !== undefined)).toBe(true);
  });
});

describe("a joint return", () => {
  const married = base.decisions.map((decision) =>
    decision.decisionKey === "decisions.scope.filing_status"
      ? { ...decision, decision: "married_filing_jointly" }
      : decision,
  );
  const peopleOf = (holding: K1HoldingFactValue) => {
    const facts = [...identity, ...k1("ridge-consulting", consultingBoxes, {}, holding)];
    return resolveScheduleSEInfo(makeResolverInputs({ facts, decisions: married }))
      .scheduleSEPeople;
  };

  it("the spouse's K-1 makes the spouse's own Schedule SE", () => {
    const people = peopleOf({ ...WORKING_PARTNER, owner: "spouse" });
    expect(people?.map((person) => person.owner)).toEqual(["taxpayer", "spouse"]);
    expect(people?.[0].lines["0.line.2"]).toBeUndefined();
    expect(people?.[1].lines["0.line.2"]).toBe(100000);
  });
});
