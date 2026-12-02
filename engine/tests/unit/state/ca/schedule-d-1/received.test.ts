/*
 * Schedule D-1 lines 3, 4, 5, 10 (an FTB 3805E row), 14, 15, 16 and 18a: what
 * FTB 3805E and Form 8824 with California amounts send, the waits and gaps, and
 * the casualty lines that stay blank. The synthetic kwamesa scenario is the
 * base, changed per test.
 */

import { describe, expect, it } from "vitest";
import {
  makeCaLikeKindExchangeFactKey,
  makeInstallmentSaleFactKey,
  type CaLikeKindExchangeFactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import type { Form4797Lines } from "../../../../../src/federal/4797/lines.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { federalHasUntakenPart } from "../../../../../src/state/ca/schedule-d-1/lines.js";
import { orchard } from "../../../../scenarios/synthetic/kwamesa/facts.js";
import { kwamesaScenario as base } from "../../../../scenarios/synthetic/kwamesa/index.js";

const D1 = "schedule-d-1";
const ORCHARD_KEY = makeInstallmentSaleFactKey("orchard-parcel");
const SHED_KEY = makeCaLikeKindExchangeFactKey("shed-site");
const RIDGE_KEY = makeCaLikeKindExchangeFactKey("ridge-lot");

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-d-1-received-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok === true && form.mustFile.value === true;
  };
  const line = (formId: string, id: string) => {
    const field = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`);
    if (!field) return "missing";
    if (field.result.ok) return field.result.value;
    return field.result.unsupported ? "unsupported" : undefined;
  };
  return { files, line, result, pending: pendingInputs(result) };
}

/* The base facts with one fact's value changed. */
const changed = (key: string, change: (value: Record<string, unknown>) => unknown): TaxFactRow[] =>
  base.facts.map((fact) =>
    fact.key === key ? { ...fact, value: change(fact.value as Record<string, unknown>) } : fact,
  );

const shedWith = (givenUp: Partial<CaLikeKindExchangeFactValue["givenUp"]>) =>
  changed(SHED_KEY, (value) => ({
    ...value,
    givenUp: { ...(value.givenUp as Record<string, unknown>), ...givenUp },
  }));

describe("lines 4, 5, 15 and 16 on the kwamesa return", () => {
  const { line } = evaluate(base.facts);

  it("line 4 is FTB 3805E line 26 with the California basis: 20,000 × 0.61 − 6,000", () => {
    expect(line("form-3805e", "1.line.26_installment_income_less_recapture")).toBe(6200);
    expect(line(D1, "0.line.4_section_1231_installment_gain")).toBe(6200);
    expect(line("form-4797", "0.line.4_section_1231_gain_installment_sales")).toBe(5200);
  });

  it("line 15 is FTB 3805E line 25, the section 1252 recapture left", () => {
    expect(line(D1, "0.line.15_ordinary_gain_installment_sales")).toBe(6000);
  });

  it("line 5 adds each exchange's section 1231 gain with California amounts: 13,000 + 8,000", () => {
    // Ridge lot: 125,000 − 112,000 = 13,000 realized, under the 15,000 cash; federal 15,000.
    expect(line(D1, "0.line.5_section_1231_like_kind_gain_loss")).toBe(21000);
    expect(line("form-4797", "0.line.5_section_1231_like_kind_exchanges")).toBe(23000);
  });

  it("line 16 is the shed site's line 21 recapture, the same basis on both returns", () => {
    expect(line(D1, "0.line.16_ordinary_like_kind_gain_loss")).toBe(18000);
  });

  it("line 7 adds lines 4, 5 and 6; line 17 lines 13, 15 and 16", () => {
    expect(line(D1, "0.line.7_net_section_1231_gain_loss")).toBe(6200 + 21000 + 1000);
    expect(line(D1, "0.line.17_total_ordinary_gain_loss")).toBe(25000 + 6000 + 18000);
  });

  it("lines 3, 14 and 18a are blank: no Form 4684 Section B amount", () => {
    expect(line(D1, "0.line.3_gain_from_form_4684")).toBeUndefined();
    expect(line(D1, "0.line.14_net_gain_loss_form_4684")).toBeUndefined();
    expect(line(D1, "0.line.18a_form_4684_loss_in_line_11")).toBeUndefined();
  });

  it("Schedule CA line 4 column B is line 21a; Schedule D (540) line 1 takes line 7", () => {
    expect(line("schedule-ca", "0.line.b4_subtractions")).toBe(15000);
    expect(line("schedule-d-ca", "0.line.1a.gain")).toBe(28200);
  });
});

describe("an FTB 3805E row on line 10", () => {
  it("a business sale held one year or less: line 10 prints 'FTB 3805E' and column (g) only", () => {
    const facts = changed(ORCHARD_KEY, (value) => ({ ...value, dateAcquired: "2023-01-10" }));
    const { line } = evaluate(facts);
    expect(line(D1, "0.line.4_section_1231_installment_gain")).toBeUndefined();
    expect(line(D1, "0.line.10_row1_col_a")).toBe("FTB 3805E");
    expect(line(D1, "0.line.10_row1_col_g")).toBe(6200);
    for (const column of ["b", "c", "d", "f"]) {
      expect(line(D1, `0.line.10_row1_col_${column}`)).toBeUndefined();
    }
    expect(line(D1, "0.line.17_total_ordinary_gain_loss")).toBe(6200 + 25000 + 6000 + 18000);
  });
});

describe("gaps and waits", () => {
  it("an FTB 3805E gap holds lines 4 and 7 to 21; lines 5 and 16 still print", () => {
    const facts = changed(ORCHARD_KEY, (value) => ({
      ...value,
      dateSold: "2025-02-01",
      depreciationAllowed: 10000,
      recaptureIncome: 10000,
      paymentsPriorYears: undefined,
    }));
    const { line } = evaluate(facts);
    expect(line(D1, "0.line.4_section_1231_installment_gain")).toBe("unsupported");
    expect(line(D1, "0.line.7_net_section_1231_gain_loss")).toBe("unsupported");
    expect(line(D1, "0.line.5_section_1231_like_kind_gain_loss")).toBe(21000);
    expect(line(D1, "0.line.16_ordinary_like_kind_gain_loss")).toBe(18000);
  });

  it("a malformed installment sale fact makes lines 4 and 15 a gap", () => {
    const facts = changed(ORCHARD_KEY, () => ({ description: "Orchard parcel" }));
    const { line } = evaluate(facts);
    expect(line(D1, "0.line.4_section_1231_installment_gain")).toBe("unsupported");
    expect(line(D1, "0.line.15_ordinary_gain_installment_sales")).toBe("unsupported");
  });

  it("a different California basis with federal recapture waits for the California recapture", () => {
    const { line, result, pending } = evaluate(shedWith({ californiaAdjustedBasis: 66000 }));
    expect(result.filingInfo.missingInputs?.[D1]).toEqual([SHED_KEY]);
    expect(pending.pendingFacts).toContain(SHED_KEY);
    expect(line(D1, "0.line.5_section_1231_like_kind_gain_loss")).toBeUndefined();
    expect(line(D1, "0.line.16_ordinary_like_kind_gain_loss")).toBeUndefined();
    expect(line(D1, "0.line.4_section_1231_installment_gain")).toBeUndefined();
    expect(line(D1, "0.line.7_net_section_1231_gain_loss")).toBeUndefined();
    expect(line(D1, "1.line.21a_federal_exceeds_california_difference")).toBeUndefined();
  });

  it("with the California recapture stated, line 21 and line 22 use it", () => {
    // Line 19: 286,000 − 66,000 = 220,000; line 20: 26,000; line 21: 12,000; line 22: 14,000.
    const facts = shedWith({
      californiaAdjustedBasis: 66000,
      californiaRecapture: { section1245Depreciation: 12000 },
    });
    const { line, result } = evaluate(facts);
    expect(result.filingInfo.missingInputs?.[D1]).toEqual([]);
    expect(line(D1, "0.line.16_ordinary_like_kind_gain_loss")).toBe(12000);
    expect(line(D1, "0.line.5_section_1231_like_kind_gain_loss")).toBe(13000 + 14000);
  });
});

describe("no California difference, nothing changes", () => {
  const sameAmounts = base.facts
    .filter((fact) => fact.key !== RIDGE_KEY)
    .map((fact) => {
      if (fact.key === ORCHARD_KEY)
        return { ...fact, value: { ...orchard, california: undefined } };
      if (fact.key !== "business_property_sale.delivery-van") return fact;
      const value = { ...(fact.value as Record<string, unknown>) };
      delete value.californiaDepreciationAllowed;
      return { ...fact, value };
    });

  it("Schedule D-1 does not file, and Schedule D (540) and Schedule CA line 4 take nothing", () => {
    const { files, line } = evaluate(sameAmounts);
    expect(files(D1)).toBe(false);
    expect(files("form-3805e")).toBe(false);
    expect(files("schedule-d-ca")).toBe(false);
    expect(line("schedule-ca", "0.line.b4_subtractions")).toBeUndefined();
    expect(line("schedule-ca", "0.line.b4_additions")).toBeUndefined();
  });

  it("California's section 1231 gain equals the federal one: lines 4 and 5 take the same amounts", () => {
    const { result } = evaluate(sameAmounts);
    const gain = result.filingInfo.californiaSection1231Gain;
    expect(gain?.gain).toBe(29200);
    expect(gain?.differs).toBe(false);
  });
});

describe("federalHasUntakenPart (lines 3 and 14)", () => {
  const federal: Form4797Lines = {
    partIRows: [],
    line4: 5200,
    line5: 23000,
    line6: 1000,
    line7: 29200,
    partIIRows: [],
    line13: 40000,
    line15: 6000,
    line16: 18000,
    line17: 64000,
    partIIIColumns: [],
    partIV: {},
    waitsForLine8: false,
  };

  it("federal lines 7 and 17 equal the parts Schedule D-1 takes: no gap", () => {
    expect(federalHasUntakenPart(federal)).toBe(false);
  });

  it("a federal line 7 with a part more (a Form 4684 line 39 gain on line 3): a gap", () => {
    expect(federalHasUntakenPart({ ...federal, line7: 29200 + 4000 })).toBe(true);
  });

  it("a federal line 17 with a part more (Form 4684 lines 31 and 38a on line 14): a gap", () => {
    expect(federalHasUntakenPart({ ...federal, line17: 64000 - 2500 })).toBe(true);
  });

  it("a blank federal line 7 or 17 (waiting) is no gap", () => {
    expect(federalHasUntakenPart({ ...federal, line7: undefined, line17: undefined })).toBe(false);
  });
});
