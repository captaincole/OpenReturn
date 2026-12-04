/*
 * Sales that a Form 1099-DIV liquidation distribution (boxes 9 and 10) or a
 * Form 1099-S reports (federal/schedule-d/saleDocuments.ts), on the synthetic
 * arinvar return with its own sales, carryovers and capital gain
 * distributions taken out.
 */

import { describe, expect, it } from "vitest";
import {
  makeForm1099SFactKey,
  makeLiquidationDistributionFactKey,
  realEstateSaleKeyForForm,
  type Form1099SFactValue,
  type LiquidationDistributionFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { arinvarScenario as base } from "../../../scenarios/synthetic/arinvar/index.js";

const isTrade = (fact: TaxFactRow) => fact.key.includes(".trades.");
const dividendFact = base.facts.find((fact) => fact.key.endsWith(".dividends"))!;

const withBoxes = (change: Record<string, number | undefined>): TaxFactRow => ({
  ...dividendFact,
  value: {
    ...(dividendFact.value as object),
    box2a: undefined,
    box2b: undefined,
    box2d: undefined,
    ...change,
  },
});

const otherFacts = base.facts.filter(
  (fact) => !isTrade(fact) && fact.category !== "capital_gains" && fact !== dividendFact,
);
const decisions = base.decisions.filter(
  (row) => !row.decisionKey.endsWith(".form_8949_box") && !row.decisionKey.includes("reportable"),
);

const answerFact = (value: LiquidationDistributionFactValue): TaxFactRow => ({
  ...dividendFact,
  id: "f-liquidation",
  category: "capital_gains",
  key: makeLiquidationDistributionFactKey(dividendFact.key),
  value,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-d-sale-documents", taxYear: base.taxYear },
    facts: [...otherFacts, ...facts],
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { field, value, files, line: (id: string) => value("schedule-d", id), result };
}

const block = { shares: 100, dateAcquired: "01/02/2015", basis: 4000 };
const answer = (change: Partial<LiquidationDistributionFactValue>) =>
  answerFact({
    dateOfDistribution: "06/30/2025",
    finalDistribution: false,
    blocks: [block],
    ...change,
  });

describe("schedule-d-F16: Form 1099-DIV boxes 9 and 10 (liquidation distributions)", () => {
  it("files Schedule D and asks for the shareholder's answer; lines 7, 15 and 16 wait", () => {
    const run = evaluate([withBoxes({ box9: 10000 })]);
    expect(run.files("schedule-d")).toBe(true);
    expect(pendingInputs(run.result).pendingFacts).toContain(
      makeLiquidationDistributionFactKey(dividendFact.key),
    );
    expect(run.line("1.line.16_combined_gain_loss")).toBeUndefined();
    expect(run.field("schedule-d", "1.line.16_combined_gain_loss")).not.toMatchObject({
      unsupported: true,
    });
  });

  /* Pub. 550: a gain once the basis is recovered, long-term by the holding period. */
  it("reports the part above the basis as a box F sale: 10,000 − 4,000", () => {
    const run = evaluate([withBoxes({ box9: 7000, box10: 3000 }), answer({})]);
    expect(run.line("0.line.10_proceeds")).toBe(10000);
    expect(run.line("0.line.10_cost")).toBe(4000);
    expect(run.line("0.line.10_gain_loss")).toBe(6000);
    expect(run.value("form-1040", "line.7a")).toBe(6000);
  });

  it("reports nothing while the distributions have not recovered the basis", () => {
    const run = evaluate([withBoxes({ box9: 3000 }), answer({})]);
    expect(run.files("schedule-d")).toBe(false);
    expect(run.value("form-1040", "line.7a")).toBeUndefined();
  });

  it("reports the loss with the final distribution", () => {
    const run = evaluate([withBoxes({ box9: 3000 }), answer({ finalDistribution: true })]);
    expect(run.line("0.line.10_gain_loss")).toBe(-1000);
    expect(run.line("1.line.21_allowable_loss")).toBe(1000);
  });

  it("divides the distribution among the blocks by their shares", () => {
    const blocks = [
      { shares: 75, dateAcquired: "01/02/2015", basis: 1000 },
      { shares: 25, dateAcquired: "03/03/2025", basis: 1000 },
    ];
    const run = evaluate([withBoxes({ box9: 8000 }), answer({ blocks })]);
    // 6,000 − 1,000 on the long-term block; 2,000 − 1,000 on the short-term one (box C).
    expect(run.line("0.line.10_gain_loss")).toBe(5000);
    expect(run.line("0.line.3_gain_loss")).toBe(1000);
  });
});

describe("schedule-d-F6: a Form 1099-S that no sale reports", () => {
  const form: Form1099SFactValue = {
    filerName: "Test Title Co",
    box1: "2025-05-01",
    box2: 600000,
    box3: "1 Main St",
  };
  const form1099S: TaxFactRow = {
    ...dividendFact,
    id: "f-1099s",
    category: "other",
    key: makeForm1099SFactKey("test-title", "home"),
    value: form,
  };

  /* Law audit 8949-F10: the sale is a fact the engine asks for (realEstateSale.ts). */
  it("files Schedule D, asks for the sale, and lines 15 and 16 wait for it", () => {
    const run = evaluate([withBoxes({}), form1099S]);
    expect(run.files("schedule-d")).toBe(true);
    expect(pendingInputs(run.result).pendingFacts).toContain(
      realEstateSaleKeyForForm(form1099S.key),
    );
    expect(run.line("1.line.16_combined_gain_loss")).toBeUndefined();
    expect(run.line("0.line.15_net_long_term_gain_loss")).toBeUndefined();
  });

  it("is no gap when another sale names the form", () => {
    const named: TaxFactRow = {
      ...dividendFact,
      id: "f-named",
      category: "other",
      key: "note.named",
      value: { form1099SKey: form1099S.key },
    };
    const run = evaluate([withBoxes({}), form1099S, named]);
    expect(run.files("schedule-d")).toBe(false);
  });
});
