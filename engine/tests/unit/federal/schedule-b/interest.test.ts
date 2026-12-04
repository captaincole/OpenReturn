/*
 * Schedule B lines 1 to 4 on a whole return: line 4 with a line 3 the engine
 * cannot figure, Form 1099-INT box 10 (market discount) and boxes 11 and 12
 * (bond premium, the "ABP Adjustment"). The synthetic odessa scenario is the
 * base: its interest is $14,042.37 and Form 8815 files.
 */

import { describe, expect, it } from "vitest";
import {
  BOND_PREMIUM_ELECTION_KEY,
  isInterestFactKey,
  isSavingsBondCashedFactKey,
  isSavingsBondExpenseFactKey,
  makeInterestFactKey,
  type InterestFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { FOREIGN_EXCLUSION_GAP } from "../../../../src/federal/8815/line9Gaps.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { odessaScenario as base } from "../../../scenarios/synthetic/odessa/index.js";

const template = base.facts.find((fact) => isInterestFactKey(fact.key))!;
const is8815Fact = (fact: TaxFactRow) =>
  isSavingsBondCashedFactKey(fact.key) || isSavingsBondExpenseFactKey(fact.key);
/* No Form 8815: Schedule B line 4 is line 2. */
const without8815 = base.facts.filter((fact) => !is8815Fact(fact));
/* No Form 8815 and no interest: only the facts added by a test. */
const noInterest = without8815.filter((fact) => !isInterestFactKey(fact.key));

const interest = (slug: string, value: Omit<InterestFactValue, "payerName">): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeInterestFactKey(slug),
  value: { payerName: "Harbor Brokerage", ...value },
});

const election = (elects: boolean): TaxFactRow => ({
  ...template,
  id: "f-bond-premium-election",
  key: BOND_PREMIUM_ELECTION_KEY,
  value: elects,
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-b-interest-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const missing = (formId: string) => form(formId)?.missingInputs ?? [];
  return { files, field, value, missing };
}

const LINE_2 = "0.line.2_total_interest";
const LINE_3 = "0.line.3_excludable_savings_bond_interest";
const LINE_4 = "0.line.4_taxable_interest";
const row = (rowNumber: number) =>
  [`0.line.1_payer_name_${rowNumber}`, `0.line.1_amount_${rowNumber}`] as const;

describe("schedule-b-F1: line 4 with a line 3 the engine cannot figure", () => {
  const with2555 = [
    ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.must_file_2555"),
    decision("decisions.scope.must_file_2555", true),
  ];

  it("line 4 and Form 1040 line 2b are the gap of line 3, not line 2 alone", () => {
    const run = evaluate(base.facts, with2555);
    expect(run.field("schedule-b", LINE_3)).toMatchObject({
      unsupported: true,
      reason: FOREIGN_EXCLUSION_GAP,
    });
    expect(run.value("schedule-b", LINE_2)).toBe(14042);
    expect(run.field("schedule-b", LINE_4)).toMatchObject({
      unsupported: true,
      reason: FOREIGN_EXCLUSION_GAP,
    });
    expect(run.field("form-1040", "line.2b")).toMatchObject({ unsupported: true });
  });

  it("a figured line 3 still comes off line 2", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-b", LINE_4)).toBe(14042 - 1888);
    expect(run.value("form-1040", "line.2b")).toBe(14042 - 1888);
  });
});

describe("schedule-b-F1 waiting: line 4 waits while line 3 waits", () => {
  const noStatus = base.decisions.filter(
    (each) => each.decisionKey !== "decisions.scope.filing_status",
  );

  it("no filing status: Form 8815 line 14 waits, so line 4 and Form 1040 line 2b wait", () => {
    const run = evaluate(base.facts, noStatus);
    expect(run.files("form-8815")).toBe(true);
    expect(run.value("form-8815", "0.line.14_excludable_bond_interest")).toBeUndefined();
    expect(run.value("schedule-b", LINE_2)).toBe(14042);
    expect(run.value("schedule-b", LINE_4)).toBeUndefined();
    expect(run.field("schedule-b", LINE_4)).not.toMatchObject({ unsupported: true });
    expect(run.value("form-1040", "line.2b")).toBeUndefined();
  });

  it("no Form 8815 exclusion (nothing applies): line 4 is line 2 with no filing status", () => {
    const run = evaluate(without8815, noStatus);
    expect(run.value("schedule-b", LINE_4)).toBe(14042);
  });
});

