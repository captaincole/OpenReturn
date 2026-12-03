/*
 * Law audit findings 540nr-F34, F35 and F36: Form 540NR line 73 takes the 5%
 * tax on section 409A income plus its interest, IRC Section 453A interest and
 * FTB 3554's credit recapture
 * (ca-540nr-booklet-2025::sec::line-73-other-taxes-and-credit-recapture::b01, ::b02),
 * on the amounts California taxes (DECISIONS.md row 540nr-2). The return also
 * asks Form 540's K-1 payment and blind-spouse answers. The synthetic malind
 * scenario (a part-year resident) is the base.
 */

import { describe, expect, it } from "vitest";
import {
  ADDITIONAL_TAX_KEYS,
  BLINDNESS_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  CA_OTHER_TAX_KEYS,
  CA_PAYMENT_KEYS,
  CA_SEPARATE_RETURN_SPOUSE_KEYS,
  makeTrustK1FactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import { malindScenario as base } from "../../../../scenarios/synthetic/malind/index.js";
import { evaluateVariant } from "./variant.js";

const LINE_73 = "form-540nr.2.line.73_other_taxes_credit_recapture";
const LINE_74 = "form-540nr.2.line.74_total_tax";
const W2 = makeW2FactKey("valley-orchard");
const w2 = base.facts.find((fact) => fact.key === W2)!.value as W2FactValue;
const CODE_Z = { [W2]: { ...w2, box12: [...(w2.box12 ?? []), { code: "Z", amount: 20_000 }] } };
const plain = evaluateVariant(base);
const line74 = plain.value(LINE_74) as number;

describe("540nr-F34: the 5% NQDC tax plus interest", () => {
  it("$20,000 of code Z, all California's, $40 of interest: $1,040 on line 73", () => {
    const run = evaluateVariant(base, {
      ...CODE_Z,
      [CA_OTHER_TAX_KEYS.section409ACaliforniaIncome]: 20_000,
      [CA_OTHER_TAX_KEYS.section409AInterest]: 40,
    });
    expect(run.value(LINE_73)).toBe(1_040);
    expect(run.value(LINE_74)).toBe(line74 + 1_040);
  });

  it("$8,000 of it California's: 5% of $8,000 plus $40, $440", () => {
    const run = evaluateVariant(base, {
      ...CODE_Z,
      [CA_OTHER_TAX_KEYS.section409ACaliforniaIncome]: 8_000,
      [CA_OTHER_TAX_KEYS.section409AInterest]: 40,
    });
    expect(run.value(LINE_73)).toBe(440);
  });

  it("none of it California's: no tax, and the interest is not asked", () => {
    const run = evaluateVariant(base, {
      ...CODE_Z,
      [CA_OTHER_TAX_KEYS.section409ACaliforniaIncome]: 0,
    });
    expect(run.pending).not.toContain(CA_OTHER_TAX_KEYS.section409AInterest);
    expect(run.field(LINE_73)?.ok).toBe(false);
    expect(run.value(LINE_74)).toBe(line74);
  });

  it("asks the California part and the interest; lines 73 and 74 wait", () => {
    const run = evaluateVariant(base, CODE_Z);
    expect(run.pending).toEqual(
      expect.arrayContaining([
        CA_OTHER_TAX_KEYS.section409ACaliforniaIncome,
        CA_OTHER_TAX_KEYS.section409AInterest,
      ]),
    );
    expect(run.value(LINE_73)).toBeUndefined();
    expect(run.value(LINE_74)).toBeUndefined();
    expect(plain.pending).not.toContain(CA_OTHER_TAX_KEYS.section409ACaliforniaIncome);
  });
});

describe("540nr-F35: IRC Section 453A interest", () => {
  const obligation = {
    description: "Commercial building in Fresno",
    unrecognizedGain: 5_000_000,
    gainKind: "long_term_capital_gain",
    yearOfSaleFaceAmount: 6_000_000,
  };
  const FEDERAL = { [ADDITIONAL_TAX_KEYS.deferredTaxObligations]: [obligation] };

  it("$5,000,000 unrecognized of a $6,000,000 California sale: $615,000 × 1/6 × 7% = $7,175", () => {
    const run = evaluateVariant(base, {
      ...FEDERAL,
      [CA_OTHER_TAX_KEYS.section453ACaliforniaObligations]: [obligation],
    });
    expect(run.value(LINE_73)).toBe(7_175);
    expect(run.value(LINE_74)).toBe(line74 + 7_175);
  });

  it("an obligation California does not tax: no interest", () => {
    const run = evaluateVariant(base, {
      ...FEDERAL,
      [CA_OTHER_TAX_KEYS.section453ACaliforniaObligations]: [],
    });
    expect(run.field(LINE_73)?.ok).toBe(false);
    expect(run.value(LINE_74)).toBe(line74);
  });

  it("asks California's list, and lines 73 and 74 wait", () => {
    const run = evaluateVariant(base, FEDERAL);
    expect(run.pending).toContain(CA_OTHER_TAX_KEYS.section453ACaliforniaObligations);
    expect(run.value(LINE_74)).toBeUndefined();
  });
});

describe("540nr-F36: FTB 3554's credit recapture", () => {
  it("$4,000 of recapture: $4,000 on line 73, and lines 58 to 63 keep their amounts", () => {
    const run = evaluateVariant(base, {
      [CA_NEW_EMPLOYMENT_KEYS.recapture]: 4_000,
      [CA_NEW_EMPLOYMENT_KEYS.carryover]: 0,
    });
    expect(run.files("form-3554")).toBe(true);
    expect(run.value(LINE_73)).toBe(4_000);
    expect(run.value("form-540nr.2.line.63_tax_after_credits")).toBe(
      plain.value("form-540nr.2.line.63_tax_after_credits"),
    );
    expect(run.value(LINE_74)).toBe(line74 + 4_000);
  });
});

describe("Form 540's answers that Form 540NR lines read", () => {
  it("a K-1 from a trust asks the California estimated tax it paid (line 82)", () => {
    const run = evaluateVariant(base, {
      [makeTrustK1FactKey("harbor-trust")]: { entityName: "Harbor Trust", boxes: {} },
    });
    expect(run.pending).toContain(CA_PAYMENT_KEYS.k1EstimatedTax);
    expect(plain.pending).not.toContain(CA_PAYMENT_KEYS.k1EstimatedTax);
  });

  it("a separate return with a blind spouse asks whether the spouse had no gross income (line 8)", () => {
    const run = evaluateVariant(
      base,
      { [BLINDNESS_KEYS.spouse]: true },
      {
        "decisions.scope.filing_status": "married_filing_separately",
      },
    );
    expect(run.pending).toContain(CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseNoGrossIncome);
    expect(plain.pending).not.toContain(CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseNoGrossIncome);
  });
});
