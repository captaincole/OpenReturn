/*
 * Schedule CA (540) line 3 column B for a business subject to IRC 280E:
 * California allows a licensed cannabis business its expenses (R&TC 17209,
 * ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04), and
 * only a licensee (decision schedule-ca-3). FTB 4197 column (b) reads the same
 * expenses (decision 4197-1). The nalesean store: $480,000 of federal profit,
 * $310,000 of expenses.
 */

import { describe, expect, it } from "vitest";
import { makeBusinessFactKey, type BusinessFactValue } from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import type { ScheduleCaFilingInfo } from "../../../../../src/state/ca/schedule-ca/filingInfo.js";
import { section280EColumn } from "../../../../../src/state/ca/schedule-ca/section280E.js";
import { naleseanScenario as base } from "../../../../scenarios/synthetic/nalesean/index.js";

const KEY = makeBusinessFactKey("tairen-leaf");
const ACTIVITY_KEY = "ca_cannabis_activity.tairen-leaf";

type Change = (value: BusinessFactValue) => BusinessFactValue;

function evaluate(change: Change, keep: (fact: TaxFactRow) => boolean = () => true) {
  const facts = base.facts
    .filter(keep)
    .map((fact) =>
      fact.key === KEY ? { ...fact, value: change(fact.value as BusinessFactValue) } : fact,
    );
  const result = evaluateScenario({
    filing: { id: "schedule-ca-280e-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  return (formId: string, fieldId: string) => {
    const form = result.forms.get(formId);
    if (!form?.mustFile.ok || form.mustFile.value !== true) return "not filed";
    const field = form.fields.find((each) => each.fieldId === `${formId}.${fieldId}`);
    if (field === undefined || field.result.ok)
      return field?.result.ok ? field.result.value : undefined;
    return field.result.unsupported === true ? { gap: field.result.reason } : undefined;
  };
}

const same: Change = (value) => value;

describe("a licensed business subject to IRC 280E", () => {
  const field = evaluate(same);

  it("takes the expenses back in line 3 column B", () => {
    expect(field("schedule-ca", "0.line.b3_federal")).toBe(480000);
    expect(field("schedule-ca", "0.line.b3_subtractions")).toBe(310000);
    expect(field("schedule-ca", "0.line.b3_additions")).toBeUndefined();
  });

  it("keeps California AGI at the profit California allows, less half the SE tax", () => {
    // 462,654 federal AGI less 310,000.
    expect(field("form-540", "line.17_ca_agi")).toBe(152654);
  });

  it("reports the same expenses in FTB 4197 column (b)", () => {
    expect(field("form-4197", "0.part1.1_deductions_claimed_col_b")).toBe(310000);
  });
});

describe("a business subject to IRC 280E with no California license", () => {
  const field = evaluate(same, (fact) => fact.key !== ACTIVITY_KEY);

  it("gets no column B amount: California follows 280E (R&TC 17201)", () => {
    expect(field("schedule-ca", "0.line.b3_subtractions")).toBeUndefined();
    expect(field("form-540", "line.17_ca_agi")).toBe(462654);
    expect(field("form-4197", "0.part1.1_deductions_claimed_col_b")).toBe("not filed");
  });
});

describe("the answer unstated", () => {
  const field = evaluate(({ subjectToSection280E: _, ...value }) => value);

  it("leaves column B blank and FTB 4197 as before", () => {
    expect(field("schedule-ca", "0.line.b3_federal")).toBe(170000);
    expect(field("schedule-ca", "0.line.b3_subtractions")).toBeUndefined();
    expect(field("form-4197", "0.part1.1_deductions_claimed_col_b")).toBe(310000);
  });
});

describe("a home office", () => {
  const field = evaluate((value) => ({
    ...value,
    homeOffice: {
      homeSquareFeet: 2000,
      businessSquareFeet: 200,
      sameAreaAllYear: true,
      allGrossIncomeFromHome: true,
    },
  }));

  it("adds line 30 as figured without 280E: 200 square feet at $5", () => {
    expect(field("schedule-ca", "0.line.b3_subtractions")).toBe(311000);
    expect(field("form-4197", "0.part1.1_deductions_claimed_col_b")).toBe(311000);
  });
});

describe("expenses above gross income", () => {
  const smaller = (value: BusinessFactValue) => ({ ...value, grossReceipts: 500000 });

  it("is a gap while the California loss's at-risk answer is not given", () => {
    const field = evaluate(smaller);
    expect(field("schedule-c", "0.line.31")).toBe(80000);
    expect(field("schedule-ca", "0.line.b3_subtractions")).toMatchObject({
      gap: expect.stringContaining("loss for California"),
    });
  });

  it("subtracts every expense when all of the investment is at risk", () => {
    const field = evaluate((value) => ({ ...smaller(value), allInvestmentAtRisk: true }));
    expect(field("schedule-ca", "0.line.b3_subtractions")).toBe(310000);
  });
});

describe("section280EColumn", () => {
  const info = (addBack: ScheduleCaFilingInfo["caSection280EAddBack"]) =>
    ({ caSection280EAddBack: addBack }) as ScheduleCaFilingInfo;

  it("puts the amount in column B only", () => {
    expect(section280EColumn(info(310000), "subtraction")).toBe(310000);
    expect(section280EColumn(info(310000), "addition")).toBe(0);
  });

  it("waits, and carries a gap", () => {
    expect(section280EColumn(info({ waits: true }), "subtraction")).toBeUndefined();
    expect(section280EColumn(info({ gap: "why" }), "subtraction")).toMatchObject({
      unsupported: true,
    });
  });
});
