/*
 * Form 540 2EZ on a whole return: who files (and that Form 540 then does
 * not), what is asked, the qualification gaps and the lines that read other
 * answers. The synthetic adelorna scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  BLINDNESS_KEYS,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_PAYMENT_KEYS,
  CA_RENTERS_CREDIT_KEY,
  makeCaContributionFactKey,
  makeDependentFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  type DependentFactValue,
  type InterestFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { adelornaScenario as base } from "../../../../scenarios/synthetic/adelorna/index.js";

const W2 = makeW2FactKey("pocket-unified");
const TWO_EZ = "decisions.scope.must_file_540_2ez";
const FORM_540 = "decisions.scope.must_file_ca_540";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const factOf = (key: string) => base.facts.find((fact) => fact.key === key)!;

function factsWith(
  replace: Record<string, unknown> = {},
  add: TaxFactRow[] = [],
  drop: string[] = [],
) {
  return [
    ...base.facts
      .filter((fact) => !drop.includes(fact.key))
      .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact)),
    ...add,
  ];
}

const added = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...factOf(W2),
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The base decisions, an extra one replacing the base one with its key, `drop` removed. */
function evaluate(
  facts: TaxFactRow[] = base.facts,
  extra: AIDecisionRow[] = [],
  drop: string[] = [],
) {
  const decisions = [
    ...base.decisions.filter(
      (each) =>
        !drop.includes(each.decisionKey) &&
        !extra.some((one) => one.decisionKey === each.decisionKey),
    ),
    ...extra,
  ];
  const result = evaluateScenario({
    filing: { id: "form-540-2ez-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-540-2ez") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId?: string) => {
    const result = field(id, formId);
    return result?.ok ? result.value : undefined;
  };
  const gap = (id: string) => {
    const result = field(id);
    return result && !result.ok ? (result as { reason?: string }).reason : undefined;
  };
  return { result, files, value, gap, pending: pendingInputs(result) };
}

describe("who files: Form 540 2EZ in place of Form 540", () => {
  it("files on its decision, and Form 540 and Schedule CA do not", () => {
    const { files } = evaluate();
    expect(files("form-540-2ez")).toBe(true);
    expect(files("form-540")).toBe(false);
    expect(files("schedule-ca")).toBe(false);
  });

  it("still files alone when the Form 540 decision is true too", () => {
    const { files, value } = evaluate(base.facts, [decision(FORM_540, true)]);
    expect(files("form-540-2ez")).toBe(true);
    expect(files("form-540")).toBe(false);
    expect(files("schedule-ca")).toBe(false);
    expect(value("3.line.36_refund_or_no_amount_due")).toBe(1346);
  });

  it("with no decision, does not file, and Form 540 asks for its own", () => {
    const { files, pending } = evaluate(base.facts, [], [TWO_EZ]);
    expect(files("form-540-2ez")).toBe(false);
    expect(pending.pendingDecisions).toContain(FORM_540);
  });

  it("with the decision false and Form 540's true, Form 540 files and the 2EZ does not", () => {
    const { files } = evaluate(base.facts, [decision(TWO_EZ, false), decision(FORM_540, true)]);
    expect(files("form-540")).toBe(true);
    expect(files("schedule-ca")).toBe(true);
    expect(files("form-540-2ez")).toBe(false);
  });

  it("a part-year resident who files Form 540NR does not file the 2EZ", () => {
    const { files } = evaluate(base.facts, [
      decision("decisions.scope.ca_residency", "part_year"),
      decision("decisions.scope.must_file_540nr", true),
    ]);
    expect(files("form-540nr")).toBe(true);
    expect(files("form-540-2ez")).toBe(false);
    expect(files("form-540")).toBe(false);
  });
});

describe("what the form asks", () => {
  it("asks line 6 and the renter's credit record, and the lines wait", () => {
    const { pending, value } = evaluate(
      factsWith({}, [], [CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, CA_RENTERS_CREDIT_KEY]),
    );
    expect(pending.pendingFacts).toEqual(
      expect.arrayContaining([CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, CA_RENTERS_CREDIT_KEY]),
    );
    expect(value("1.line.9_total_wages")).toBeUndefined();
  });

  it("asks the record again while an answer it reaches is missing", () => {
    const { pending, value } = evaluate(
      factsWith({ [CA_RENTERS_CREDIT_KEY]: { paidRentHalfYear: true } }),
    );
    expect(pending.pendingFacts).toContain(CA_RENTERS_CREDIT_KEY);
    expect(value("1.line.19_renters_credit")).toBeUndefined();
  });

  it("no rent: no renter's credit, and line 20 is the senior exemption alone", () => {
    const { value } = evaluate(factsWith({ [CA_RENTERS_CREDIT_KEY]: { paidRentHalfYear: false } }));
    expect(value("1.line.19_renters_credit")).toBeUndefined();
    expect(value("1.line.20_total_credits")).toBe(153);
    expect(value("1.line.21_tax_after_credits")).toBe(295);
  });
});

describe("a return that does not qualify is a named gap, never a wrong amount", () => {
  const gapOf = (facts: TaxFactRow[], extra: AIDecisionRow[] = []) =>
    evaluate(facts, extra).gap("1.line.17_tax_from_2ez_table");

  it("married filing separately", () => {
    expect(
      gapOf(base.facts, [decision("decisions.scope.filing_status", "married_filing_separately")]),
    ).toMatch(/separate return/);
  });

  it("a blind spouse", () => {
    expect(gapOf(factsWith({}, [added("identity", BLINDNESS_KEYS.spouse, true)]))).toMatch(
      /visually impaired/,
    );
  });

  it("California estimated tax payments", () => {
    expect(
      gapOf(factsWith({}, [added("estimated_payments", CA_PAYMENT_KEYS.estimatedTax, 400)])),
    ).toMatch(/estimated tax/);
  });

  it("a W-2 from another state", () => {
    const w2 = { ...(factOf(W2).value as W2FactValue), box15: "NV" };
    expect(gapOf(factsWith({ [W2]: w2 }))).toMatch(/outside California/);
  });

  it("tax-exempt interest on a 1099-INT (box 8)", () => {
    const key = makeInterestFactKey("delta-river-cu");
    const form = { ...(factOf(key).value as InterestFactValue), box8: 3000 };
    expect(gapOf(factsWith({ [key]: form }))).toMatch(/box 8/);
  });

  it("a fourth dependent", () => {
    const child = (name: string): TaxFactRow =>
      added("dependents", makeDependentFactKey(`${name}-tolvane`), {
        ...(factOf(makeDependentFactKey("mira-tolvane")).value as DependentFactValue),
        firstName: name,
        ssn: name === "Ash" ? "400-00-0525" : "400-00-0526",
      });
    expect(gapOf(factsWith({}, [child("Ash"), child("Lys")]))).toMatch(/up to three dependents/);
  });

  it("total income over $200,000 on a joint return", () => {
    const w2 = {
      ...(factOf(W2).value as W2FactValue),
      box1: 190000,
      box16: 190000,
      box3: 176100,
      box5: 190000,
    };
    expect(gapOf(factsWith({ [W2]: w2 }))).toMatch(/over \$200,000/);
  });

  it("a filer someone can claim, with dependents of their own", () => {
    expect(gapOf(factsWith({ [CA_DEPENDENT_OF_ANOTHER_KEYS.spouse]: true }))).toMatch(
      /has a dependent/,
    );
  });

  it("each amount line, not only line 17, carries the gap; the header still prints", () => {
    const { gap, value } = evaluate(
      factsWith({}, [added("identity", BLINDNESS_KEYS.taxpayer, true)]),
    );
    expect(gap("1.line.9_total_wages")).toMatch(/Not a Form 540 2EZ return/);
    expect(gap("3.line.36_refund_or_no_amount_due")).toMatch(/Not a Form 540 2EZ return/);
    expect(value("0.header.first_name")).toBe("Adelorna");
  });
});

describe("the lines that read other answers", () => {
  it("line 6 checked for one spouse: the worksheet adds $153 and line 18 is blank (no dependents)", () => {
    const drop = [makeDependentFactKey("mira-tolvane"), makeDependentFactKey("oren-tolvane")];
    const facts = factsWith({ [CA_DEPENDENT_OF_ANOTHER_KEYS.spouse]: true }, [], drop);
    const { value } = evaluate(facts);
    expect(value("0.header.claimed_as_dependent")).toBe(true);
    // Joint table at 85,836 with no dependents: 1,398, plus $153.
    expect(value("1.line.17_tax_from_2ez_table")).toBe(1551);
    expect(value("1.line.18_senior_exemption_amount")).toBeUndefined();
  });

  it("no full-year coverage: line 27 and the balances after it are a gap", () => {
    const { gap, value } = evaluate(factsWith({ "health_coverage.full_year_mec": false }));
    expect(value("2.line.27_full_year_health_coverage")).toBe(false);
    expect(gap("2.line.27_isr_penalty")).toMatch(/FTB 3853/);
    expect(gap("2.line.32_overpaid_tax")).toMatch(/FTB 3853/);
  });

  it("contributions above the overpayment: line 35 owes the difference and no deposit prints", () => {
    const { value } = evaluate(factsWith({ [makeCaContributionFactKey(423)]: 1800 }));
    expect(value("3.line.34_total_contributions")).toBe(1820);
    expect(value("3.line.35_amount_you_owe")).toBe(259);
    expect(value("3.line.36_refund_or_no_amount_due")).toBe(0);
    expect(value("3.line.37_direct_deposit_amount")).toBeUndefined();
  });

  it("head of household files FTB 3532 with the 2EZ", () => {
    const { files } = evaluate(base.facts, [
      decision("decisions.scope.filing_status", "head_of_household"),
    ]);
    expect(files("form-3532")).toBe(true);
    expect(files("form-540")).toBe(false);
  });
});
