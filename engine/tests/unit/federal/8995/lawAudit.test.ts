/*
 * Law audit findings of Form 8995 (docs/law-audit/forms/8995.md).
 */

import { describe, expect, it } from "vitest";
import { QBI_LOSS_CARRYFORWARD_KEY } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { qualifiedPartAllowed } from "../../../../src/federal/qbi/carriedLoss.js";
import { evaluateScenario } from "../../../../src/index.js";
import { garethScenario as base } from "../../../scenarios/synthetic/gareth/index.js";

describe("8995-F2: line 3 with a carried K-1 loss and last year's carryforward", () => {
  /*
   * "Qualified business net (loss) carryforward from the prior year"
   * (irs-8995-face-2025::sec::face-page-1::b01) and "such amount shall be
   * treated as a loss from a qualified trade or business in the succeeding
   * taxable year" (usc-26-2025::sec::s199a::c-2). gareth's K-1 brings $12,000;
   * a $10,000 line 16 of 2024 adds to it.
   */
  it("adds last year's line 16 to the K-1's carried qualified loss", () => {
    const stated: TaxFactRow = {
      ...base.facts[0]!,
      id: "f-qbi-carryforward",
      category: "other",
      key: QBI_LOSS_CARRYFORWARD_KEY,
      value: 10000,
    };
    const result = evaluateScenario({
      filing: { id: "form-8995-audit", taxYear: base.taxYear },
      facts: [...base.facts, stated],
      decisions: base.decisions,
      authEmail: null,
    });
    const value = (id: string) => {
      const field = result.forms.get("form-8995")?.fields.find((each) => each.fieldId === id);
      return field?.result.ok ? field.result.value : undefined;
    };
    expect(value("form-8995.0.line.3")).toBe(22000);
    expect(value("form-8995.0.line.4")).toBe(23000);
  });
});

describe("8995-F3: a carried K-1 loss allowed in part is used oldest year first", () => {
  /*
   * "These losses are used ... in order from the oldest to the most recent on a
   * first-in, first-out (FIFO) basis" (cfr-26-2025::sec::s1.199a-3::b-1-iv-A).
   * $10,000 carried: $4,000 from 2017 (not QBI) and $6,000 from 2023 (QBI);
   * $5,000 allowed in 2025 takes the 2017 loss and $1,000 of 2023's.
   */
  const years = [
    { year: 2023, loss: 6000, qualified: 6000 },
    { year: 2017, loss: 4000, qualified: 0 },
  ];

  it("gives $1,000 of qualified loss, not $3,000", () => {
    expect(qualifiedPartAllowed(5000, 10000, 6000, years)).toBe(1000);
  });

  it("waits on the years only when the order changes the amount", () => {
    expect(qualifiedPartAllowed(5000, 10000, 6000, undefined)).toBe("waiting");
    expect(qualifiedPartAllowed(10000, 10000, 6000, undefined)).toBe(6000);
    expect(qualifiedPartAllowed(5000, 10000, 10000, undefined)).toBe(5000);
    expect(qualifiedPartAllowed(5000, 10000, 0, undefined)).toBe(0);
  });
});
