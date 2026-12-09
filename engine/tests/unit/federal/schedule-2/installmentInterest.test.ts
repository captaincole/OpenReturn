/*
 * Law audit schedule-2-F2: an installment sale that can owe the section
 * 453A(c) or 453(l)(3) interest files Schedule 2 and asks for line 15 or 14
 * (irs-1040-inst-2025::sec::line-15-2::b01, ::line-14-2::b01;
 * usc-26-2025::sec::s453a::b-1, b-2, b-3; usc-26-2025::sec::s453::l-3-A).
 * alex's facts plus one sale.
 */

import { describe, expect, it } from "vitest";
import {
  ADDITIONAL_TAX_KEYS,
  makeInstallmentSaleFactKey,
  type InstallmentSaleFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { alexScenario } from "../../../scenarios/alex/index.js";

const sale = (overrides: Partial<InstallmentSaleFactValue>): TaxFactRow =>
  ({
    key: makeInstallmentSaleFactKey("ranch-land"),
    category: "capital_gains",
    sourceNote: "test",
    value: {
      description: "Land, 640 acres",
      propertyCode: 4,
      dateAcquired: "2010-01-15",
      dateSold: "2025-05-01",
      use: "capital_asset",
      sellingPriceDeterminable: true,
      sellingPrice: 6000000,
      costOrOtherBasis: 0,
      paymentsThisYear: 0,
      ...overrides,
    },
  }) as TaxFactRow;
const answer = (key: string, value: unknown): TaxFactRow =>
  ({ key, category: "other", value, sourceNote: "test" }) as TaxFactRow;

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-2-installment", taxYear: alexScenario.taxYear },
    facts: [...alexScenario.facts, ...extra],
    decisions: alexScenario.decisions,
    authEmail: null,
  });
  const value = (fieldId: string) => {
    const formId = fieldId.slice(0, fieldId.indexOf("."));
    const field = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    return field?.result.ok ? field.result.value : undefined;
  };
  return {
    value,
    files: result.forms.get("schedule-2")?.mustFile,
    pending: pendingInputs(result).pendingFacts,
  };
}

const LINE_15 = "schedule-2.0.line.15_interest_deferred_tax_installment_sales";
const LINE_21 = "schedule-2.1.line.21_total_other_taxes";

describe("section 453A(c): a $6,000,000 sale with no payment in 2025", () => {
  it("files Schedule 2 and asks the obligations; lines 21 and 1040 line 24 wait", () => {
    const { files, pending, value } = evaluate([sale({})]);
    expect(files).toMatchObject({ ok: true, value: true });
    expect(pending).toContain(ADDITIONAL_TAX_KEYS.deferredTaxObligations);
    expect(value(LINE_21)).toBeUndefined();
    expect(value("form-1040.line.24")).toBeUndefined();
  });

  it("puts the interest on line 15 once stated: 1,200,000 x 1/6 x 7% = 14,000", () => {
    const base = evaluate([]);
    const { value, pending } = evaluate([
      sale({}),
      answer(ADDITIONAL_TAX_KEYS.deferredTaxObligations, [
        {
          description: "Land, 640 acres",
          unrecognizedGain: 6000000,
          gainKind: "long_term_capital_gain",
          yearOfSaleFaceAmount: 6000000,
        },
      ]),
    ]);
    expect(pending).not.toContain(ADDITIONAL_TAX_KEYS.deferredTaxObligations);
    expect(value(LINE_15)).toBe(14000);
    expect(value("form-1040.line.24")).toBe((base.value("form-1040.line.24") as number) + 14000);
  });

  it("asks nothing for a $400,000 sale, or for personal use or farm property", () => {
    for (const overrides of [
      { sellingPrice: 400000 },
      { propertyCode: 2 as const },
      { propertyCode: 3 as const, use: "business" as const },
    ]) {
      expect(evaluate([sale(overrides)]).pending).not.toContain(
        ADDITIONAL_TAX_KEYS.deferredTaxObligations,
      );
    }
  });
});

describe("section 453(l)(3): a residential lot with a payment in 2025", () => {
  it("asks the line 14 interest; 0 answers it for a seller who did not elect", () => {
    const lot = sale({ propertyCode: 1, sellingPrice: 90000, paymentsThisYear: 9000 });
    const asked = evaluate([lot]);
    expect(asked.files).toMatchObject({ ok: true, value: true });
    expect(asked.pending).toContain(ADDITIONAL_TAX_KEYS.residentialLotInterest);
    const answered = evaluate([lot, answer(ADDITIONAL_TAX_KEYS.residentialLotInterest, 0)]);
    expect(answered.pending).not.toContain(ADDITIONAL_TAX_KEYS.residentialLotInterest);
  });
});
