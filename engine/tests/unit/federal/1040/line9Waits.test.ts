/*
 * Form 1040 line 9 ("Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8") and line
 * 11a ("Subtract line 10 from line 9") wait while a line they add waits for an
 * answer: a blank that waits is not 0 (sumWhenAllKnown). A line that is blank
 * because nothing applies still adds nothing.
 */

import { describe, expect, it } from "vitest";
import {
  ADJUSTMENT_KEYS,
  makeLiquidationDistributionFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { arinvarScenario } from "../../../scenarios/synthetic/arinvar/index.js";
import { caralineScenario } from "../../../scenarios/synthetic/caraline/index.js";

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[], taxYear: number) {
  const result = evaluateScenario({
    filing: { id: "form-1040-line-9-waits", taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const value = (formId: string, line: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value, pending: pendingInputs(result).pendingFacts };
}

describe("line 9 waits while line 1z has a part that waits", () => {
  const base = caralineScenario;
  const identity = base.facts.filter((fact) => fact.category === "identity");
  const template = base.facts[0]!;
  const w2 = (slug: string, change: Partial<W2FactValue>): TaxFactRow => ({
    ...template,
    id: `f-${slug}`,
    category: "wages",
    key: makeW2FactKey(slug),
    value: {
      owner: "taxpayer",
      employerName: slug,
      employerEin: "00-0000303",
      box1: 40000,
      box2: 4000,
      box3: 40000,
      box5: 40000,
      ...change,
    } satisfies W2FactValue,
  });

  it("two W-2s, one with box 11 and no answer: line 1a waits, and line 9 with it", () => {
    const facts = [...identity, w2("shop", {}), w2("old-mill", { box1: 15000, box11: 15000 })];
    const run = evaluate(facts, base.decisions, base.taxYear);
    expect(run.value("form-1040", "line.1a")).toBeUndefined();
    expect(run.value("form-1040", "line.9")).toBeUndefined();
  });

  it("the W-2 with no box 11 alone: line 9 is its wages", () => {
    const run = evaluate([...identity, w2("shop", {})], base.decisions, base.taxYear);
    expect(run.value("form-1040", "line.9")).toBe(40000);
  });
});

describe("line 9 waits while line 7a waits on Schedule D", () => {
  const base = arinvarScenario;
  const isTrade = (fact: TaxFactRow) => fact.key.includes(".trades.");
  const dividendFact = base.facts.find((fact) => fact.key.endsWith(".dividends"))!;
  const others = base.facts.filter(
    (fact) => !isTrade(fact) && fact.category !== "capital_gains" && fact !== dividendFact,
  );
  const decisions = base.decisions.filter(
    (row) => !row.decisionKey.endsWith(".form_8949_box") && !row.decisionKey.includes("reportable"),
  );
  const liquidation: TaxFactRow = {
    ...dividendFact,
    value: {
      ...(dividendFact.value as object),
      box2a: undefined,
      box2b: undefined,
      box2d: undefined,
      box9: 10000,
    },
  };

  it("a liquidation distribution with no answer: line 7a and line 9 wait", () => {
    const run = evaluate([...others, liquidation], decisions, base.taxYear);
    expect(run.pending).toContain(makeLiquidationDistributionFactKey(dividendFact.key));
    expect(run.value("form-1040", "line.7a")).toBeUndefined();
    expect(run.value("form-1040", "line.9")).toBeUndefined();
  });
});

describe("line 11a waits while line 10 waits", () => {
  const base = caralineScenario;
  const template = base.facts[0]!;
  const alimony: TaxFactRow = {
    ...template,
    id: "f-alimony-paid",
    category: "other",
    key: ADJUSTMENT_KEYS.alimonyPaid,
    value: 12000,
  };

  it("alimony paid with no agreement date: Schedule 1 line 26 and lines 10 and 11a wait", () => {
    const run = evaluate([...base.facts, alimony], base.decisions, base.taxYear);
    expect(run.pending).toContain(ADJUSTMENT_KEYS.alimonyPaidAgreementDate);
    expect(run.value("form-1040", "line.10")).toBeUndefined();
    expect(run.value("form-1040", "line.11a")).toBeUndefined();
  });
});
