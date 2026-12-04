/*
 * Law audit findings of Form 4684 (docs/law-audit/forms/4684.md).
 */

import { describe, expect, it } from "vitest";
import {
  isBusinessCasualtyEventFactKey,
  isBusinessPropertySaleFactKey,
  isCasualtyEventFactKey,
  isPonziTheftFactKey,
  makeCasualtyEventFactKey,
} from "../../../../src/facts/index.js";
import { line17, propertyLines, sectionATotals } from "../../../../src/federal/4684/lines.js";
import type { CasualtyEventFactValue, CasualtyPropertyValue } from "../../../../src/facts/index.js";
import { evaluateScenario } from "../../../../src/index.js";
import { anaiyaScenario as base } from "../../../scenarios/synthetic/anaiya/index.js";

describe("4684-F1: line 17 with a negative adjusted gross income", () => {
  /*
   * "so much of such excess as exceeds 10 percent of the adjusted gross
   * income" (usc-26-2025::sec::s165::h-2): the deduction is never more than
   * the loss. With -$20,000 of AGI and a $10,000 loss on line 16, line 18 is
   * $10,000, not $12,000.
   */
  it("is 0, so line 18 is never more than line 16", () => {
    expect(line17(-20000)).toBe(0);
    expect(line17(100000)).toBe(10000);
  });
});

describe("4684-F9: a net gain on line 15 with no other capital transaction", () => {
  /*
   * "include the net short-term gain or (loss) on Schedule D (Form 1040),
   * line 4 ... the net long-term gain or (loss) on Schedule D (Form 1040),
   * line 11" (irs-4684-inst-2025::sec::line-15::b01). anaiya with only the
   * burglary: Schedule D files from Form 4684 alone and line 7a takes the gain.
   */
  it("files Schedule D and puts the gain on Form 1040 line 7a", () => {
    const burglaryOnly = base.facts.filter(
      (fact) =>
        !isCasualtyEventFactKey(fact.key) ||
        fact.key === makeCasualtyEventFactKey("burglary"),
    );
    const others = burglaryOnly.filter(
      (fact) =>
        !isBusinessCasualtyEventFactKey(fact.key) &&
        !isPonziTheftFactKey(fact.key) &&
        !isBusinessPropertySaleFactKey(fact.key),
    );
    const result = evaluateScenario({
      filing: { id: "form-4684-f9", taxYear: base.taxYear },
      facts: others,
      decisions: base.decisions,
      authEmail: null,
    });
    const value = (formId: string, id: string) => {
      const found = result.forms
        .get(formId)
        ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    const line15 = value("form-4684", "0.line.15_net_gain_or_qualified_disaster_loss");
    expect(line15).toBeGreaterThan(0);
    expect(result.forms.get("schedule-d")?.mustFile).toEqual(
      expect.objectContaining({ ok: true, value: true }),
    );
    const parts =
      Number(value("schedule-d", "0.line.4_short_term_gain_other_forms") ?? 0) +
      Number(value("schedule-d", "0.line.11_long_term_gain_other_forms") ?? 0);
    expect(parts).toBe(line15);
    expect(value("form-1040", "line.7a")).toBe(line15);
  });
});

describe("4684-F3: a gain that is not recognized", () => {
  /*
   * "No gain is recognized on any insurance proceeds received for unscheduled
   * personal property that was part of the contents of the home"
   * (irs-4684-inst-2025::sec::gains-realized-on-homes-in-disaster::b01); a
   * postponed gain is left out of the loss deduction too
   * (irs-pub-547-2025::sec::business-part-personal-part::b04). $35,000 of
   * proceeds for $10,000 of contents: line 4 is 0, and a $40,000 qualified
   * disaster loss beside it stays $39,500 on line 15.
   */
  const contents: CasualtyPropertyValue = {
    type: "Home contents",
    costBasis: 10000,
    reimbursement: 35000,
    reimbursementReceived: 35000,
    gainNotRecognized: 0,
    fairMarketValueBefore: 12000,
    fairMarketValueAfter: 0,
    heldMoreThanOneYear: true,
    collectible: false,
    gainNotRecognized: 25000,
  };
  const barn: CasualtyPropertyValue = {
    type: "Barn",
    costBasis: 60000,
    reimbursement: 0,
    fairMarketValueBefore: 40000,
    fairMarketValueAfter: 0,
  };
  const flood = (properties: CasualtyPropertyValue[]): CasualtyEventFactValue => ({
    description: "Flood",
    federallyDeclaredDisaster: true,
    qualifiedDisasterLoss: true,
    properties,
  });

  it("takes the part not recognized off line 4", () => {
    expect(propertyLines(contents).line4).toBe(0);
    expect(propertyLines({ ...contents, gainNotRecognized: 5000 }).line4).toBe(20000);
  });

  it("waits on the answer for a gain", () => {
    expect(propertyLines({ ...contents, gainNotRecognized: undefined }).line4).toBeUndefined();
  });

  it("leaves the qualified disaster loss whole on line 15", () => {
    expect(sectionATotals([flood([contents]), flood([barn])])?.line15).toBe(39500);
  });
});
