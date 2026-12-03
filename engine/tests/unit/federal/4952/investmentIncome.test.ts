/*
 * Form 4952 lines 4a, 4b and 5 on a whole return (law audit 4952-F1, F2, F6).
 * Line 4a is "Gross income from property held for investment ... from interest,
 * ordinary dividends (except Alaska Permanent Fund dividends), annuities, and
 * royalties. Include investment income reported to you on Schedule K-1 ... Also
 * include net investment income from an estate or a trust"
 * (irs-4952-form-2025::sec::part-ii-net-investment-income::b01). A child's
 * qualified dividends on Form 1040 line 3a can be elected
 * (irs-pub-550-2025::sec::net-investment-income::b03). The base is tcb-ca-005:
 * $330 of interest, $4,870 of qualified dividends, a $37,109 long-term gain,
 * $1,250 of investment interest, a $650 carryover and an election of $1,570.
 */

import { describe, expect, it } from "vitest";
import {
  INVESTMENT_INTEREST_KEYS,
  makeChildInvestmentIncomeFactKey,
  makeDependentFactKey,
  makeK1HoldingFactKey,
  makeRentalFactKey,
  makeTrustK1FactKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { tcbCa005Scenario as base } from "../../../scenarios/tcb-ca-005/index.js";

const categoryOf = (key: string) => {
  if (key.startsWith("rental.")) return "rental";
  if (key.startsWith("k1.")) return "k1";
  if (key.startsWith("dependent")) return "dependents";
  return "investment_income";
};

/* The base return with each fact for a key replaced or added, and extra decisions. */
function evaluate(changes: Record<string, unknown>, decisions: Record<string, unknown> = {}) {
  const template = base.facts[0]!;
  const kept = base.facts.filter((fact) => !(fact.key in changes));
  const added: TaxFactRow[] = Object.entries(changes).map(([key, value]) => ({
    ...template,
    id: `f-${key}`,
    key,
    category: base.facts.find((fact) => fact.key === key)?.category ?? categoryOf(key),
    value,
  }));
  const extra: AIDecisionRow[] = Object.entries(decisions).map(([key, decision]) =>
    decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision, rationale: "test" }),
  );
  const result = evaluateScenario({
    filing: { id: "form-4952-income", taxYear: base.taxYear },
    facts: [...kept, ...added],
    decisions: [...base.decisions, ...extra],
    authEmail: null,
  });
  const value = (id: string) => {
    const [formId] = id.split(".");
    const each = result.forms.get(formId!)?.fields.find((field) => field.fieldId === id)?.result;
    return each?.ok ? each.value : undefined;
  };
  return { value, pending: pendingInputs(result) };
}

const line = (id: string) => `form-4952.0.line.${id}`;
const KEYS = INVESTMENT_INTEREST_KEYS;

describe("the base return (tcb-ca-005)", () => {
  it("keeps its lines", () => {
    const run = evaluate({});
    expect(run.value(line("4a_gross_investment_income"))).toBe(5200);
    expect(run.value(line("4b_qualified_dividends"))).toBe(4870);
    expect(run.value(line("5_investment_expenses"))).toBe(0);
    expect(run.value(line("8_investment_interest_deduction"))).toBe(1900);
  });
});

const TRUST = "lin-family-trust";
const trustK1 = (boxes: Array<{ box: string; amount: number }>) => ({
  form: "1041",
  entityName: "Lin Family Trust",
  entityEin: "00-0004952",
  finalK1: false,
  amendedK1: false,
  isEstate: false,
  boxes,
});

describe("4952-F1: line 4a takes a K-1's interest, dividends and trust portfolio income", () => {
  it("adds a trust's interest (box 1), dividends (box 2a, 2b qualified) and box 5", () => {
    const run = evaluate({
      [makeTrustK1FactKey(TRUST)]: trustK1([
        { box: "1", amount: 10000 },
        { box: "2a", amount: 3000 },
        { box: "2b", amount: 3000 },
        { box: "5", amount: 2000 },
      ]),
      [makeK1HoldingFactKey(TRUST)]: { owner: "taxpayer" },
      [KEYS.expensePaid]: 20000,
    });
    // 5,200 + 10,000 + 3,000 + 2,000; qualified 4,870 + 3,000.
    expect(run.value(line("4a_gross_investment_income"))).toBe(20200);
    expect(run.value(line("4b_qualified_dividends"))).toBe(7870);
    // Line 4c 12,330 plus the election of 1,570.
    expect(run.value(line("8_investment_interest_deduction"))).toBe(13900);
  });
});

const ROYALTY = makeRentalFactKey("mineral-royalty");
const royalty = (royaltyActivity: string | undefined) => ({
  propertyType: "royalties",
  royaltiesReceived: 10000,
  expenses: { depreciationOrDepletion: 1000 },
  royaltyActivity,
});

describe("4952-F2: line 4a takes portfolio royalties, line 5 their Schedule E expenses", () => {
  it("adds a portfolio royalty to line 4a and its depletion to line 5", () => {
    const run = evaluate({ [ROYALTY]: royalty("portfolio"), [KEYS.expensePaid]: 20000 });
    expect(run.value(line("4a_gross_investment_income"))).toBe(15200);
    expect(run.value(line("5_investment_expenses"))).toBe(1000);
    // 15,200 − 4,870 + 1,570 − 1,000.
    expect(run.value(line("8_investment_interest_deduction"))).toBe(10900);
  });

  it("leaves out a nonpassive royalty, and waits on a royalty's activity answer", () => {
    const nonpassive = evaluate({ [ROYALTY]: royalty("nonpassive") });
    expect(nonpassive.value(line("4a_gross_investment_income"))).toBe(5200);
    const unanswered = evaluate({ [ROYALTY]: royalty(undefined) });
    expect(unanswered.value(line("4a_gross_investment_income"))).toBeUndefined();
    expect(unanswered.pending.pendingFacts).toContain(ROYALTY);
  });
});

/* A child whose only income is $5,400 of qualified dividends, reported on the parents' return. */
const CHILD = {
  [makeDependentFactKey("fred")]: {
    firstName: "Fred",
    lastName: "Doe",
    relationship: "Son",
    dob: "06/15/2019",
    monthsLivedWithYou: 12,
  },
  [makeChildInvestmentIncomeFactKey("fred")]: {
    ordinaryDividends: 5400,
    qualifiedDividends: 5400,
    estimatedTaxPaid: false,
    hadOtherIncome: false,
  },
};

describe("4952-F6: a child's qualified dividends (Form 8814 line 9) can be elected", () => {
  it("adds line 9 to lines 4a and 4b, so line 4c keeps it out and line 4g can take it", () => {
    const run = evaluate(CHILD, { "decisions.scope.must_file_8814": true });
    const line9 = run.value("form-8814.0.line.9_qualified_dividends_to_report") as number;
    expect(line9).toBeGreaterThan(0);
    expect(run.value(line("4b_qualified_dividends"))).toBe(4870 + line9);
    expect(run.value(line("4c_income_less_qualified_dividends"))).toBe(330);
  });
});
