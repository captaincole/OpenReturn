/*
 * Form 8960 line 5b, the gain attributable to net unrealized appreciation
 * (NUA) in employer securities (8960-F13): "Any gain attributable to NUA
 * (within the meaning of section 402(e)(4)) that you realize on a disposition
 * of employer securities held by a qualified plan is a distribution within
 * the meaning of section 1411(c)(5) and isn't included in NII"
 * (irs-8960-inst-2025::sec::line-5b-net-gain-or-loss-from-disposition-of::b03;
 * the Lines 5a–5d Worksheet line 2(e), ::b06). The base is berelain with a
 * 300,000 W-2 added, as in line5bPfic.test.ts: every Form 4797 sale is her
 * print shop's, so 126,360 comes out on line 5b before the NUA.
 */

import { describe, expect, it } from "vitest";
import {
  NET_INVESTMENT_INCOME_KEYS as KEYS,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { berelainScenario as base } from "../../../scenarios/synthetic/berelain/index.js";

const template = base.facts.find((fact) => fact.category === "wages")!;
const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const bigW2 = fact("wages", makeW2FactKey("plains-hospital"), {
  ...(template.value as object),
  employerName: "Plains Regional Hospital",
  box1: 300000,
  box2: 60000,
  box3: 176100,
  box4: 10918,
  box5: 300000,
  box6: 4350,
});

/* A lump-sum distribution of employer shares from a 401(k): box 6 holds their NUA. */
const sharesDistributed = fact(
  "retirement",
  makeRetirementDistributionFactKey("plains-401k", "r-1"),
  {
    payerName: "Plains Regional 401(k) Plan",
    box1: 120000,
    box2a: 40000,
    box6: 80000,
    box7: "7",
    box7IraSepSimple: false,
  },
);

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8960-nua-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-8960");
  const found = form?.fields.find((each) => each.fieldId === "form-8960.0.line.5b")?.result;
  return { line5b: found?.ok ? found.value : undefined, missing: form?.missingInputs ?? [] };
}

describe("Form 8960 line 5b and NUA (8960-F13)", () => {
  it("asks for the gain attributable to NUA while a Form 1099-R shows NUA in box 6", () => {
    const { missing } = evaluate([...base.facts, bigW2, sharesDistributed]);
    expect(missing).toContain(KEYS.nuaGain);
  });

  it("takes the stated NUA gain out of NII", () => {
    // The shares were sold for a gain of 100,000, of which 80,000 is the NUA.
    const { line5b } = evaluate([
      ...base.facts,
      bigW2,
      sharesDistributed,
      fact("investment_income", KEYS.nuaGain, 80000),
    ]);
    expect(line5b).toBe(-126360 - 80000);
  });

  it("asks nothing without NUA", () => {
    const { missing, line5b } = evaluate([...base.facts, bigW2]);
    expect(missing).not.toContain(KEYS.nuaGain);
    expect(line5b).toBe(-126360);
  });
});
