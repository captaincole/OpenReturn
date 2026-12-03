/*
 * Law audit 8995-a-F2: Schedule C (Form 8995-A) nets a business whose QBI is a
 * loss, even when its Schedule C line 31 is a profit. QBI is the business's
 * income less its deductions, Form 4797's ordinary loss among them
 * (irs-8995-inst-2025::sec::determining-your-qualified-business::b06), and the
 * schedule is "Loss Netting and Carryforward"
 * (irs-8995a-inst-2025::sec::general-instructions::b01; the QBI of each trade
 * or business, cfr-26-2025::sec::s1.199a-1::d-2-iv-A).
 *
 * dena's identity and answers, with her business and payments replaced: wages
 * of $300,000 and two businesses. Business A has a $5,000 profit and abandons
 * a $25,000 machine (Form 4797 line 10, an ordinary loss); B has $100,000.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeBusinessPropertySaleFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type BusinessPropertySaleFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { denaScenario as dena } from "../../../scenarios/synthetic/dena/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: dena.userId,
  taxYear: dena.taxYear,
  category,
  key,
  value,
  sourceNote: "unit test",
  createdAt: "2026-12-02T00:00:00Z",
});

const business = (id: string, grossReceipts: number): TaxFactRow =>
  row("self_employment", makeBusinessFactKey(id), {
    activity: id,
    name: id,
    grossReceipts,
    sellsGoods: false,
    materiallyParticipated: true,
    specifiedService: false,
    w2WagesPaid: 100000,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue);

const abandonedMachine = row("other", makeBusinessPropertySaleFactKey("machine"), {
  description: "Machine",
  kind: "section_1245",
  dateAcquired: "2020-01-01",
  dateSold: "2025-06-01",
  grossSalesPrice: 0,
  costOrOtherBasis: 25000,
  depreciationAllowed: 0,
  abandoned: true,
  businessId: "shop-a",
} satisfies BusinessPropertySaleFactValue);

const wages = row("wages", makeW2FactKey("employer"), {
  employerName: "Employer",
  employerEin: "00-0000001",
  box1: 300000,
  box2: 60000,
  box3: 176100,
  box5: 300000,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "8995-a-loss-netting", taxYear: dena.taxYear },
    facts: [...dena.facts.filter((fact) => fact.category === "identity"), ...facts],
    decisions: dena.decisions,
    authEmail: null,
  });
  const field = (formId: string, line: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
  const value = (formId: string, line: string) => {
    const each = field(formId, line);
    return each?.ok ? each.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { field, value, files };
}

describe("8995-a-F2: a business with a profit and a QBI loss", () => {
  const run = evaluate([
    wages,
    business("shop-a", 5000),
    business("shop-b", 100000),
    abandonedMachine,
  ]);

  it("Form 4797 line 10 takes the $25,000 loss", () => {
    expect(run.value("form-4797", "0.line.10_row1_col_g")).toBe(-25000);
  });

  it("files Schedule C (Form 8995-A)", () => {
    expect(run.files("form-8995-a-schedule-c")).toBe(true);
  });

  /*
   * Schedule SE line 13: 105,000 x 0.9235 x 2.9% = 2,812.06, half 1,406. Gross
   * income 5,000 and 100,000: A takes 5/105 (66.95), B 100/105 (1,339.05).
   * A: 5,000 - 25,000 - 66.95 = -20,067; B: 100,000 - 1,339.05 = 98,661.
   */
  it("nets A's QBI loss against B: column (c) 0 and 78,594", () => {
    expect(run.value("form-8995-a-schedule-c", "0.line.1_col_a_qbi_a")).toBe(-20067);
    expect(run.value("form-8995-a-schedule-c", "0.line.1_col_a_qbi_b")).toBe(98661);
    expect(run.value("form-8995-a", "0.line.2_a")).toBe(0);
    expect(run.value("form-8995-a", "0.line.2_b")).toBe(78594);
  });

  // 78,594 x 20% = 15,719 (line 39 caps at 20% of taxable income less net capital gain).
  it("line 39 is 15,719", () => {
    expect(run.value("form-8995-a", "1.line.39")).toBe(15719);
  });
});
