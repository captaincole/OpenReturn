/*
 * Schedule 1 line 20 on a whole joint return: who contributes, what the line
 * waits for, the named gaps, and the spouse's Form 8606 line 1. Before
 * 2026-12-22 a contribution of the spouse alone left line 20 blank with no gap
 * and no question. The base is alex with a filing status of married filing
 * jointly and the W-2 and spouse of each test.
 */

import { describe, expect, it } from "vitest";
import {
  ADJUSTMENT_KEYS,
  makeBusinessFactKey,
  makeTaxFavoredAccountsFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  OTHER_INCOME_KEYS,
  SPOUSE_KEYS,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import {
  PLAN_OWNER_GAP,
  SECTION_501C18_GAP,
} from "../../../../src/federal/schedule-1/iraAnswers.js";
import {
  ADOPTION_GAP,
  NONDEDUCTIBLE_DISAGREES,
} from "../../../../src/federal/schedule-1/iraDeduction.js";
import { COMPENSATION_OWNER_GAP } from "../../../../src/federal/schedule-1/iraLine.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

type Owner = "taxpayer" | "spouse";

const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0],
  id: `f-${key}`,
  category,
  key,
  value,
});
const w2 = (owner: Owner | undefined, box1: number, more: Partial<W2FactValue> = {}) =>
  fact("wages", makeW2FactKey(owner ?? "unplaced"), {
    owner,
    employerName: `Employer of ${owner}`,
    box1,
    box2: 0,
    ...more,
  });
const ira = (owner: Owner, contributions: number, more: object = {}) =>
  fact("retirement", makeTraditionalIraFactKey(owner), { contributions, ...more });
const accounts = (owner: Owner, value: object) =>
  fact("retirement", makeTaxFavoredAccountsFactKey(owner), value);
const spouseBorn = fact("identity", SPOUSE_KEYS.dob, "03/04/1985");
const plan = { box13: { retirementPlan: true } };

function evaluate(...facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "joint-ira-test", taxYear: base.taxYear },
    facts: [...base.facts.filter((each) => each.category !== "wages"), ...facts],
    decisions: base.decisions.map((each) =>
      each.decisionKey === "decisions.scope.filing_status"
        ? { ...each, decision: "married_filing_jointly" }
        : each,
    ),
    authEmail: null,
  });
  const resultOf = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const form8606 = result.forms.get("form-8606");
  return {
    line20: resultOf("schedule-1", "1.line.20"),
    line26: resultOf("schedule-1", "1.line.26"),
    missing: result.forms.get("schedule-1")?.missingInputs,
    files8606: form8606?.mustFile.ok === true && form8606.mustFile.value === true,
    line1: resultOf("form-8606", "0.line.1_nondeductible_traditional_contributions"),
  };
}
const amount = (value: number) => ({ ok: true, value });
const gap = (reason: string) => ({ ok: false, unsupported: true, reason });

describe("Schedule 1 line 20 on a joint return", () => {
  it("only the spouse contributes: $7,000, and Schedule 1 files for it", () => {
    const run = evaluate(w2("taxpayer", 60_000), ira("spouse", 7_000), spouseBorn);
    expect(run.line20).toMatchObject(amount(7_000));
    expect(run.line26).toMatchObject(amount(7_000));
    expect(run.missing).toEqual([]);
    expect(run.files8606).toBe(false);
  });
  it("only the taxpayer contributes: $7,000, and no answer about the spouse is asked", () => {
    const run = evaluate(w2("taxpayer", 60_000), ira("taxpayer", 7_000));
    expect(run.line20).toMatchObject(amount(7_000));
    expect(run.missing).toEqual([]);
  });
  it("both contribute: $14,000", () => {
    const both = [ira("taxpayer", 7_000), ira("spouse", 7_000)];
    expect(evaluate(w2("taxpayer", 60_000), ...both, spouseBorn).line20).toMatchObject(
      amount(14_000),
    );
  });
  it("the covered spouse inside the range deducts $3,500; Form 8606 line 1 has the rest", () => {
    const wages = [w2("taxpayer", 76_000), w2("spouse", 60_000, plan)];
    const run = evaluate(...wages, ira("spouse", 7_000), spouseBorn);
    expect(run.line20).toMatchObject(amount(3_500));
    expect(run.line1).toMatchObject(amount(3_500));
  });
  it("the spouse is not covered and the taxpayer is: the range starts at $236,000", () => {
    const run = evaluate(w2("taxpayer", 238_500, plan), ira("spouse", 7_000), spouseBorn);
    expect(run.line20).toMatchObject(amount(5_250));
    expect(run.line1).toMatchObject(amount(1_750));
  });
  it("last year's excess of the spouse's own counts on line 11b", () => {
    const excess = accounts("spouse", {
      traditionalIraPriorExcess: 2_000,
      traditionalIraYearEndValue: 9_000,
    });
    const wages = w2("taxpayer", 60_000);
    expect(evaluate(wages, ira("spouse", 4_000), excess, spouseBorn).line20).toMatchObject(
      amount(6_000),
    );
    expect(evaluate(wages, excess, spouseBorn).line20).toMatchObject(amount(2_000));
  });
  it("a small business alone: the profit less the deductible part of the tax", () => {
    // $8,000 of profit: Schedule SE line 12 is $1,130 and line 13 is $565, so $7,435 is the limit.
    const business = fact("self_employment", makeBusinessFactKey("potter"), {
      owner: "taxpayer",
      activity: "Pottery",
      accountingMethod: "cash",
      materiallyParticipated: true,
      startedThisYear: false,
      paymentsRequire1099: false,
      sellsGoods: false,
      grossReceipts: 8_000,
    });
    const facts = [business, ira("spouse", 8_000), accounts("taxpayer", {})];
    const older = fact("identity", SPOUSE_KEYS.dob, "03/04/1970");
    expect(evaluate(...facts, older).line20).toMatchObject(amount(7_435));
  });
});

