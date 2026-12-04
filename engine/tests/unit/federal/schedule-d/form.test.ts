/*
 * Schedule D on a whole return, from the synthetic arinvar return: the
 * examples of the instructions for column (h) and lines 1a and 8a, line 17's
 * No, lines 18 and 19 with their worksheets, line 20 and Form 1040 line 16,
 * Form 4684's net gain on lines 4 and 11, and "no facts, nothing changes".
 */

import { describe, expect, it } from "vitest";
import {
  COLLECTIBLES_GAIN_OTHER_FORMS_KEY,
  makeCasualtyEventFactKey,
  makeForm8949BoxDecisionKey,
  makeTradeFactKey,
  type CasualtyEventFactValue,
  type TradeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { arinvarScenario as base } from "../../../scenarios/synthetic/arinvar/index.js";

const isTrade = (fact: TaxFactRow) => fact.key.includes(".trades.");
const isBoxDecision = (row: AIDecisionRow) => row.decisionKey.endsWith(".form_8949_box");
const template = base.facts.find(isTrade)!;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const tradeFact = (trade: TradeFactValue): TaxFactRow => ({
  ...template,
  id: `f-${trade.tradeId}`,
  key: makeTradeFactKey("test-broker", trade.tradeId),
  value: trade,
});

/* The arinvar return with its sales replaced by these, each in its box. */
function withSales(sales: Array<[string, Partial<TradeFactValue>]>, extra: TaxFactRow[] = []) {
  const trades = sales.map(([box, trade], index) => ({
    box,
    trade: {
      tradeId: `t${index}`,
      description: "TEST CO",
      quantity: 1,
      dateAcquired: box.startsWith("partII") ? "01/02/2020" : "01/02/2025",
      dateSold: "06/02/2025",
      proceeds: 0,
      ...trade,
    },
  }));
  return evaluate(
    [
      ...base.facts.filter((fact) => !isTrade(fact)),
      ...trades.map(({ trade }) => tradeFact(trade)),
      ...extra,
    ],
    [
      ...base.decisions.filter((row) => !isBoxDecision(row)),
      ...trades.map(({ box, trade }) => decision(makeForm8949BoxDecisionKey(trade.tradeId), box)),
    ],
  );
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-d-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("schedule-d", id);
  return { field, value, line };
}

const withFact = (key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category: "capital_gains",
  key,
  value,
});

const dividendsWith = (change: Record<string, number | undefined>) =>
  base.facts.map((fact) =>
    fact.key.endsWith(".dividends")
      ? { ...fact, value: { ...(fact.value as object), ...change } }
      : fact,
  );

describe("column (h) examples (irs-1040sd-inst-2025::sec::example-3-adjustment::b01, b02)", () => {
  it.each([
    // label, proceeds, basis, adjustment, (g), (h)
    ["Example 1—gain", 6000, 2000, undefined, 0, 4000],
    ["Example 2—loss", 6000, 8000, undefined, 0, -2000],
    ["Example 3—adjustment", 6000, 2000, -1000, -1000, 3000],
  ] as Array<[string, number, number, number | undefined, number, number]>)(
    "%s",
    (_, proceeds, costBasis, adjustmentAmount, columnG, columnH) => {
      /*
       * Examples 1 and 2 have no adjustment, so no column (f) code; a code B with
       * box A and no amount is a Form 8949 gap (8949/lines.ts rowAdjustment).
       */
      const adjustmentCode = adjustmentAmount === undefined ? undefined : "B";
      const run = withSales([
        ["partI.boxA", { proceeds, costBasis, adjustmentCode, adjustmentAmount }],
      ]);
      expect(run.line("0.line.1b_adjustments")).toBe(columnG);
      expect(run.line("0.line.1b_gain_loss")).toBe(columnH);
    },
  );
});

describe("lines 1a and 8a (irs-1040sd-inst-2025::sec::example-1-basis-reported-to::b01, b02)", () => {
  it("reports Example 1's two sales on line 8b, and line 8a stays blank (schedule-d-1)", () => {
    const run = withSales([
      ["partII.boxD", { proceeds: 6000, costBasis: 2000 }],
      ["partII.boxD", { proceeds: 5000, costBasis: 3000 }],
    ]);
    expect([
      run.line("0.line.8b_proceeds"),
      run.line("0.line.8b_cost"),
      run.line("0.line.8b_gain_loss"),
    ]).toEqual([11000, 5000, 6000]);
    expect(run.line("0.line.8b_adjustments")).toBe(0);
    expect(run.line("0.line.8a_proceeds")).toBeUndefined();
    expect(run.line("0.line.1a_gain_loss")).toBeUndefined();
  });
});

