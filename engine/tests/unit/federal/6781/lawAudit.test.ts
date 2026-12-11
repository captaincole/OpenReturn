/*
 * Law audit findings of Form 6781 (docs/law-audit/forms/6781.md).
 */

import { describe, expect, it } from "vitest";
import {
  makeQofInvestmentFactKey,
  makeSection1256ContractFactKey,
  qofPeriodStartKeyOf,
  qofYearEndGainKeyOf,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { hollisScenario as base } from "../../../scenarios/synthetic/hollis/index.js";

const template = base.facts[0]!;
const row = (key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category: "capital_gains",
  key,
  value,
});

const QOF = makeQofInvestmentFactKey("harbor-fund");

/* $4,000 of section 1256 gain (code A) deferred into a QOF in 2025. */
const deferral = [
  row(QOF, {
    qofEin: "00-0006781",
    dateAcquired: "2025-09-01",
    description: "40 units",
    specialGainCode: "A",
    deferredGain: { shortTerm: 1600, longTerm: 2400 },
    heldAtYearEnd: true,
  }),
  row(qofPeriodStartKeyOf(QOF), { shortTerm: "2025-08-01", longTerm: "2025-08-01" }),
  row(qofYearEndGainKeyOf(QOF), { shortTerm: 1600, longTerm: 2400 }),
];

function lines(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-6781-audit", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("schedule-d")?.fields.find((each) => each.fieldId === `schedule-d.${id}`)
      ?.result as { ok?: boolean; value?: unknown; unsupported?: boolean; reason?: string };
  return {
    line2: field("0.line.2_gain_loss"),
    line3: field("0.line.3_gain_loss"),
    line4: field("0.line.4_short_term_gain_other_forms"),
    line9: field("0.line.9_gain_loss"),
    line10: field("0.line.10_gain_loss"),
    line11: field("0.line.11_long_term_gain_other_forms"),
    line16: field("1.line.16_combined_gain_loss"),
  };
}

describe("6781-F1: lines 8 and 9 with a QOF deferral of section 1256 gain", () => {
  /*
   * "If you are deferring any of this amount due to an investment in a QOF,
   * follow the instructions in the next paragraph": a "Form 6781, Part I" row
   * on Form 8949 (irs-6781-form-2025::sec::line-8::b01, ::line-9::b01), not
   * Schedule D lines 4 and 11.
   */
  it("moves lines 8 and 9 to the Form 8949 row: box B (line 2) and box E (line 9)", () => {
    /*
     * Every line 1 row is a Form 1099-B, so box B and box E. Lines 3 and 10 hold the
     * QOF deferral rows (code Z): ($1,600) and ($2,400). Line 16: $8,887 − $4,000.
     */
    const result = lines([...base.facts, ...deferral]);
    expect(result.line4?.value).toBeUndefined();
    expect(result.line4?.unsupported).toBeUndefined();
    expect(result.line11?.value).toBeUndefined();
    expect(result.line2?.value).toBe(3555);
    expect(result.line9?.value).toBe(5332);
    expect([result.line3?.value, result.line10?.value]).toEqual([-1600, -2400]);
    expect(result.line16?.value).toBe(4887);
  });

  it("a contract with no Form 1099-B puts the row in box C (line 3) and box F (line 10)", () => {
    // Line 3: the $1,000 contract with the 1099-B rows, 60/40: 3,555 + 400 = 3,955 less the $1,600 QOF row.
    const contract = row(makeSection1256ContractFactKey("forex-forward"), {
      description: "Foreign currency forward",
      gainOrLoss: 1000,
    });
    const result = lines([...base.facts, contract, ...deferral]);
    expect(result.line2?.value).toBeUndefined();
    expect(result.line3?.value).toBe(3955 - 1600);
    expect(result.line10?.value).toBe(5932 - 2400);
  });

  it("takes lines 8 and 9 on lines 4 and 11 with no deferral", () => {
    const { line4, line11 } = lines(base.facts);
    expect([line4?.value, line11?.value]).toEqual([3555, 5332]);
  });
});
