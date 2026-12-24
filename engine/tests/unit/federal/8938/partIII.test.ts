/*
 * Part III law-audit findings: what lines 13 and 14 report and how lines 22d
 * and 31d follow them (irs-8938-inst-2025::sec::part-iii::b01, line-22::b01,
 * line-31::b01; 26 CFR 1.6038D-4(a)(8)).
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_ASSET_KEYS,
  makeForeignIncomeStatementKey,
  makeInterestFactKey,
  makeSection1256StatementFactKey,
  makeTradeFactKey,
  makeW2FactKey,
  type ForeignFinancialAssetFactValue,
} from "../../../../src/facts/index.js";
import { ASSET, base, decisionsWith, evaluate, row, withoutForeignAssets } from "./fixture.js";

const single = decisionsWith({ "decisions.scope.filing_status": "single" });

/* A $60,000 account in U.S. dollars at a foreign bank. */
const account = (part: ForeignFinancialAssetFactValue["part"]): ForeignFinancialAssetFactValue => ({
  part,
  owner: "taxpayer",
  accountNumber: "LU-0008938",
  maximumValue: 60000,
  yearEndValue: 60000,
  institution: {
    name: "Banque de la Moselle",
    address: { street: "2 Rue du Fort", city: "Luxembourg", country: "Luxembourg" },
  },
});

const w2Key = makeW2FactKey("lonestar-turbine");

describe("8938-F8: credits behind a gap on Form 1040 line 16", () => {
  it("leaves lines 13g and 14g blank behind the gap, not blank as if no credit were claimed", () => {
    const decisions = decisionsWith({ "decisions.scope.must_file_4972": true });
    const run = evaluate(base.facts, decisions);
    expect(run.field("form-1040", "line.16")).toMatchObject({ ok: false, unsupported: true });
    for (const id of [
      "0.line.13g_accounts_credits_col_c",
      "0.line.14g_other_assets_credits_col_c",
    ]) {
      const result = run.field("form-8938", id) as { ok: boolean; behindGap?: { fieldId: string } };
      expect(result.ok, id).toBe(false);
      expect(result.behindGap?.fieldId, id).toBe("form-1040.line.16");
    }
  });
});

describe("8938-F21: an asset whose only item is foreign tax with no credit claimed", () => {
  /* Without wages the regular tax is 0, so Schedule 3 line 1 claims no credit. */
  const noWages = () =>
    withoutForeignAssets([
      row("foreign", ASSET("moselle"), account("deposit_account")),
      row("foreign", FOREIGN_ASSET_KEYS.incomeTaxReturnRequired, true),
      row("investment_income", makeInterestFactKey("moselle"), {
        payerName: "Banque de la Moselle",
        box6: 200,
        box7: "Luxembourg",
      }),
    ]).filter((fact) => fact.key !== w2Key);

  it("checks line 22d: Part III reports no item for the account", () => {
    const run = evaluate(noWages(), single);
    expect(run.value("form-1040", "line.20") ?? 0).toBe(0);
    expect(run.line("0.line.13g_accounts_credits_col_c")).toBeUndefined();
    expect(run.line("1.line.22d_account_no_tax_item")).toBe(true);
  });

  it("leaves line 22d unchecked when Schedule 3 line 1 claims the credit", () => {
    // Recorded first, so the first page 2 is this account; amys's Form 1116 claims the credit.
    const facts = [
      row("foreign", ASSET("moselle"), account("deposit_account")),
      row("investment_income", makeInterestFactKey("moselle"), {
        payerName: "Banque de la Moselle",
        box6: 50,
        box7: "Luxembourg",
      }),
      // Form 1116's statement of the account; the 1099-INT itself prints only the tax.
      row("investment_income", makeForeignIncomeStatementKey(makeInterestFactKey("moselle")), {
        grossIncome: 1000,
        country: "Luxembourg",
      }),
      ...base.facts,
    ];
    const run = evaluate(facts);
    expect(Number(run.line("0.line.13g_accounts_credits_col_c"))).toBeGreaterThan(0);
    expect(run.line("1.line.21_account_number")).toBe("LU-0008938");
    expect(run.line("1.line.22d_account_no_tax_item")).toBeUndefined();
  });
});

describe("8938-F22: section 1256 contracts in a foreign account", () => {
  const facts = (box11: number) =>
    withoutForeignAssets([
      row("foreign", ASSET("moselle"), account("custodial_account")),
      row("capital_gains", makeSection1256StatementFactKey("moselle"), {
        brokerName: "Banque de la Moselle",
        box11,
      }),
    ]);

  it("reports the account's Form 6781 gain on line 13e, with Schedule D lines 4 and 11", () => {
    const run = evaluate(facts(10000), single);
    expect(run.line("0.line.13e_accounts_gains_losses_col_c")).toBe(10000);
    expect(run.line("0.line.13e_accounts_gains_losses_col_d")).toBe("Form 1040, line 7a");
    expect(run.line("0.line.13e_accounts_gains_losses_col_e")).toBe("Schedule D, lines 4, 11");
    expect(run.line("1.line.22d_account_no_tax_item")).toBeUndefined();
  });
});

describe("sales in a foreign account", () => {
  it("takes the account's own sale when another broker's sale has the same id", () => {
    const sale = (slug: string, proceeds: number) =>
      row("investment_income", makeTradeFactKey(slug, "acme-2025-03-04-q10"), {
        tradeId: "acme-2025-03-04-q10",
        description: "ACME INC",
        quantity: 10,
        dateAcquired: "01/02/24",
        dateSold: "03/04/25",
        proceeds,
        costBasis: 1000,
      });
    const facts = withoutForeignAssets([
      row("foreign", ASSET("moselle"), account("custodial_account")),
      sale("moselle", 3000),
      sale("home-broker", 9000),
    ]);
    const run = evaluate(facts, single);
    expect(run.line("0.line.13e_accounts_gains_losses_col_c")).toBe(2000);
  });
});

describe("8938-F23: gains and losses that net to $0", () => {
  it("prints $0 on line 13e with where it is reported, not a blank row", () => {
    const second = { ...account("custodial_account"), accountNumber: "LU-0008939" };
    const facts = withoutForeignAssets([
      row("foreign", ASSET("moselle"), account("custodial_account")),
      row("foreign", ASSET("sure"), second),
      row("capital_gains", makeSection1256StatementFactKey("moselle"), {
        brokerName: "Banque de la Moselle",
        box11: 5000,
      }),
      row("capital_gains", makeSection1256StatementFactKey("sure"), {
        brokerName: "Banque de la Sure",
        box11: -5000,
      }),
    ]);
    const run = evaluate(facts, single);
    expect(run.line("0.line.13e_accounts_gains_losses_col_c")).toBe(0);
    expect(run.line("0.line.13e_accounts_gains_losses_col_d")).toBe("Form 1040, line 7a");
    expect(run.line("0.line.13e_accounts_gains_losses_col_e")).toBe("Schedule D, lines 4, 11");
    expect(run.line("1.line.22d_account_no_tax_item")).toBeUndefined();
  });
});
