/*
 * 8938-F9: a parent who files Form 8814 "has an interest in any specified
 * foreign financial asset held by the child" (26 CFR 1.6038D-2(b)(3);
 * irs-8938-inst-2025::sec::interests-in-assets-generating::b01), and reports
 * it at its full value (married-specified-individuals::b01, -2::b01).
 */

import { describe, expect, it } from "vitest";
import {
  makeChildInvestmentIncomeFactKey,
  type ForeignFinancialAssetFactValue,
} from "../../../../src/facts/index.js";
import { ASSET, base, decisionsWith, evaluate, row, withoutForeignAssets } from "./fixture.js";

const dependentSlug = (
  base.facts.find((fact) => fact.key.startsWith("dependent.") && fact.category === "dependents")
    ?.key ?? "dependent.kid"
).split(".")[1]!;

/* The child's $60,000 deposit account, paying $1,500 of interest. */
const childAccount = (
  childIncome?: ForeignFinancialAssetFactValue["childIncome"],
): ForeignFinancialAssetFactValue => ({
  part: "deposit_account",
  owner: "child",
  accountNumber: "CH-KID-8938",
  maximumValue: 60000,
  yearEndValue: 60000,
  institution: {
    name: "Seebank AG",
    address: { street: "Seestrasse 2", city: "Zurich", country: "Switzerland" },
  },
  childIncome,
});

const childIncomeFact = row("dependents", makeChildInvestmentIncomeFactKey(dependentSlug), {
  taxableInterest: 1500,
  estimatedTaxPaid: false,
  hadOtherIncome: false,
});

const KEY = ASSET("seebank-kid");
const single = (elects: boolean | undefined) =>
  decisionsWith({
    "decisions.scope.filing_status": "single",
    "decisions.scope.must_file_8814": elects,
  });

const facts = (income?: ForeignFinancialAssetFactValue["childIncome"]) =>
  withoutForeignAssets([childIncomeFact, row("foreign", KEY, childAccount(income))]);

describe("a child's asset on a Form 8814 return", () => {
  it("counts the child's account for the threshold and reports it in Part V", () => {
    const run = evaluate(facts({ interest: 1500 }), single(true));
    expect(run.files("form-8938")).toBe(true);
    expect(run.line("0.line.5_number_deposit_accounts")).toBe(1);
    expect(run.line("0.line.6_max_value_deposit_accounts")).toBe(60000);
  });

  it("reports the interest on line 13a, where Form 8814 reports it, and leaves line 22d unchecked", () => {
    const run = evaluate(facts({ interest: 1500 }), single(true));
    expect(run.line("0.line.13a_accounts_interest_col_c")).toBe(1500);
    expect(run.line("0.line.13a_accounts_interest_col_d")).toBe("Form 8814, line 1a");
    expect(run.line("1.line.22d_account_no_tax_item")).toBeUndefined();
  });

  it("asks for the asset's part of the child's income when it is not stated", () => {
    const run = evaluate(facts(), single(true));
    expect(run.files("form-8938")).toBe(true);
    expect(run.missing).toContain(KEY);
    expect(run.line("0.line.13a_accounts_interest_col_c")).toBeUndefined();
  });

  it("leaves the child's asset out when the parents do not elect Form 8814", () => {
    const run = evaluate(facts({ interest: 1500 }), single(false));
    expect(run.files("form-8938")).toBe(false);
  });

  it("waits for the Form 8814 election when the child's asset can file the form", () => {
    const run = evaluate(facts({ interest: 1500 }), single(undefined));
    expect(run.files("form-8938")).toBe(true);
    expect(run.missing).toContain("decisions.scope.must_file_8814");
    expect(run.line("0.line.5_number_deposit_accounts")).toBeUndefined();
  });

  it("is not on the parent's Schedule B line 7", () => {
    const run = evaluate(facts({ interest: 1500 }), single(true));
    expect(run.value("schedule-b", "0.line.7b_foreign_country_1")).toBeUndefined();
  });
});

describe("with the parent's own account", () => {
  it("names both forms in column (d) when the parent's interest and the child's add", () => {
    const run = evaluate(
      [...base.facts, childIncomeFact, row("foreign", KEY, childAccount({ interest: 1500 }))],
      decisionsWith({ "decisions.scope.must_file_8814": true }),
    );
    expect(run.line("0.line.13a_accounts_interest_col_d")).toBe(
      "Form 1040, line 2b; Form 8814, line 1a",
    );
  });
});
