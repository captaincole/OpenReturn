/*
 * Form 4797 law-audit findings on whole returns (docs/law-audit/fixes/4797.md):
 * the made-up taxpayers berelain (a Schedule C print shop) and mierin (passive
 * rentals) with their facts changed.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessPropertySaleFactKey,
  makeRentalFactKey,
  type BusinessFactValue,
  type BusinessPropertySaleFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionsWithPreparerStyle } from "../../../helpers/preparer.js";
import { berelainScenario } from "../../../scenarios/synthetic/berelain/index.js";
import { mierinScenario } from "../../../scenarios/synthetic/mierin/index.js";

type Scenario = typeof berelainScenario;

function evaluate(scenario: Scenario, change: (facts: TaxFactRow[]) => TaxFactRow[]) {
  const evaluated = evaluateScenario({
    filing: { id: scenario.name, taxYear: scenario.taxYear },
    facts: change(scenario.facts),
    decisions: decisionsWithPreparerStyle(scenario),
  });
  const field = (formId: string, fieldId: string) =>
    evaluated.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${fieldId}`)
      ?.result;
  const value = (formId: string, fieldId: string) => {
    const result = field(formId, fieldId);
    return result?.ok ? result.value : undefined;
  };
  const files = (formId: string) => {
    const form = evaluated.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { field, value, files };
}

const SCHEDULE_1_LINE_4 = "0.line.4";
const LINE_18B = "0.line.18b_redetermined_ordinary_gain_loss";

const isSale = (fact: TaxFactRow) => fact.key.startsWith("business_property_sale.");
const isRecapture = (fact: TaxFactRow) => fact.key.startsWith("section_179_recapture.");

/* A business truck sold at a $10,000 loss, held 3 years: Part I. */
const truck: BusinessPropertySaleFactValue = {
  description: "Box truck",
  kind: "section_1245",
  dateAcquired: "2022-03-01",
  dateSold: "2025-05-01",
  grossSalesPrice: 20000,
  costOrOtherBasis: 50000,
  depreciationAllowed: 20000,
};

/* Berelain's facts with only the truck sold, by her print shop, and her shop changed. */
const berelainWith =
  (change: (value: BusinessFactValue) => BusinessFactValue) => (facts: TaxFactRow[]) => {
    const template = facts.find(isSale)!;
    const sale = {
      ...template,
      key: makeBusinessPropertySaleFactKey("box-truck"),
      value: { ...truck, businessId: (template.value as { businessId: string }).businessId },
    };
    return [
      ...facts
        .filter((fact) => !isSale(fact) && !isRecapture(fact))
        .map((fact) =>
          fact.key.startsWith("business.") && fact.category === "self_employment"
            ? { ...fact, value: change(fact.value as BusinessFactValue) }
            : fact,
        ),
      sale,
    ];
  };

describe("4797-F2: a loss of an activity with some investment not at risk", () => {
  it("all at risk: the $10,000 loss reaches line 18b and Schedule 1 line 4", () => {
    const run = evaluate(
      berelainScenario,
      berelainWith((value) => value),
    );
    expect(run.value("form-4797", LINE_18B)).toBe(-10000);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_4)).toBe(-10000);
  });

  it("some not at risk: lines 7 to 18b and Schedule 1 line 4 are a gap, never the whole loss", () => {
    const run = evaluate(
      berelainScenario,
      berelainWith((value) => ({ ...value, allInvestmentAtRisk: false })),
    );
    const line4 = run.field("schedule-1", SCHEDULE_1_LINE_4);
    expect(line4).toMatchObject({ ok: false, unsupported: true });
    expect((line4 as { reason: string }).reason).toContain("Form 6198");
  });
});

describe("4797-F3: a passive activity's loss that Form 8582 does not take", () => {
  it("a passive Schedule C business with no Form 8582: a gap, not a $10,000 deduction", () => {
    const run = evaluate(
      berelainScenario,
      berelainWith((value) => ({ ...value, materiallyParticipated: false })),
    );
    expect(run.files("form-8582")).not.toBe(true);
    const line4 = run.field("schedule-1", SCHEDULE_1_LINE_4);
    expect(line4).toMatchObject({ ok: false, unsupported: true });
    expect((line4 as { reason: string }).reason).toContain("did not materially participate");
  });

  it("a passive rental with no Schedule E expenses and no Form 8582: a gap", () => {
    const condo = makeRentalFactKey("gulfview-condo");
    const others = [makeRentalFactKey("palmetto-duplex"), makeRentalFactKey("heron-cottage")];
    const run = evaluate(mierinScenario, (facts) =>
      facts
        .filter((fact) => !others.includes(fact.key))
        .filter(
          (fact) =>
            !isSale(fact) ||
            (fact.value as { rentalId?: string }).rentalId === undefined ||
            makeRentalFactKey((fact.value as { rentalId: string }).rentalId) === condo,
        )
        .map((fact) =>
          fact.key === condo
            ? {
                ...fact,
                value: {
                  ...(fact.value as RentalFactValue),
                  expenses: {},
                  depreciation: undefined,
                  priorYearUnallowedLoss: undefined,
                },
              }
            : fact,
        ),
    );
    expect(run.files("form-8582")).not.toBe(true);
    const line4 = run.field("schedule-1", SCHEDULE_1_LINE_4);
    expect(line4).toMatchObject({ ok: false, unsupported: true });
    expect((line4 as { reason: string }).reason).toContain("Form 8582 does not file");
  });
});
