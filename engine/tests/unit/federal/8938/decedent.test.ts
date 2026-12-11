/*
 * 8938-F10: a person who died during the year has a tax year that ends on the
 * date of death (26 CFR 1.443-1(a)(2)), and the value of an asset in a foreign
 * currency converts at the rate "on the last day of the taxable year"
 * (26 CFR 1.6038D-5(c)(4); irs-8938-inst-2025::sec::exception-for-partial-tax-years::b01,
 * Example 13). The engine's Treasury table holds December 31 only, so the
 * rate on the date of death is a stated answer with its source (8938-1).
 */

import { describe, expect, it } from "vitest";
import {
  DATE_OF_DEATH_KEYS,
  type ForeignFinancialAssetFactValue,
} from "../../../../src/facts/index.js";
import { ASSET, decisionsWith, evaluate, row, withoutForeignAssets } from "./fixture.js";

const single = decisionsWith({ "decisions.scope.filing_status": "single" });

const euroAccount: ForeignFinancialAssetFactValue = {
  part: "deposit_account",
  owner: "taxpayer",
  accountNumber: "FR-0008938",
  maximumValue: 100000,
  yearEndValue: 100000,
  foreignCurrency: { code: "EUR" },
  institution: {
    name: "Banque du Rhone",
    address: { street: "1 Quai Saint-Antoine", city: "Lyon", country: "France" },
  },
};

const dollarAccount: ForeignFinancialAssetFactValue = {
  ...euroAccount,
  foreignCurrency: undefined,
};

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

const died = (date: string) => row("identity", DATE_OF_DEATH_KEYS.taxpayer, date);

describe("a person who died during 2025", () => {
  it("does not convert a euro account at the December 31 rate: the lines are a gap and the rate is asked", () => {
    const facts = withoutForeignAssets([
      died("03/06/2025"),
      row("foreign", ASSET("rhone"), euroAccount),
    ]);
    const run = evaluate(facts, single);
    expect(run.files("form-8938")).toBe(true);
    expect(isGap(run.field("form-8938", "0.line.6_max_value_deposit_accounts"))).toBe(true);
    expect(isGap(run.field("form-8938", "1.line.23_account_maximum_value"))).toBe(true);
    expect(run.missing).toContain(ASSET("rhone"));
  });

  it("converts at the stated H.10 rate of the date of death and prints its source", () => {
    // EUR 100,000 at 0.9259 euros per dollar is $108,003.02, line 6 $108,003.
    const source = "Federal Reserve H.10, March 6, 2025";
    const stated = {
      ...euroAccount,
      foreignCurrency: {
        code: "EUR",
        dateOfDeathRate: { unitsPerDollar: 0.9259, treasury: false, source },
      },
    };
    const facts = withoutForeignAssets([
      died("03/06/2025"),
      row("foreign", ASSET("rhone"), stated),
    ]);
    const run = evaluate(facts, single);
    expect(run.line("0.line.6_max_value_deposit_accounts")).toBe(108003);
    expect(run.line("1.line.25_account_exchange_rate_col_b")).toBe("0.9259");
    expect(run.line("1.line.25_account_exchange_rate_col_c")).toBe(source);
    expect(run.missing).not.toContain(ASSET("rhone"));
  });

  it("a stated Treasury rate leaves column (c) blank", () => {
    const stated = {
      ...euroAccount,
      foreignCurrency: { code: "EUR", dateOfDeathRate: { unitsPerDollar: 0.94, treasury: true } },
    };
    const facts = withoutForeignAssets([
      died("03/06/2025"),
      row("foreign", ASSET("rhone"), stated),
    ]);
    const run = evaluate(facts, single);
    expect(run.line("1.line.25_account_exchange_rate_col_c")).toBeUndefined();
    expect(run.line("1.line.25_account_exchange_rate_col_b")).toBe("0.94");
  });

  it("keeps an account in U.S. dollars", () => {
    const facts = withoutForeignAssets([
      died("03/06/2025"),
      row("foreign", ASSET("rhone"), dollarAccount),
    ]);
    const run = evaluate(facts, single);
    expect(run.line("0.line.6_max_value_deposit_accounts")).toBe(100000);
  });

  it("converts at the December 31 rate for a death on December 31", () => {
    const facts = withoutForeignAssets([
      died("12/31/2025"),
      row("foreign", ASSET("rhone"), euroAccount),
    ]);
    const run = evaluate(facts, single);
    expect(run.line("0.line.6_max_value_deposit_accounts")).toBe(117509);
  });

  it("keeps the survivor's own euro account on a joint return when the spouse died", () => {
    const facts = withoutForeignAssets([
      row("identity", DATE_OF_DEATH_KEYS.spouse, "03/06/2025"),
      row("foreign", ASSET("rhone"), euroAccount),
    ]);
    const run = evaluate(facts);
    expect(run.line("0.line.6_max_value_deposit_accounts")).toBe(117509);
  });
});
