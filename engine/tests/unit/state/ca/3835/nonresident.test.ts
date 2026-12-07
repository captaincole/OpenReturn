/*
 * FTB 3835 line 7 on a Form 540NR return: "Include the additional tax for
 * credit recapture, if any, on line 73" (ca-540nr-booklet-2025::sec::line-73-other-taxes-and-credit-recapture::b02).
 * The part-year resident pritalle is the base, with the myrelle recapture
 * facts added; without them line 73 and line 74 do not change.
 */

import { describe, expect, it } from "vitest";
import { CA_HISTORIC_REHAB_KEYS } from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { myrelleScenario } from "../../../../scenarios/synthetic/myrelle/index.js";
import { pritalleScenario as base } from "../../../../scenarios/synthetic/pritalle/index.js";

const REHAB_KEYS: string[] = Object.values(CA_HISTORIC_REHAB_KEYS);

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3835-540nr-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (id: string) => {
    const [formId] = id.split(".");
    return result.forms.get(formId!)?.fields.find((each) => each.fieldId === id)?.result;
  };
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value };
}

const rehabRows = (keep: (key: string) => boolean): TaxFactRow[] =>
  myrelleScenario.facts
    .filter((fact) => REHAB_KEYS.includes(fact.key) && keep(fact.key))
    .map((fact) => ({ ...fact, userId: base.userId, taxYear: base.taxYear }));

describe("FTB 3835 recapture on Form 540NR", () => {
  it("goes on line 73 and into the total tax on line 74", () => {
    const before = evaluate(base.facts);
    const run = evaluate([...base.facts, ...rehabRows(() => true)]);
    expect(run.value("form-3835.0.line.7_credit_recapture")).toBe(24000);
    expect(run.value("form-540nr.2.line.73_other_taxes_credit_recapture")).toBe(24000);
    const totalBefore = before.value("form-540nr.2.line.74_total_tax") as number;
    expect(run.value("form-540nr.2.line.74_total_tax")).toBe(totalBefore + 24000);
  });

  it("leaves line 73 and line 74 as they were without the facts", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-540nr.2.line.73_other_taxes_credit_recapture")).toBeUndefined();
    expect(typeof run.value("form-540nr.2.line.74_total_tax")).toBe("number");
  });

  it("waits on line 74 while the recapture event is not complete", () => {
    const facts = [
      ...base.facts,
      ...rehabRows((key) => key !== CA_HISTORIC_REHAB_KEYS.recapture),
      ...myrelleScenario.facts
        .filter((fact) => fact.key === CA_HISTORIC_REHAB_KEYS.recapture)
        .map((fact) => ({
          ...fact,
          userId: base.userId,
          taxYear: base.taxYear,
          value: { event: "disposition", creditAllowed: 40000 },
        })),
    ];
    const run = evaluate(facts);
    expect(run.value("form-540nr.2.line.74_total_tax")).toBeUndefined();
  });

  it("flags Form 540NR credits and recapture when line 4 is $0 but hasOtherConfirmationNumbers is true (3835-F3)", () => {
    const facts = [
      ...base.facts,
      ...rehabRows((key) => key !== CA_HISTORIC_REHAB_KEYS.allocation),
      ...rehabRows((key) => key === CA_HISTORIC_REHAB_KEYS.allocation).map((fact) => ({
        ...fact,
        value: {
          ...(fact.value as Record<string, unknown>),
          hasOtherConfirmationNumbers: true,
        },
      })),
    ];
    const run = evaluate(facts);
    for (const line of [
      "form-3835.0.line.5a_credit_claimed",
      "form-3835.0.line.5c_credit_elected_refundable",
      "form-3835.0.line.6_credit_carryover_future_years",
      "form-3835.0.line.7_credit_recapture",
    ]) {
      expect(run.field(line), line).toMatchObject({
        unsupported: true,
        reason: expect.stringContaining("separate form FTB 3835"),
      });
    }
    expect(run.field("form-540nr.2.line.62_total_credits")).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("FTB 3835"),
    });
    expect(run.field("form-540nr.2.line.63_tax_after_credits")).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("FTB 3835"),
    });
    expect(run.field("form-540nr.2.line.73_other_taxes_credit_recapture")).toMatchObject({
      ok: false,
      behindGap: expect.objectContaining({
        fieldId: "form-3835.0.line.7_credit_recapture",
      }),
    });
  });
});
