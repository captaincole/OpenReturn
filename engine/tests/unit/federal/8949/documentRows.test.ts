/*
 * Form 8949 rows that a document other than Form 1099-B or 1099-DA gives
 * (law audit 8949-F8, F9, F10): a Form 1099-DIV box 3 nondividend
 * distribution above the basis, a charitable gift annuity's Form 1099-R box 3,
 * and a sale of real estate that a Form 1099-S reports. The base is the
 * synthetic arinvar return with its own sales, carryovers and capital gain
 * distributions taken out.
 */

import { describe, expect, it } from "vitest";
import {
  makeNondividendDistributionFactKey,
  type NondividendDistributionFactValue,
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

const factOf = (id: string, key: string, category: string, value: unknown): TaxFactRow => ({
  ...dividendFact,
  id,
  key,
  category,
  value,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8949-document-rows", taxYear: base.taxYear },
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

const nondividend = (value: NondividendDistributionFactValue): TaxFactRow =>
  factOf(
    "f-nondividend",
    makeNondividendDistributionFactKey(dividendFact.key),
    "capital_gains",
    value,
  );

/*
 * "After you have recovered your entire cost (or other basis) in a share, any
 * later nondividend distribution allocable to that share is taxable as a
 * capital gain"; "Enter the taxable part of the distribution in columns (d)
 * and (h)" (irs-8949-inst-2025::sec::part-ii::b13, b14).
 */
describe("8949-F9: a Form 1099-DIV box 3 nondividend distribution", () => {
  const exhausted = { shares: 100, dateAcquired: "01/02/2015", basis: 0 };

  it("asks for the shareholder's blocks; Schedule D waits", () => {
    const run = evaluate([withBoxes({ box3: 2000 })]);
    expect(run.files("schedule-d")).toBe(true);
    expect(pendingInputs(run.result).pendingFacts).toContain(
      makeNondividendDistributionFactKey(dividendFact.key),
    );
    expect(run.line("1.line.16_combined_gain_loss")).toBeUndefined();
  });

  it("a $2,000 distribution on stock with $0 basis left is a $2,000 long-term gain, box F", () => {
    const run = evaluate([
      withBoxes({ box3: 2000 }),
      nondividend({ dateOfDistribution: "09/15/2025", blocks: [exhausted] }),
    ]);
    expect(run.value("form-8949", "1.part2.box_f_long_term_not_on_1099b")).toBe(true);
    expect(run.value("form-8949", "1.part2.row1_description")).toBe(
      (dividendFact.value as { payerName: string }).payerName,
    );
    expect(run.value("form-8949", "1.part2.row1_proceeds")).toBe(2000);
    expect(run.value("form-8949", "1.part2.row1_cost_basis")).toBeUndefined();
    expect(run.value("form-8949", "1.part2.row1_gain_loss")).toBe(2000);
    expect(run.line("0.line.10_gain_loss")).toBe(2000);
    expect(run.value("form-1040", "line.7a")).toBe(2000);
  });

  it("reports only the part above the basis, and nothing while the basis covers it", () => {
    const partly = evaluate([
      withBoxes({ box3: 2000 }),
      nondividend({ dateOfDistribution: "09/15/2025", blocks: [{ ...exhausted, basis: 1500 }] }),
    ]);
    expect(partly.line("0.line.10_gain_loss")).toBe(500);
    const covered = evaluate([
      withBoxes({ box3: 2000 }),
      nondividend({ dateOfDistribution: "09/15/2025", blocks: [{ ...exhausted, basis: 5000 }] }),
    ]);
    expect(covered.files("schedule-d")).toBe(false);
    expect(covered.value("form-1040", "line.7a")).toBeUndefined();
  });

  it("takes a block's own part when the statement covers more than one stock", () => {
    const run = evaluate([
      withBoxes({ box3: 2000 }),
      nondividend({
        dateOfDistribution: "09/15/2025",
        blocks: [
          { shares: 10, dateAcquired: "01/02/2015", basis: 0, distribution: 1800 },
          { shares: 90, dateAcquired: "01/02/2015", basis: 1000, distribution: 200 },
        ],
      }),
    ]);
    expect(run.line("0.line.10_gain_loss")).toBe(1800);
  });
});
