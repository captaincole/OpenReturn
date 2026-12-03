/*
 * Schedule 1 line 8a's 80% limit reads taxable income before the NOL deduction
 * (172-F8): "80% of the excess (if any) of taxable income computed without
 * regard to deductions for NOLs" (irs-172-inst-2025::sec::how-to-carry-an-nol-back-or-forward::b02).
 * A line it adds that is a gap, or an item figured from AGI that reads line
 * 8a, leaves the limit unknown.
 */

import { describe, expect, it } from "vitest";
import { makeFarmFactKey, NOL_KEYS, type FarmFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import {
  AGI_ITEMS_GAP,
  line8a,
  type Info,
} from "../../../../src/federal/schedule-1/nolDeduction.js";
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
    expect(field("0.line.8a")).toMatchObject({ ok: false });
  });
});

describe("a performing artist's expenses", () => {
  /* Test 4 of a qualified performing artist reads AGI, and AGI takes line 8a off. */
  const info = {
    nolCarryovers: [{ yearOfLoss: 2021, carryoverTo2025: 4000 }],
    mustFile: { "form-2106": { value: true } },
    form2106Totals: {
      scheduleOne: 0,
      performingArts: 3000,
      impairment: 0,
      excessReimbursement: 0,
      depreciation: false,
    },
  } as unknown as Info;

  it("make the limit a gap", () => {
    const form = { "form-1040.line.12e": 15750, "form-1040.line.1z": 15000 };
    expect(line8a(form, info)).toMatchObject({ unsupported: true, reason: AGI_ITEMS_GAP });
  });
});