describe("what line 20 waits for on a joint return", () => {
  it("the spouse's date of birth", () => {
    const run = evaluate(w2("taxpayer", 60_000), ira("spouse", 7_000));
    expect(run.line20).toMatchObject({ ok: false });
    expect(run.line26).toMatchObject({ ok: false });
    expect(run.missing).toEqual([SPOUSE_KEYS.dob]);
  });
  it("with little pay, the Roth IRA contributions of the spouse who has it", () => {
    const facts = [w2("taxpayer", 10_000), ira("spouse", 7_000), spouseBorn];
    expect(evaluate(...facts).missing).toEqual([makeTaxFavoredAccountsFactKey("taxpayer")]);
    const none = evaluate(...facts, accounts("taxpayer", {}));
    expect(none.line20).toMatchObject(amount(7_000));
    const some = evaluate(...facts, accounts("taxpayer", { rothIraContributions: 5_000 }));
    expect(some.line20).toMatchObject(amount(5_000));
  });
  it("a W-2 with a plan at work that no fact places with one spouse", () => {
    const facts = [w2("taxpayer", 60_000), ira("spouse", 7_000), spouseBorn];
    expect(evaluate(...facts, w2(undefined, 9_000, plan)).missing).toEqual([
      makeW2FactKey("unplaced"),
    ]);
    expect(evaluate(...facts, w2(undefined, 9_000)).line20).toMatchObject(amount(7_000));
  });
});

describe("the cases that stay a named gap on a joint return", () => {
  const spouseGives = [ira("spouse", 7_000), spouseBorn];
  it("little pay, and alimony that no fact gives to one spouse", () => {
    const alimony = [
      fact("other", OTHER_INCOME_KEYS.alimonyReceived, 20_000),
      fact("other", OTHER_INCOME_KEYS.alimonyReceivedAgreementDate, "2015-01-01"),
      fact("other", OTHER_INCOME_KEYS.alimonyReceivedAgreementExcludes, false),
    ];
    const none = accounts("taxpayer", {});
    expect(evaluate(w2("taxpayer", 5_000), ...spouseGives, ...alimony, none).line20).toMatchObject(
      gap(COMPENSATION_OWNER_GAP),
    );
    expect(evaluate(w2("taxpayer", 50_000), ...spouseGives, ...alimony).line20).toMatchObject(
      amount(7_000),
    );
  });
  it("contributions to a section 501(c)(18) plan", () => {
    const codeH = w2("taxpayer", 60_000, { box12: [{ code: "H", amount: 500 }] });
    expect(evaluate(codeH, ...spouseGives).line20).toMatchObject(gap(SECTION_501C18_GAP));
  });
  it("a self-employed plan deduction with no one self-employed spouse", () => {
    const deduction = fact("other", ADJUSTMENT_KEYS.selfEmployedPlanDeduction, 3_000);
    expect(evaluate(w2("taxpayer", 60_000), deduction, ...spouseGives).line20).toMatchObject(
      gap(PLAN_OWNER_GAP),
    );
  });
  it("either spouse's plan with either spouse's excluded adoption benefits", () => {
    const benefits = { box12: [{ code: "T", amount: 5_000 }] };
    const wages = [w2("taxpayer", 60_000, benefits), w2("spouse", 9_000, plan)];
    expect(evaluate(...wages, ...spouseGives).line20).toMatchObject(gap(ADOPTION_GAP));
  });
  it("a stated nondeductible amount of the spouse that the worksheet does not leave", () => {
    const stated = ira("spouse", 7_000, { nondeductibleContributions: 1_000 });
    expect(evaluate(w2("taxpayer", 60_000), stated, spouseBorn).line20).toMatchObject(
      gap(NONDEDUCTIBLE_DISAGREES),
    );
  });
});
