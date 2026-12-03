/*
 * The election to claim the credit without Form 1116 needs "All of your
 * foreign source gross income was "passive category income"" and all of it on
 * a qualified payee statement (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b01;
 * usc-26-2025::sec::s904::j-2: "the entire amount of such individual's gross
 * income for the taxable year from sources without the United States"). Law
 * audit 1116-F2: foreign income with no foreign tax counts too. The base is
 * the synthetic faile: $150 of tax on two 1099s, claimed by the election.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_TAX_CREDIT_KEYS,
  makeDividendFactKey,
  makePficFundFactKey,
  type PficFundFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { aginorScenario } from "../../../scenarios/synthetic/aginor/index.js";
import { faileScenario as base } from "../../../scenarios/synthetic/faile/index.js";
import { rhineValley } from "../../../scenarios/synthetic/leane/facts.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(facts: TaxFactRow[], decisions = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-1116-election-income", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-1116");
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === id)?.result;
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    election: result.filingInfo.foreignTax?.election,
    field,
  };
}

/* The Rhine Valley fund's two distributions with no tax withheld: about $11,580 of PFIC dividends. */
const untaxedFund: PficFundFactValue = {
  ...rhineValley,
  section1291: {
    ...rhineValley.section1291,
    distributions: (rhineValley.section1291?.distributions ?? []).map((each) => ({
      ...each,
      foreignTaxWithheld: undefined,
    })),
  },
};

describe("the election sees all foreign income", () => {
  it("faile as filed: the election applies", () => {
    expect(evaluate(base.facts).election).toBe(true);
  });

  it("a PFIC's distributions with no foreign tax: no payee statement shows them, so Form 1116 files", () => {
    const fund = row("foreign", makePficFundFactKey("rhine-valley"), untaxedFund);
    const run = evaluate([...base.facts, fund]);
    expect(run.election).toBe(false);
    expect(run.files).toBe(true);
  });

  it("a CFC's section 951(a) inclusion (Form 5471 Schedule I): the $40 of fund tax files Form 1116", () => {
    const owner = (category: string, key: string, value: unknown): TaxFactRow => ({
      ...aginorScenario.facts[0]!,
      id: `f-${key}`,
      category,
      key,
      value,
    });
    const fund = owner("investment_income", makeDividendFactKey("small-fund"), {
      payerName: "Small fund",
      box1a: 2000,
      box1b: 2000,
      box7: 40,
    });
    const creditable = owner("foreign", FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable, false);
    const run = evaluate([...aginorScenario.facts, fund, creditable], aginorScenario.decisions);
    expect(run.election).toBe(false);
    expect(run.files).toBe(true);
  });
});