describe("line 17", () => {
  it("is No when line 16 is a gain and line 15 is not", () => {
    const run = withSales([["partI.boxA", { proceeds: 20000, costBasis: 5000 }]], []);
    expect(run.line("0.line.15_net_long_term_gain_loss")).toBe(2500);
    expect(run.line("1.line.17_both_gains_yes")).toBe(true);
    const noLongTerm = evaluate(
      [
        ...dividendsWith({ box2a: undefined, box2b: undefined, box2d: undefined }).filter(
          (fact) => !isTrade(fact),
        ),
        tradeFact({
          tradeId: "s",
          description: "TEST",
          dateSold: "06/02/2025",
          proceeds: 9000,
          costBasis: 1000,
        }),
      ],
      [
        ...base.decisions.filter((row) => !isBoxDecision(row)),
        decision(makeForm8949BoxDecisionKey("s"), "partI.boxA"),
      ],
    );
    // Line 15 is the (500) carryover alone: not a gain.
    expect(noLongTerm.line("0.line.15_net_long_term_gain_loss")).toBe(-500);
    expect(noLongTerm.line("1.line.16_combined_gain_loss")).toBe(6500);
    expect(noLongTerm.line("1.line.17_both_gains_no")).toBe(true);
    expect(noLongTerm.line("1.line.17_both_gains_yes")).toBeUndefined();
    // "No. Skip lines 18 through 21, and go to line 22."
    expect(noLongTerm.line("1.line.18_rate_gain_worksheet_amount")).toBeUndefined();
    expect(noLongTerm.line("1.line.20_use_qual_div_worksheet_yes")).toBeUndefined();
    expect(noLongTerm.line("1.line.22_qualified_dividends_yes")).toBe(true);
  });

  it("is skipped when line 16 is a loss", () => {
    const run = withSales([["partII.boxD", { proceeds: 1000, costBasis: 40000 }]]);
    expect(run.line("1.line.16_combined_gain_loss")).toBeLessThan(0);
    expect(run.line("1.line.17_both_gains_yes")).toBeUndefined();
    expect(run.line("1.line.17_both_gains_no")).toBeUndefined();
    expect(run.line("1.line.21_allowable_loss")).toBe(3000);
  });
});

describe("lines 18 through 20 on the arinvar return", () => {
  const run = evaluate(base.facts);

  it("figures both worksheets and sends the tax to the Schedule D Tax Worksheet", () => {
    expect(run.line("1.line.18_rate_gain_worksheet_amount")).toBe(17850);
    expect(run.line("1.line.19_unrecaptured_sec1250_gain")).toBe(1200);
    expect(run.line("1.line.20_use_qual_div_worksheet_no")).toBe(true);
    // Schedule D Tax Worksheet line 47: the tax on 145,300 plus 15% of 12,750.
    expect(run.value("form-1040", "line.16")).toBe(29632);
  });

  it("figures the Schedule D Tax Worksheet for line 18 alone (no 1099-DIV box 2b)", () => {
    const only18 = evaluate(dividendsWith({ box2b: undefined }));
    expect(only18.line("1.line.19_unrecaptured_sec1250_gain")).toBeUndefined();
    expect(only18.line("1.line.18_rate_gain_worksheet_amount")).toBe(17850);
    // The QDCG worksheet would give $27,917; the 28% gain is taxed at 24% here.
    expect(only18.value("form-1040", "line.16")).toBe(29524);
  });

  it("figures line 19 without Form 4797: worksheet lines 1 through 9 skipped", () => {
    const noCollectibles = dividendsWith({ box2d: undefined }).map((fact) =>
      isTrade(fact)
        ? { ...fact, value: { ...(fact.value as TradeFactValue), adjustmentCode: "E" } }
        : fact,
    );
    const only19 = evaluate(noCollectibles);
    expect(only19.line("1.line.18_rate_gain_worksheet_amount")).toBeUndefined();
    // Line 13 is 1,200; line 17 is the (2,050) on line 7 and the (500) carryover: line 18 is 0.
    expect(only19.line("1.line.19_unrecaptured_sec1250_gain")).toBeUndefined();
    const noCarryover = evaluate(
      noCollectibles.filter((fact) => !fact.key.includes("loss_carryover")),
    );
    // Line 7 is now (1,050): 1,200 − 1,050.
    expect(noCarryover.line("0.line.7_net_short_term_gain_loss")).toBe(-1050);
    expect(noCarryover.line("1.line.19_unrecaptured_sec1250_gain")).toBe(150);
    expect(noCarryover.line("1.line.20_use_qual_div_worksheet_no")).toBe(true);
  });

  it("adds the stated collectibles part of other forms on worksheet line 3", () => {
    const stated = evaluate([...base.facts, withFact(COLLECTIBLES_GAIN_OTHER_FORMS_KEY, 2500)]);
    expect(stated.line("1.line.18_rate_gain_worksheet_amount")).toBe(20350);
  });

  it("takes 1/3 of a 75% section 1202 exclusion on worksheet line 2", () => {
    const qsb = withSales([
      [
        "partII.boxE",
        {
          proceeds: 40000,
          costBasis: 8000,
          adjustmentCode: "Q",
          adjustmentAmount: -24000,
          dateAcquired: "03/15/2010",
        },
      ],
    ]);
    expect(qsb.line("0.line.9_adjustments")).toBe(-24000);
    expect(qsb.line("0.line.9_gain_loss")).toBe(8000);
    // Worksheet: 8,000 (line 2) + 400 (line 4) − 500 (line 5) − 1,000 (line 6: line 7 is the carryover).
    expect(qsb.line("1.line.18_rate_gain_worksheet_amount")).toBe(6900);
  });

  it("is Yes on line 20 with no 28% or section 1250 gain", () => {
    const none = evaluate(
      dividendsWith({ box2b: undefined, box2d: undefined }).map((fact) =>
        isTrade(fact)
          ? { ...fact, value: { ...(fact.value as TradeFactValue), adjustmentCode: "E" } }
          : fact,
      ),
    );
    expect(none.line("1.line.18_rate_gain_worksheet_amount")).toBeUndefined();
    expect(none.line("1.line.19_unrecaptured_sec1250_gain")).toBeUndefined();
    expect(none.line("1.line.20_use_qual_div_worksheet_yes")).toBe(true);
  });
});