describe("schedule-b-F2: box 10, market discount, is taxable interest", () => {
  it("adds to the payer's row, lines 2 and 4, and Form 1040 line 2b", () => {
    const run = evaluate([...without8815, interest("harbor", { box1: 2000, box10: 500 })]);
    const [name, amount] = row(3);
    expect(run.value("schedule-b", name)).toBe("Harbor Brokerage");
    expect(run.value("schedule-b", amount)).toBe(2500);
    expect(run.value("schedule-b", LINE_2)).toBe(16542);
    expect(run.value("schedule-b", LINE_4)).toBe(16542);
    expect(run.value("form-1040", "line.2b")).toBe(16542);
  });

  it("counts toward the $1,500 test", () => {
    const run = evaluate([...noInterest, interest("harbor", { box1: 1200, box10: 500 })]);
    expect(run.files("schedule-b")).toBe(true);
    expect(run.value("schedule-b", LINE_4)).toBe(1700);
    expect(run.value("form-1040", "line.2b")).toBe(1700);
  });

  it("on a tax-exempt bond is taxable interest too; without Schedule B, line 2b adds it", () => {
    const run = evaluate([...noInterest, interest("harbor", { box8: 1200, box10: 300 })]);
    expect(run.files("schedule-b")).toBe(false);
    expect(run.value("form-1040", "line.2a")).toBe(1200);
    expect(run.value("form-1040", "line.2b")).toBe(300);
  });
});

describe("schedule-b-F3: boxes 11 and 12, bond premium", () => {
  const premium = interest("harbor", { box1: 2000, box11: 300 });

  it("with the section 171 election: a subtotal, then the ABP Adjustment", () => {
    const run = evaluate([...noInterest, premium, election(true)]);
    expect(run.files("schedule-b")).toBe(true);
    expect(run.value("schedule-b", row(1)[1])).toBe(2000);
    expect(run.value("schedule-b", row(2)[0])).toBe("Subtotal");
    expect(run.value("schedule-b", row(2)[1])).toBe(2000);
    expect(run.value("schedule-b", row(3)[0])).toBe("ABP Adjustment");
    expect(run.value("schedule-b", row(3)[1])).toBe(300);
    expect(run.value("schedule-b", LINE_2)).toBe(1700);
    expect(run.value("schedule-b", LINE_4)).toBe(1700);
    expect(run.value("form-1040", "line.2b")).toBe(1700);
    expect(run.missing("schedule-b")).not.toContain(BOND_PREMIUM_ELECTION_KEY);
  });

  it("box 12 reduces the Treasury interest of box 3 the same way", () => {
    const treasury = interest("harbor", { box3: 2000, box12: 250 });
    const run = evaluate([...noInterest, treasury, election(true)]);
    expect(run.value("schedule-b", LINE_2)).toBe(1750);
    expect(run.value("form-1040", "line.2b")).toBe(1750);
  });

  it("Schedule B files for the adjustment below $1,500", () => {
    const small = interest("harbor", { box1: 1000, box11: 300 });
    const run = evaluate([...noInterest, small, election(true)]);
    expect(run.files("schedule-b")).toBe(true);
    expect(run.value("form-1040", "line.2b")).toBe(700);
  });

  it("without the election: no adjustment", () => {
    const run = evaluate([...noInterest, premium, election(false)]);
    expect(run.value("schedule-b", row(2)[0])).toBeUndefined();
    expect(run.value("schedule-b", LINE_2)).toBe(2000);
    expect(run.value("form-1040", "line.2b")).toBe(2000);
  });

  it("with no answer: Schedule B files and asks, and line 2b waits", () => {
    const run = evaluate([...noInterest, premium]);
    expect(run.files("schedule-b")).toBe(true);
    expect(run.missing("schedule-b")).toContain(BOND_PREMIUM_ELECTION_KEY);
    expect(run.value("schedule-b", LINE_2)).toBeUndefined();
    expect(run.field("schedule-b", LINE_2)).not.toMatchObject({ unsupported: true });
    expect(run.value("form-1040", "line.2b")).toBeUndefined();
    expect(run.field("form-1040", "line.2b")).not.toMatchObject({ unsupported: true });
  });

  it("premium above the payer's interest is a gap (Schedule A line 16 takes the excess)", () => {
    const over = interest("harbor", { box1: 200, box11: 300 });
    const run = evaluate([...noInterest, over, election(true)]);
    expect(run.field("schedule-b", LINE_2)).toMatchObject({ unsupported: true });
    expect(run.field("schedule-b", LINE_4)).toMatchObject({ unsupported: true });
    expect(run.field("form-1040", "line.2b")).toMatchObject({ unsupported: true });
  });
});
