/*
 * The election to claim the credit without Form 1116 needs "All the income and
 * any foreign taxes paid on it ... reported to you on a qualified payee
 * statement" (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b01),
 * a statement "required to be furnished" under the information return sections
 * (26 U.S.C. 904(j)(3), 6724(d)(2)). A foreign bank's own statement is not one:
 * its interest fact is in euros, as the statement prints it.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  makeForeignIncomeStatementKey,
  makeInterestFactKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { form1116Set } from "../../../../src/federal/1116/copies.js";
import { foreignAccountStatementOf, incomeInDollars } from "../../../../src/incomeInDollars.js";
import { evaluateScenario } from "../../../../src/index.js";
import { galadScenario as base } from "../../../scenarios/synthetic/galad/index.js";

const FORM = "form-1116";
const KEY = makeInterestFactKey("rheinufer-savings");

const isForeign = (fact: TaxFactRow) =>
  fact.category === "foreign" ||
  fact.key.startsWith("prior_year.foreign") ||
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

/* EUR 1,200 of interest (no date: the 2025 average, 0.886) and EUR 240 of German tax withheld 12/31/2025 (1.1736): $281.66. */
const euroInterest = (value: Record<string, unknown> = {}) =>
  row("investment_income", KEY, {
    payerName: "Rheinufer Sparkasse",
    box1: 1200,
    box6: 240,
    box7: "Germany",
    foreignCurrency: { code: "EUR", byDate: [{ date: "12/31/2025", amounts: { box6: 240 } }] },
    ...value,
  });

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-1116-foreign-account", taxYear: base.taxYear },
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
    set: () => form1116Set(values, result.filingInfo),
    line1: values["schedule-3.0.line.1"],
  };
}

describe("a foreign account's own statement", () => {
  it("converted, the fact keeps the statement's currency, its foreign tax and the tax's date", () => {
    const [converted] = incomeInDollars([euroInterest()]).facts;
    expect(foreignAccountStatementOf(converted.value)).toEqual({
      code: "EUR",
      foreignTax: 240,
      foreignTaxDates: ["12/31/2025"],
    });
    expect(
      foreignAccountStatementOf({ payerName: "U.S. bank", box1: 10, box6: 2 }),
    ).toBeUndefined();
  });

  it("$282 of tax, under $300, is not on a payee statement: Form 1116 files, no election", () => {
    const run = evaluate([...withoutForeign, euroInterest()]);
    expect(run.files).toBe(true);
    expect(run.missing).toContain(makeForeignIncomeStatementKey(KEY));
  });

  it("with no tax, it still ends the election for a 1099's tax, and Form 1116 asks for its income", () => {
    const dollars = row("investment_income", makeInterestFactKey("dallas-bank"), {
      payerName: "Dallas bank",
      box1: 900,
      box6: 100,
      box7: "Canada",
    });
    const untaxed = euroInterest({ box6: undefined, foreignCurrency: { code: "EUR" } });
    const run = evaluate([...withoutForeign, dollars, untaxed]);
    expect(run.files).toBe(true);
    expect(run.missing).toContain(makeForeignIncomeStatementKey(KEY));
  });

  it("the same tax on a 1099-INT in dollars keeps the election", () => {
    const dollars = row("investment_income", KEY, {
      payerName: "Rheinufer Sparkasse",
      box1: 1354.4,
      box6: 281.66,
      box7: "Germany",
    });
    const creditable = row("foreign", FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable, false);
    const run = evaluate([...withoutForeign, dollars, creditable]);
    expect(run.files).toBe(false);
    expect(run.line1).toBe(282);
  });

  it("Part II prints the date withheld and the tax in euros, and the limit applies", () => {
    const run = evaluate([
      ...withoutForeign,
      euroInterest(),
      row("investment_income", makeForeignIncomeStatementKey(KEY), {
        grossIncome: 1354.4,
        country: "Germany",
      }),
      row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 0),
      row("other", PRIOR_YEAR_KEYS.foreignLossAccounts, false),
      // Form 1116 asks whether all of the tax is creditable (law audit 1116-F11).
      row("foreign", FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable, false),
    ]);
    const set = run.set() as {
      copies: Array<{ columns: Array<{ partII: unknown }>; line24: number }>;
    };
    expect(set.copies[0].columns[0].partII).toEqual({
      date: "12/31/2025",
      foreignCurrency: { interest: 240 },
      dollars: { interest: 282 },
      total: 282,
    });
    expect(set.copies[0].line24).toBeLessThan(282);
    expect(run.line1).toBe(set.copies[0].line24);
  });
});
