/*
 * Law audit findings of Form 6781 (docs/law-audit/forms/6781.md).
 */

import { describe, expect, it } from "vitest";
import {
  makeQofInvestmentFactKey,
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
    line4: field("0.line.4_short_term_gain_other_forms"),
    line11: field("0.line.11_long_term_gain_other_forms"),
  };
}

describe("6781-F1: lines 8 and 9 with a QOF deferral of section 1256 gain", () => {
  /*
   * "If you are deferring any of this amount due to an investment in a QOF,
   * follow the instructions in the next paragraph": a "Form 6781, Part I" row
   * on Form 8949 (irs-6781-form-2025::sec::line-8::b01, ::line-9::b01), not
   * Schedule D lines 4 and 11.
   */
  it("keeps Form 6781 off Schedule D lines 4 and 11, a gap that names the Form 8949 row", () => {
    const { line4, line11 } = lines([...base.facts, ...deferral]);
    expect(line4?.reason ?? "").toContain("Form 6781, Part I");
    expect(line11?.reason ?? "").toContain("Form 6781, Part I");
  });

  it("takes lines 8 and 9 on lines 4 and 11 with no deferral", () => {
    const { line4, line11 } = lines(base.facts);
    expect([line4?.value, line11?.value]).toEqual([3555, 5332]);
  });
});
