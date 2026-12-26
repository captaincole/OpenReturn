/*
 * Schedule CA (540) line 2 column C: the federally tax-exempt interest that
 * California taxes (state/ca/schedule-ca/statedAdjustments.ts). No form names
 * the bonds' state, so the return waits for the owner's answer. The base is the
 * couple of tcb-ca-006 with one W-2 of $450,000 and no other income.
 *
 * By hand, all $20,000 from another state's bonds: taxable income 450,000 +
 * 20,000 - 11,412 = 458,588, and Form 540 line 31 is 6,403.94 + 9.3% x (458,588
 * - 145,448) = 35,526 (ca-540nr-booklet-2025::sec::schedule-x::b01, Schedule Y).
 * None of it: 6,403.94 + 9.3% x (438,588 - 145,448) = 33,666.
 */

import { describe, expect, it } from "vitest";
import {
  caCaliforniaAmountKey,
  caScheduleCaAdditionKey,
  INVESTMENT_INTEREST_KEYS,
  K1_CATEGORY,
  makeDividendFactKey,
  makeInterestFactKey,
  makeSCorporationK1FactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { californiaGrossInvestmentIncome } from "../../../../../src/state/ca/3526/income.js";
import { factQualification } from "../../../../../src/state/ca/540-2ez/qualification.js";
import { form540NRMustFile } from "../../../../../src/state/ca/540nr/mustFile.js";
import { nildraScenario as nildra } from "../../../../scenarios/synthetic/nildra/index.js";
import { tcbCa006Scenario as couple } from "../../../../scenarios/tcb-ca-006/index.js";
import { malenarin, nr, run, stated, withDecisions } from "../schedule-ca-540nr/helpers.js";

const KEY = caScheduleCaAdditionKey("2b");
const LINE_2B_C = "schedule-ca.0.line.2b_additions";
const LINE_10_C = "schedule-ca.2.line.b10_additions";
const CA_AGI = "form-540.line.17_ca_agi";
const CA_TAX = "form-540.line.31_tax_amount";

const interest = (boxes: object) =>
  stated(
    makeInterestFactKey("harbor-brokerage"),
    { payerName: "Harbor Brokerage", ...boxes },
    "investment_income",
  );
const fundDividends = (box12: number) =>
  stated(
    makeDividendFactKey("municipal-fund"),
    { payerName: "Lakeshore Municipal Fund", box12 },
    "investment_income",
  );
const k1 = stated(
  makeSCorporationK1FactKey("shadar-bindery"),
  {
    form: "1120-S",
    entityName: "Shadar Bindery, Inc.",
    entityEin: "00-0072031",
    boxes: [{ box: "16", code: "A", amount: 5000 }],
  },
  K1_CATEGORY,
);
const answer = (amount: number, taxExemptInterest = 20_000) =>
  stated(KEY, { amount, taxExemptInterest });

const W2 = couple.facts.find((fact) => fact.key === makeW2FactKey("starbucks"))!;
const facts = [
  ...couple.facts.filter((fact) => fact.category !== "wages"),
  { ...W2, value: { ...(W2.value as W2FactValue), box1: 450_000, box5: 450_000, box16: 450_000 } },
];
const decisions = withDecisions(couple.decisions, {
  "decisions.scope.must_file_schedule_ca": true,
});
const joint = (...rows: TaxFactRow[]) => run([...facts, ...rows], decisions);

describe("Schedule CA (540) line 2 column C asks about tax-exempt interest", () => {
  it("a couple with $450,000 of wages and $20,000 in 1099-INT box 8: the return waits", () => {
    const { value, gap, pending } = joint(interest({ box8: 20_000 }));
    expect(value("form-1040.line.2a")).toBe(20_000);
    expect(pending()).toContain(KEY);
    expect(value(LINE_2B_C)).toBeUndefined();
    expect(gap(LINE_2B_C)).toBe(false);
    expect(value(LINE_10_C)).toBeUndefined();
    expect(value(CA_AGI)).toBeUndefined();
  });

  it("all of it from another state's bonds: $1,860 more tax than with none of it", () => {
    const all = joint(interest({ box8: 20_000 }), answer(20_000));
    expect(all.pending()).not.toContain(KEY);
    expect(all.value(LINE_2B_C)).toBe(20_000);
    expect(all.value(CA_AGI)).toBe(470_000);
    expect(all.value(CA_TAX)).toBe(35_526);
    const none = joint(interest({ box8: 20_000 }), answer(0));
    expect(none.pending()).not.toContain(KEY);
    expect(none.value(LINE_2B_C)).toBeUndefined();
    expect(none.value(CA_AGI)).toBe(450_000);
    expect(none.value(CA_TAX)).toBe(33_666);
  });

  it("asks for a fund's exempt-interest dividends and a K-1's tax-exempt interest too", () => {
    expect(joint(fundDividends(8000)).pending()).toContain(KEY);
    expect(joint(k1).pending()).toContain(KEY);
  });

  it("asks again when the answer was taken back, or is under a category the line does not read", () => {
    for (const row of [stated(KEY, null), { ...answer(20_000), category: "investment_income" }]) {
      const { value, pending } = joint(interest({ box8: 20_000 }), row);
      expect(pending()).toContain(KEY);
      expect(value(CA_AGI)).toBeUndefined();
    }
  });

  it("asks nothing with no tax-exempt interest left on Form 1040 line 2a", () => {
    expect(joint(interest({ box1: 900, box3: 400 })).pending()).not.toContain(KEY);
    expect(joint(interest({ box8: 700, box13: 700 })).pending()).not.toContain(KEY);
  });

  it("asks nothing with no California return", () => {
    const texas = withDecisions(decisions, { "decisions.scope.must_file_ca_540": false });
    const { pending } = run([...facts, interest({ box8: 20_000 })], texas);
    expect(pending()).not.toContain(KEY);
  });
});

describe("the other California forms that read the amount", () => {
  const incomeOf = (...rows: TaxFactRow[]) =>
    californiaGrossInvestmentIncome(makeResolverInputs({ facts: [...facts, ...rows], decisions }));

  it("FTB 3526 line 4a waits with it", () => {
    const form = interest({ box1: 900, box8: 20_000 });
    expect(incomeOf(form)).toEqual({ waitsOn: [KEY] });
    expect(incomeOf(form, answer(4000)).amount).toBe(4900);
    const paid = stated(INVESTMENT_INTEREST_KEYS.expensePaid, 3000, "investment_income");
    expect(joint(form, paid).value("form-3526.0.line.4a_gross_investment_income")).toBeUndefined();
  });

  it("Schedule CA (540NR) asks, then asks for column E of line 2b", () => {
    const own = malenarin.facts.filter(
      (fact) => fact.key !== caCaliforniaAmountKey("2b") && fact.category !== "investment_income",
    );
    const asked = run([...own, interest({ box8: 6000 })]);
    expect(asked.pending()).toContain(KEY);
    expect(asked.value(nr("0.line.2b_additions"))).toBeUndefined();
    const added = run([...own, interest({ box8: 6000 }), answer(6000, 6000)]);
    expect(added.value(nr("0.line.2b_total_ca_law"))).toBe(6000);
    expect(added.gap(nr("0.line.2b_ca_amounts"))).toBe(false);
    expect(added.pending()).toContain(caCaliforniaAmountKey("2b"));
  });

  it("Form 540 2EZ has no line for it: every kind rules the form out", () => {
    const reasonsWith = (row: TaxFactRow) =>
      factQualification(makeResolverInputs({ facts: [...facts, row], decisions }), undefined)
        .reasons;
    const base = factQualification(makeResolverInputs({ facts, decisions }), undefined).reasons;
    for (const row of [interest({ box8: 100 }), fundDividends(100), k1]) {
      expect(reasonsWith(row).length, row.key).toBe(base.length + 1);
    }
  });
});

const CALIFORNIA_PART = caCaliforniaAmountKey("2b");
const allocation = (amount: number, taxExemptInterest: number, addition: number) =>
  stated(CALIFORNIA_PART, { amount, taxExemptInterest, addition });

describe("a California answer belongs to the tax-exempt total it was given for", () => {
  it("drops the old addition when the form is removed, without another question", () => {
    const removed = joint(stated(KEY, 20_000));
    expect(removed.pending()).not.toContain(KEY);
    expect(removed.value(LINE_2B_C)).toBeUndefined();
    expect(removed.value(CA_TAX)).toBe(33_666);
  });

  it("a corrected total cannot support the previous, larger addition", () => {
    const corrected = joint(interest({ box8: 5000 }), answer(20_000));
    expect(corrected.pending()).toContain(KEY);
    expect(corrected.value(CA_TAX)).toBeUndefined();
  });

  it("asks once to confirm a bare number, including zero, whose total is unknown", () => {
    for (const amount of [0, 1000]) {
      expect(joint(interest({ box8: 5000 }), stated(KEY, amount)).pending()).toContain(KEY);
    }
  });

  it("ignores a saved answer with no source, and rejects impossible amounts", () => {
    const gone = joint(answer(20_000));
    expect(gone.value(CA_TAX)).toBe(33_666);
    expect(gone.pending()).not.toContain(KEY);
    for (const amount of [-1, 5001, 20_000]) {
      const result = joint(interest({ box8: 5000 }), answer(amount, 5000));
      expect(result.pending()).toContain(KEY);
      expect(result.value(CA_TAX)).toBeUndefined();
    }
  });

  it("accepts a new answer for the corrected amount and keeps one through a box 1 edit", () => {
    expect(joint(interest({ box8: 5000 }), answer(5000, 5000)).value(CA_TAX)).toBe(34_131);
    const otherInterest = joint(interest({ box8: 20_000, box1: 1000 }), answer(20_000));
    expect(otherInterest.pending()).not.toContain(KEY);
    expect(otherInterest.value(CA_TAX)).toBe(35_619);
  });

  it("a fund below the 50% test adds all of box 12, a qualifying fund only its taxable share", () => {
    const fund = fundDividends(20_000);
    expect(joint(fund, answer(20_000)).value(CA_TAX)).toBe(35_526);
    // The qualifying fund's year-end statement reports 60% exempt in California.
    expect(joint(fund, answer(8000)).value(CA_TAX)).toBe(34_410);
    expect(joint(fundDividends(21_000), answer(8000)).pending()).toContain(KEY);
  });

  it("a change to a K-1 or to a premium counts, even if the old answer still fits", () => {
    const bond = interest({ box8: 15_500, box13: 500 });
    expect(joint(bond, k1, answer(8000)).value(LINE_2B_C)).toBe(8000);
    expect(joint(bond, answer(8000)).pending()).toContain(KEY);
    expect(joint(interest({ box8: 15_500, box13: 500.01 }), k1, answer(8000)).pending()).toContain(
      KEY,
    );
  });

  it("a removed form no longer gives FTB 3526 investment income", () => {
    const inputs = makeResolverInputs({ facts: [...facts, stated(KEY, 20_000)], decisions });
    expect(californiaGrossInvestmentIncome(inputs)).toEqual({ amount: 0, waitsOn: [] });
  });

  it("a removed form no longer rules out Form 540 2EZ", () => {
    const base = factQualification(makeResolverInputs({ facts, decisions }), undefined);
    const inputs = makeResolverInputs({ facts: [...facts, stated(KEY, 20_000)], decisions });
    expect(factQualification(inputs, undefined).reasons).toEqual(base.reasons);
  });
});

describe.each([nildra, malenarin])("Schedule CA (540NR), $name", (scenario) => {
  const own = scenario.facts.filter(
    (fact) => fact.key !== CALIFORNIA_PART && fact.category !== "investment_income",
  );
  const evaluate = (...rows: TaxFactRow[]) => run([...own, ...rows], scenario.decisions);
  const bonds = interest({ box8: 20_000 });
  const californiaPart = scenario === nildra ? 5000 : 0;
  const columnE = nr("0.line.2b_ca_amounts");

  it("does not ask for E on a wrong-category addition, or until C is known", () => {
    const wrong = evaluate(bonds, { ...answer(20_000), category: "investment_income" });
    expect(wrong.pending()).toContain(KEY);
    expect(wrong.pending()).not.toContain(CALIFORNIA_PART);
  });

  it("retiring the interest retires both the worldwide and the California share", () => {
    const removed = evaluate(stated(KEY, 20_000), stated(CALIFORNIA_PART, californiaPart));
    expect(removed.pending()).not.toContain(KEY);
    expect(removed.pending()).not.toContain(CALIFORNIA_PART);
    expect(removed.value(nr("0.line.2b_additions"))).toBeUndefined();
    expect(removed.value(columnE)).toBeUndefined();
  });

  it("asks C first after the bonds change, then E even if C was reconfirmed unchanged", () => {
    const part = allocation(californiaPart, 20_000, 8000);
    const changed = interest({ box8: 15_000 });
    const stale = evaluate(changed, answer(8000), part);
    expect(stale.pending()).toContain(KEY);
    expect(stale.pending()).not.toContain(CALIFORNIA_PART);
    expect(stale.value(columnE)).toBeUndefined();
    const confirmed = evaluate(changed, answer(8000, 15_000), part);
    expect(confirmed.pending()).toContain(CALIFORNIA_PART);
    expect(confirmed.value(columnE)).toBeUndefined();
  });

  it("does not count a California share above the entire taxable interest", () => {
    const invalid = evaluate(bonds, answer(8000), allocation(8001, 20_000, 8000));
    expect(invalid.pending()).toContain(CALIFORNIA_PART);
    expect(invalid.value(columnE)).toBeUndefined();
    const none = evaluate(bonds, answer(0), allocation(8000, 20_000, 0));
    expect(none.pending()).not.toContain(CALIFORNIA_PART);
    expect(none.value(columnE)).toBeUndefined();
  });

  it("column E may also include ordinary interest once the addition is known", () => {
    const mixed = interest({ box8: 20_000, box1: 1000 });
    expect(evaluate(mixed).pending()).not.toContain(CALIFORNIA_PART);
    const allocated = evaluate(mixed, answer(8000), allocation(9000, 20_000, 8000));
    expect(allocated.value(columnE)).toBe(9000);
    expect(allocated.pending()).not.toContain(CALIFORNIA_PART);
  });

  it("requires the California share of the current addition, including an explicit zero", () => {
    const part = allocation(californiaPart, 20_000, 20_000);
    const complete = evaluate(bonds, answer(20_000), part);
    expect(complete.pending()).not.toContain(CALIFORNIA_PART);
    expect(complete.value(nr("0.line.2b_total_ca_law"))).toBe(20_000);
    expect(complete.value(columnE)).toBe(californiaPart);
    const allExempt = evaluate(bonds, answer(0), part);
    expect(allExempt.pending()).not.toContain(CALIFORNIA_PART);
    expect(allExempt.value(columnE)).toBeUndefined();
    const changed = evaluate(bonds, answer(8000), part);
    expect(changed.pending()).toContain(CALIFORNIA_PART);
    expect(changed.value(columnE)).toBeUndefined();
  });
});

describe("a nonresident without an explicit decision to file Form 540NR", () => {
  const decision = [{ decisionKey: "decisions.scope.ca_residency", decision: "non_resident" }];
  const mustFile = (...rows: TaxFactRow[]) =>
    form540NRMustFile(makeResolverInputs({ facts: rows, decisions: decision })).value;

  it("still asks for a filing decision for a stated California business share", () => {
    expect(
      mustFile(interest({ box8: 20_000 }), answer(8000), allocation(5000, 20_000, 8000)),
    ).toBeUndefined();
  });

  it("neither an old allocation nor a removed form supplies California-source income", () => {
    expect(mustFile(stated(KEY, 8000), stated(CALIFORNIA_PART, 5000))).toBe(false);
    expect(mustFile(answer(8000), allocation(5000, 20_000, 8000))).toBe(false);
    expect(mustFile(stated(CALIFORNIA_PART, 5000))).toBeUndefined();
  });
});
