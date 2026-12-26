/*
 * Schedule 1 line 8a's 80% limit reads taxable income before the NOL deduction
 * (172-F8): "80% of the excess (if any) of taxable income computed without
 * regard to deductions for NOLs" (irs-172-inst-2025::sec::how-to-carry-an-nol-back-or-forward::b02).
 * A gap on the return without the loss must still explain the stop.
 */

import { describe, expect, it } from "vitest";
import { makeFarmFactKey, NOL_KEYS, type FarmFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { line8a } from "../../../../src/federal/schedule-1/nolDeduction.js";
import { evaluateScenario } from "../../../../src/index.js";
import { farm } from "../../../scenarios/synthetic/galina/facts.js";
import { wrenScenario as wren } from "../../../scenarios/synthetic/wren/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...wren.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

describe("a gap on a line the limit adds", () => {
  /* A $90,000 farm loss the engine cannot figure (no material participation), and a $50,000 loss from 2021. */
  const passiveFarm: FarmFactValue = {
    ...farm,
    materiallyParticipated: false,
    productSales: 50000,
  };
  const facts = [
    ...wren.facts,
    row("self_employment", makeFarmFactKey("dryland"), passiveFarm),
    row("other", NOL_KEYS.carryovers, [{ yearOfLoss: 2021, carryoverTo2025: 50000 }]),
  ];

  it("leaves line 8a without an amount", () => {
    const result = evaluateScenario({
      filing: { id: "line-8a-gap", taxYear: wren.taxYear },
      facts,
      decisions: wren.decisions,
      authEmail: null,
    });
    const field = (id: string) =>
      result.forms.get("schedule-1")?.fields.find((each) => each.fieldId === `schedule-1.${id}`)
        ?.result;
    expect(field("0.line.6")).toMatchObject({ ok: false, unsupported: true });
    const farmLine = field("0.line.6");
    if (!farmLine || farmLine.ok) throw new Error("Expected a farm loss gap");
    expect(field("0.line.8a")).toMatchObject({
      ok: false,
      unsupported: true,
      reason: expect.stringContaining(farmLine.reason),
    });
  });
});

it("cannot substitute the current return when the pass without the loss is missing", () => {
  const info = { nolCarryovers: [{ yearOfLoss: 2021, carryoverTo2025: 4000 }] };
  const form = { "form-1040.line.12e": 15750, "form-1040.line.1z": 15000 };
  expect(line8a(form, info)).toMatchObject({
    unsupported: true,
    reason: expect.stringContaining("without the NOL"),
  });
});
