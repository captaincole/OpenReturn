/*
 * Which part of each foreign tax is creditable on a filed Form 1116 (law audit
 * 1116-F11). "You are still required to take into account the general rules
 * for determining whether a tax is creditable"
 * (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b03):
 * a tax above the treaty rate ("Only $15 is eligible for the foreign tax
 * credit", irs-1116-inst-2025::sec::foreign-taxes-not-eligible-for-a-credit::b01)
 * or a tax on a dividend of stock held 15 days or less (26 U.S.C. 901(k)(1)).
 * The yes-or-no answer is asked whenever a credit is claimed, on the election
 * or on Form 1116; a yes asks the amount for each tax, a foreign account's
 * statement and a stated tax included.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  makeDividendFactKey,
  makeForeignIncomeStatementKey,
  makeInterestFactKey,
  makeTaxNotCreditableKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { form1116Set } from "../../../../src/federal/1116/copies.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { galadScenario as base } from "../../../scenarios/synthetic/galad/index.js";

const FORM = "form-1116";
const GATE = FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable;
const ACCOUNT = makeInterestFactKey("rheinufer-savings");

const isForeign = (fact: TaxFactRow) =>
  fact.category === "foreign" ||
  fact.key.startsWith("prior_year.foreign") ||
  fact.key.startsWith("foreign_tax_credit.") ||
  fact.key.endsWith(".foreign_income") ||
  (fact.category === "investment_income" &&
    (typeof (fact.value as { box7?: unknown }).box7 === "number" ||
      typeof (fact.value as { box6?: unknown }).box6 === "number"));
const withoutForeign = base.facts.filter((fact) => !isForeign(fact));

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0],
  id: `f-${key}`,
  category,
  key,
  value,
});

/* EUR 1,200 of interest and EUR 240 of German tax withheld 12/31/2025 (1.1736): $281.66 on the bank's own statement. */
const euroInterest = row("investment_income", ACCOUNT, {
  payerName: "Rheinufer Sparkasse",
  box1: 1200,
  box6: 240,
  box7: "Germany",
  foreignCurrency: { code: "EUR", byDate: [{ date: "12/31/2025", amounts: { box6: 240 } }] },
});

/* What Form 1116 asks for besides creditability: the account's foreign income, the carryover, the loss accounts. */
const accountAnswers = [
  row("investment_income", makeForeignIncomeStatementKey(ACCOUNT), {
    grossIncome: 1354.4,
    country: "Germany",
  }),
  row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 0),
  row("other", PRIOR_YEAR_KEYS.foreignLossAccounts, false),
];

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-1116-creditability", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const values: Record<string, unknown> = {};
  for (const each of result.forms.values()) {
    for (const field of each.fields)
      if (field.result.ok) values[field.fieldId] = field.result.value;
  }
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    missing: form?.missingInputs ?? [],
    pending: pendingInputs(result).pendingFacts,
    set: () => form1116Set(values, result.filingInfo),
  };
}

describe("creditability on a filed Form 1116", () => {
  it("a foreign account's statement files the form: the yes-or-no answer is asked", () => {
    const run = evaluate([...withoutForeign, euroInterest, ...accountAnswers]);
    expect(run.files).toBe(true);
    expect(run.missing).toContain(GATE);
    expect(run.set()).toBeUndefined();
  });

  it("no: every tax counts, and nothing more is asked", () => {
    const run = evaluate([
      ...withoutForeign,
      euroInterest,
      ...accountAnswers,
      row("foreign", GATE, false),
    ]);
    expect(run.missing).toEqual([]);
    const set = run.set() as { copies: Array<{ line8: number }> };
    expect(set.copies[0].line8).toBe(282);
  });

  it("yes: the account's tax is asked for, and $100 above the treaty rate comes off both columns", () => {
    const yes = [...withoutForeign, euroInterest, ...accountAnswers, row("foreign", GATE, true)];
    expect(evaluate(yes).missing).toContain(makeTaxNotCreditableKey(ACCOUNT));
    const run = evaluate([...yes, row("foreign", makeTaxNotCreditableKey(ACCOUNT), 100)]);
    const set = run.set() as {
      copies: Array<{ line8: number; columns: Array<{ partII: unknown }> }>;
    };
    // $181.66 creditable; EUR 240 × 181.66 / 281.66 = EUR 154.79.
    expect(set.copies[0].columns[0].partII).toEqual({
      date: "12/31/2025",
      foreignCurrency: { interest: 155 },
      dollars: { interest: 182 },
      total: 182,
    });
  });

  it("$40 on one fund's 1099-DIV: the election asks only the yes-or-no answer", () => {
    const fund = row("investment_income", makeDividendFactKey("small-fund"), {
      payerName: "Small fund",
      box1a: 2000,
      box1b: 2000,
      box7: 40,
    });
    const run = evaluate([...withoutForeign, fund]);
    expect(run.files).toBe(false);
    const foreign = run.pending.filter(
      (key) => key.startsWith("foreign_tax_credit.") || key.includes("foreign_income"),
    );
    expect(foreign).toEqual([GATE]);
  });
});