describe("lines 4 and 11 with Form 4684", () => {
  const theft = (reimbursement: number): TaxFactRow => {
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
          reimbursement,
          reimbursementReceived: reimbursement,
          gainNotRecognized: 0,
          gainNotRecognized: 0,
          fairMarketValueBefore: 3000,
          fairMarketValueAfter: 0,
        },
      ],
    };
    return {
      ...template,
      id: "f-theft",
      category: "other",
      key: makeCasualtyEventFactKey("theft"),
      value: event,
    };
  };

  /*
   * irs-4684-inst-2025::sec::line-15::b01: a net gain goes in two parts, the
   * short-term one on line 4 and the long-term one on line 11.
   */
  it("wait for the holding period with a net gain, then take the long-term part on line 11", () => {
    const waiting = evaluate([...base.facts, theft(3000)]);
    expect(waiting.value("schedule-d", "0.line.11_long_term_gain_other_forms")).toBeUndefined();
    expect(waiting.field("schedule-d", "0.line.11_long_term_gain_other_forms")).not.toMatchObject({
      unsupported: true,
    });
    const answered = theft(3000);
    const event = answered.value as CasualtyEventFactValue;
    const held = {
      ...answered,
      value: {
        ...event,
        properties: event.properties.map((each) => ({
          ...each,
          heldMoreThanOneYear: true,
          collectible: false,
        })),
      },
    };
    const run = evaluate([...base.facts, held]);
    expect(run.value("schedule-d", "0.line.4_short_term_gain_other_forms")).toBeUndefined();
    expect(run.value("schedule-d", "0.line.11_long_term_gain_other_forms")).toBe(2000);
  });

  it("stay blank with a net loss: Form 4684 sends Schedule D nothing", () => {
    const run = evaluate([...base.facts, theft(0)]);
    expect(run.line("0.line.4_short_term_gain_other_forms")).toBeUndefined();
    expect(run.field("schedule-d", "0.line.11_long_term_gain_other_forms")).not.toMatchObject({
      unsupported: true,
    });
  });
});

describe("no facts, nothing changes", () => {
  it("files no Schedule D without a sale, a distribution or a carryover", () => {
    const run = evaluate(
      dividendsWith({ box2a: undefined, box2b: undefined, box2d: undefined }).filter(
        (fact) => !isTrade(fact) && fact.category !== "capital_gains",
      ),
      base.decisions.filter(
        (row) => !isBoxDecision(row) && !row.decisionKey.includes("reportable_sales"),
      ),
    );
    expect(run.line("1.line.16_combined_gain_loss")).toBeUndefined();
    expect(run.value("form-1040", "line.7a")).toBeUndefined();
  });
});
