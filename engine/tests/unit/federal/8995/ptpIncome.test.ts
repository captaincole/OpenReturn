/*
 * Law audit 8995-a-F14: qualified PTP income or loss from a K-1 is part of the
 * REIT/PTP component. "Your qualified REIT/PTP component equals 20% of your
 * qualified REIT dividends and qualified PTP income or loss (including your
 * share of qualified REIT dividends and qualified PTP income or loss from
 * RPEs)" (irs-8995a-inst-2025::sec::determining-your-reit-ptp::b01;
 * usc-26-2025::sec::s199a::b-1). Form 8995 line 6 and Form 8995-A line 28
 * hold "Qualified REIT dividends and publicly traded partnership (PTP)
 * income or (loss)".
 *
 * mat: Form 8995 with $480 of section 199A dividends from a trust's K-1,
 * plus a partnership K-1 whose statement reports qualified PTP income.
 */

import { describe, expect, it } from "vitest";
import {
  makePartnershipK1FactKey,
  makeW2FactKey,
  type K1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { matScenario as mat } from "../../../scenarios/synthetic/mat/index.js";

const partnership = (qualifiedPtpIncome: number): TaxFactRow => ({
  id: "f-ptp",
  userId: mat.userId,
  taxYear: mat.taxYear,
  category: "k1",
  key: makePartnershipK1FactKey("pipeline-fund"),
  value: {
    form: "1065",
    entityName: "Pipeline Fund LP",
    entityEin: "00-0000777",
    boxes: [{ box: "20", code: "Z" }],
    section199A: { qualifiedPtpIncome },
  } as K1FactValue,
  sourceNote: "unit test",
  createdAt: "2026-12-02T00:00:00Z",
});

function evaluate(extra: TaxFactRow[], keep: (fact: TaxFactRow) => boolean = () => true) {
  const result = evaluateScenario({
    filing: { id: "8995-ptp", taxYear: mat.taxYear },
    facts: [...mat.facts.filter(keep), ...extra],
    decisions: mat.decisions,
    authEmail: null,
  });
  const field = (formId: string, line: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { field, files };
}

describe("8995-a-F14: qualified PTP income on the K-1 statement", () => {
  // 480 + 2,500 = 2,980; 20% is 596.
  it("adds $2,500 of PTP income to line 6: 2,980, line 9 596", () => {
    const run = evaluate([partnership(2500)]);
    expect(run.field("form-8995", "0.line.6")).toMatchObject({ ok: true, value: 2980 });
    expect(run.field("form-8995", "0.line.9")).toMatchObject({ ok: true, value: 596 });
  });

  // 480 - 1,000 = -520: line 8 is 0 and line 17 carries the 520 loss.
  it("a PTP loss of $1,000 nets on line 6 and carries forward", () => {
    const run = evaluate([partnership(-1000)]);
    expect(run.field("form-8995", "0.line.6")).toMatchObject({ ok: true, value: -520 });
    expect(run.field("form-8995", "0.line.17")).toMatchObject({ ok: true, value: 520 });
  });

  it("PTP income alone files the QBI form", () => {
    const run = evaluate([partnership(2500)], (fact) => fact.category !== "k1");
    expect(run.files("form-8995")).toBe(true);
    expect(run.field("form-8995", "0.line.6")).toMatchObject({ ok: true, value: 2500 });
  });
});

describe("8995-a-F14: PTP income of a specified service business above the threshold", () => {
  // Another $300,000 of wages takes the joint bound above $394,600: Schedule A Part II is a gap.
  it("makes Form 8995-A line 28 a gap", () => {
    const wages: TaxFactRow = {
      ...partnership(0),
      id: "f-w2",
      category: "wages",
      key: makeW2FactKey("bonus-employer"),
      value: { employerName: "Bonus Co", employerEin: "00-0000888", box1: 300000, box2: 0 },
    };
    const sstb: TaxFactRow = {
      ...partnership(2500),
      value: {
        ...(partnership(2500).value as K1FactValue),
        section199A: { qualifiedPtpIncome: 2500, specifiedService: true },
      },
    };
    const run = evaluate([sstb, wages]);
    expect(run.files("form-8995-a")).toBe(true);
    expect(run.field("form-8995-a", "1.line.28")).toMatchObject({ ok: false, unsupported: true });
  });
});
