/*
 * Law audit 8995-a-F11: patronage dividends on Schedule F line 3b are QBI
 * only "to the extent they are (1) related to your trade or business, (2)
 * reported to you by the cooperative as qualified items of income on an
 * attachment to Form 1099-PATR, and (3) not payments reported as from an
 * SSTB, unless your taxable income is below the threshold"
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b20;
 * cfr-26-2025::sec::s1.199a-7::c-2).
 *
 * daise: Schedule F line 3b 4,200 (4,800 less 600), Form 8995-A line 2 of
 * 110,395 when all of it is a qualified item; taxable income 207,225.
 */

import { describe, expect, it } from "vitest";
import { isFarmFactKey, type FarmFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { daiseScenario as daise } from "../../../scenarios/synthetic/daise/index.js";

function evaluate(answers: Partial<FarmFactValue>) {
  const facts: TaxFactRow[] = daise.facts.map((fact) => {
    if (!isFarmFactKey(fact.key)) return fact;
    const {
      cooperativeQualifiedItems: _items,
      cooperativeSstbQualifiedItems: _sstb,
      ...farm
    } = fact.value as FarmFactValue;
    return { ...fact, value: { ...farm, ...answers } };
  });
  const result = evaluateScenario({
    filing: { id: "8995-a-cooperative-items", taxYear: daise.taxYear },
    facts,
    decisions: daise.decisions,
    authEmail: null,
  });
  const field = (line: string) =>
    result.forms.get("form-8995-a")?.fields.find((each) => each.fieldId === `form-8995-a.${line}`)
      ?.result;
  return { field, pending: pendingInputs(result) };
}

const farmKey = daise.facts.find((fact) => isFarmFactKey(fact.key))?.key;

describe("8995-a-F11: patronage dividends in a farm's QBI", () => {
  it("all of line 3b reported as qualified items: line 2 stays 110,395", () => {
    const run = evaluate({ cooperativeQualifiedItems: 4200, cooperativeSstbQualifiedItems: 0 });
    expect(run.field("0.line.2_a")).toMatchObject({ ok: true, value: 110395 });
  });

  // 110,395 - 4,200 = 106,195; line 3 is 20% of it, 21,239.
  it("no qualified items: line 3b leaves QBI, line 2 is 106,195", () => {
    const run = evaluate({ cooperativeQualifiedItems: 0, cooperativeSstbQualifiedItems: 0 });
    expect(run.field("0.line.2_a")).toMatchObject({ ok: true, value: 106195 });
    expect(run.field("0.line.3_a")).toMatchObject({ ok: true, value: 21239 });
  });

  it("asks for the qualified items, and the QBI waits", () => {
    const run = evaluate({});
    expect(run.pending.pendingFacts).toContain(farmKey);
    expect(run.field("0.line.2_a")).toMatchObject({ ok: false });
  });

  // Taxable income 207,225 is above the threshold: an SSTB item is excluded or phased in.
  it("an SSTB's qualified item above the threshold is a gap", () => {
    const run = evaluate({ cooperativeQualifiedItems: 4000, cooperativeSstbQualifiedItems: 200 });
    expect(run.field("0.line.2_a")).toMatchObject({ ok: false, unsupported: true });
  });
});
