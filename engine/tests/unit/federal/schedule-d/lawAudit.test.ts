/*
 * The law audit's Schedule D findings (docs/law-audit/fixes/schedule-d.md), on
 * the synthetic arinvar return: who files Schedule D, column (h) with a
 * column (g) adjustment, and the K-1 and Form 1099-DIV amounts of Part III.
 */

import { describe, expect, it } from "vitest";
import {
  makeCasualtyEventFactKey,
  makeForm8949BoxDecisionKey,
  makeK1HoldingFactKey,
  makeSCorporationK1FactKey,
  makeTradeFactKey,
  type CasualtyEventFactValue,
  type K1HoldingFactValue,
  type SCorporationK1FactValue,
  type TradeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { arinvarScenario as base } from "../../../scenarios/synthetic/arinvar/index.js";
import { berelainScenario as berelain } from "../../../scenarios/synthetic/berelain/index.js";

const isTrade = (fact: TaxFactRow) => fact.key.includes(".trades.");
const isBoxDecision = (row: AIDecisionRow) => row.decisionKey.endsWith(".form_8949_box");
const template = base.facts.find(isTrade)!;

const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const boxDecision = (tradeId: string, box: string): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key: makeForm8949BoxDecisionKey(tradeId),
    decision: box,
    rationale: "test",
  });

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  taxYear = base.taxYear,
) {
  const result = evaluateScenario({
    filing: { id: "schedule-d-law-audit", taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { result, field, value, line: (id: string) => value("schedule-d", id) };
}

/* The arinvar return with its 1099-DIV boxes changed. */
const dividendsWith = (facts: TaxFactRow[], change: Record<string, number | undefined>) =>
  facts.map((each) =>
    each.key.endsWith(".dividends")
      ? { ...each, value: { ...(each.value as object), ...change } }
      : each,
  );

/* The arinvar return with no sale, no carryover and no Form 1099-DIV capital gain. */
const noCapitalItems = dividendsWith(
  base.facts.filter((each) => !isTrade(each) && each.category !== "capital_gains"),
  { box2a: undefined, box2b: undefined, box2d: undefined },
);
const noSaleDecisions = base.decisions.filter(
  (row) => !isBoxDecision(row) && !row.decisionKey.includes("reportable_sales"),
);

describe("schedule-d-F1: column (h) adds the column (g) adjustment", () => {
  /*
   * irs-1040sd-inst-2025::sec::certain-nondeductible-losses::b04: "Enter $1,000
   * in column (d) and $5,000 in column (e) ... enter "L" in column (f) and
   * $4,000 ... in column (g). In column (h), enter -0-".
   */
  it("enters -0- on line 1b for the nondeductible loss, and no loss on line 21", () => {
    const trade: TradeFactValue = {
      tradeId: "l1",
      description: "100 sh RELATED CO",
      dateAcquired: "01/02/2025",
      dateSold: "06/02/2025",
      proceeds: 1000,
      costBasis: 5000,
      adjustmentCode: "L",
      adjustmentAmount: 4000,
    };
    const run = evaluate(
      [...noCapitalItems, fact("investment_income", makeTradeFactKey("b", "l1"), trade)],
      [...noSaleDecisions, boxDecision("l1", "partI.boxA")],
    );
    expect(run.line("0.line.1b_adjustments")).toBe(4000);
    expect(run.line("0.line.1b_gain_loss")).toBe(0);
    expect(run.line("1.line.16_combined_gain_loss")).toBe(0);
    expect(run.line("1.line.21_allowable_loss")).toBeUndefined();
  });
});

describe("schedule-d-F2: Form 1099-DIV box 2b or 2d files Schedule D", () => {
  /*
   * irs-1040-inst-2025::sec::line-7a::b01, Exception 1: no Schedule D only when
   * "None of the Form(s) 1099-DIV ... have an amount in box 2b ... or box 2d".
   */
  it("files Schedule D for box 2b, and line 19 takes it", () => {
    const run = evaluate(
      dividendsWith(noCapitalItems, { box2a: 10000, box2b: 4000 }),
      noSaleDecisions,
    );
    expect(run.result.forms.get("schedule-d")?.mustFile).toMatchObject({ ok: true, value: true });
    expect(run.value("form-1040", "line.7b_schedule_d_not_required")).toBeUndefined();
    expect(run.line("0.line.13_capital_gain_distributions")).toBe(10000);
    expect(run.line("1.line.19_unrecaptured_sec1250_gain")).toBe(4000);
    expect(run.line("1.line.20_use_qual_div_worksheet_no")).toBe(true);
    expect(run.value("form-1040", "line.7a")).toBe(10000);
  });

  it("files Schedule D for box 2d, and line 18 takes it", () => {
    const run = evaluate(
      dividendsWith(noCapitalItems, { box2a: 10000, box2d: 4000 }),
      noSaleDecisions,
    );
    expect(run.value("form-1040", "line.7b_schedule_d_not_required")).toBeUndefined();
    expect(run.line("1.line.18_rate_gain_worksheet_amount")).toBe(4000);
  });

  it("keeps Exception 1 for box 2a alone", () => {
    const run = evaluate(dividendsWith(noCapitalItems, { box2a: 10000 }), noSaleDecisions);
    expect(run.value("form-1040", "line.7b_schedule_d_not_required")).toBe(true);
    expect(run.value("form-1040", "line.7a")).toBe(10000);
  });
});

describe("schedule-d-F3: a Form 4684 net gain alone files Schedule D", () => {
  it("files Schedule D and puts the long-term gain on line 11 and Form 1040 line 7a", () => {
    const event: CasualtyEventFactValue = {
      description: "Theft",
      date: "05/01/2025",
      federallyDeclaredDisaster: false,
      qualifiedDisasterLoss: false,
      properties: [
        {
          type: "Jewelry",
          dateAcquired: "01/01/2010",
          costBasis: 1000,
          reimbursement: 11000,
          reimbursementReceived: 11000,
          gainNotRecognized: 0,
          fairMarketValueBefore: 12000,
          fairMarketValueAfter: 0,
          heldMoreThanOneYear: true,
          collectible: false,
        },
      ],
    };
    const run = evaluate(
      [...noCapitalItems, fact("other", makeCasualtyEventFactKey("theft"), event)],
      noSaleDecisions,
    );
    expect(run.line("0.line.11_long_term_gain_other_forms")).toBe(10000);
    expect(run.value("form-1040", "line.7a")).toBe(10000);
  });
});

describe("schedule-d-F18: an S corporation's K-1 boxes 8b and 8c reach lines 18 and 19", () => {
  const k1: SCorporationK1FactValue = {
    form: "1120-S",
    entityName: "Test S Corp",
    entityEin: "00-0001120",
    finalK1: false,
    amendedK1: false,
    allocationPercent: 10,
    sharesAtStart: 100,
    sharesAtEnd: 100,
    boxes: [
      { box: "8a", amount: 20000 },
      { box: "8b", amount: 3000 },
      { box: "8c", amount: 5000 },
    ],
  };
  const holding: K1HoldingFactValue = {
    owner: "taxpayer",
    materiallyParticipated: true,
    allInvestmentAtRisk: true,
    stockBasisAtStart: 100_000,
    stockAcquiredAs: "purchased",
  };
  const withK1 = (facts: TaxFactRow[]) => [
    ...facts,
    {
      ...facts[0]!,
      id: "f-k1",
      category: "k1",
      key: makeSCorporationK1FactKey("test-s"),
      value: k1,
    },
    {
      ...facts[0]!,
      id: "f-hold",
      category: "k1",
      key: makeK1HoldingFactKey("test-s"),
      value: holding,
    },
  ];

  it("adds box 8b to the 28% Rate Gain Worksheet line 4 (line 18)", () => {
    const run = evaluate(withK1(base.facts));
    expect(run.line("0.line.12_net_long_term_passthrough")).toBe(20000);
    expect(run.line("1.line.18_rate_gain_worksheet_amount")).toBe(17850 + 3000);
  });

  /*
   * Worksheet line 5 is one of lines 1 through 9, which the worksheet skips
   * without a Form 4797 line 7 gain (::b01): the berelain return has one.
   */
  it("adds box 8c to the Unrecaptured Section 1250 Gain Worksheet line 5 (line 19)", () => {
    const facts = berelain.facts;
    const run = evaluate(withK1(facts), berelain.decisions, berelain.taxYear);
    expect(run.line("1.line.19_unrecaptured_sec1250_gain")).toBe(38460 + 5000);
  });
});

describe("schedule-d-F4: line 20 with a Form 1099-DIV box 2b and no Form 4797", () => {
  /*
   * The finding's example: a long-term stock gain files Schedule D (line 17
   * Yes) and box 2b goes on line 19, so line 20 is No and Form 1040 line 16
   * takes the Schedule D Tax Worksheet (irs-1040sd-face-2025::sec::face-part-iii).
   */
  it("enters box 2b on line 19, answers line 20 No, and taxes it above the 15% rate", () => {
    const trade: TradeFactValue = {
      tradeId: "lt1",
      description: "100 sh TEST CO",
      dateAcquired: "01/02/2020",
      dateSold: "06/02/2025",
      proceeds: 15000,
      costBasis: 10000,
    };
    const facts = [
      ...dividendsWith(noCapitalItems, { box2a: 10000, box2b: 4000 }),
      fact("investment_income", makeTradeFactKey("b", "lt1"), trade),
    ];
    const run = evaluate(facts, [...noSaleDecisions, boxDecision("lt1", "partII.boxD")]);
    expect(run.line("1.line.17_both_gains_yes")).toBe(true);
    expect(run.line("1.line.19_unrecaptured_sec1250_gain")).toBe(4000);
    expect(run.line("1.line.20_use_qual_div_worksheet_no")).toBe(true);
    const without2b = evaluate(
      [...dividendsWith(noCapitalItems, { box2a: 10000 }), facts.at(-1)!],
      [...noSaleDecisions, boxDecision("lt1", "partII.boxD")],
    );
    expect(without2b.line("1.line.20_use_qual_div_worksheet_yes")).toBe(true);
    expect(run.value("form-1040", "line.16") as number).toBeGreaterThan(
      without2b.value("form-1040", "line.16") as number,
    );
  });

  it("leaves line 20 unanswered when line 16 is a loss, a K-1 28% gain or not", () => {
    const trade: TradeFactValue = {
      tradeId: "loss1",
      description: "100 sh TEST CO",
      dateAcquired: "01/02/2020",
      dateSold: "06/02/2025",
      proceeds: 1000,
      costBasis: 30000,
    };
    const run = evaluate(
      [
        ...dividendsWith(noCapitalItems, { box2a: 1000, box2d: 500 }),
        fact("investment_income", makeTradeFactKey("b", "loss1"), trade),
      ],
      [...noSaleDecisions, boxDecision("loss1", "partII.boxD")],
    );
    expect(run.line("1.line.21_allowable_loss")).toBe(3000);
    expect(run.field("schedule-d", "1.line.20_use_qual_div_worksheet_yes")).not.toMatchObject({
      unsupported: true,
    });
    expect(run.line("1.line.20_use_qual_div_worksheet_no")).toBeUndefined();
  });
});
