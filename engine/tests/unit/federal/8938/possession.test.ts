/*
 * 8938-F1: a bona fide resident of a U.S. possession leaves that possession's
 * own assets out of the threshold and out of the form (26 CFR 1.6038D-7(c),
 * 1.6038D-2(a)(6)(i); irs-8938-inst-2025::sec::special-rules::b01).
 */

import { describe, expect, it } from "vitest";
import {
  makeAmericanSamoaExclusionFactKey,
  type ForeignFinancialAssetFactValue,
} from "../../../../src/facts/index.js";
import { ASSET, decisionsWith, evaluate, row, withoutForeignAssets } from "./fixture.js";

const single = decisionsWith({ "decisions.scope.filing_status": "single" });

/* An $80,000 deposit account at a bank of American Samoa. */
const samoaSavings = (possessionAsset?: boolean): ForeignFinancialAssetFactValue => ({
  part: "deposit_account",
  owner: "taxpayer",
  accountNumber: "AS-0008938",
  maximumValue: 80000,
  yearEndValue: 80000,
  institution: {
    name: "Bank of Tutuila",
    address: { street: "1 Fagatogo Road", city: "Pago Pago", country: "American Samoa" },
  },
  possessionAsset,
});

const samoaResident = row("foreign", makeAmericanSamoaExclusionFactKey("taxpayer"), {
  bonaFideResidentAllYear: true,
  usCitizenOrResident: true,
  residenceBegan: "01/01/2020",
  livingQuarters: ["purchased_home"],
  employer: "Self-employed",
});

const KEY = ASSET("tutuila-savings");

describe("a bona fide resident of a U.S. possession", () => {
  it("leaves the possession's own account out of the threshold: no Form 8938", () => {
    const facts = withoutForeignAssets([samoaResident, row("foreign", KEY, samoaSavings(true))]);
    const run = evaluate(facts, single);
    expect(run.files("form-8938")).toBe(false);
  });

  it("asks whether the asset is the possession's own when the answer can file the form", () => {
    const facts = withoutForeignAssets([samoaResident, row("foreign", KEY, samoaSavings())]);
    const run = evaluate(facts, single);
    expect(run.files("form-8938")).toBe(true);
    expect(run.missing).toContain(KEY);
  });

  it("reports an asset answered as not the possession's own, and asks nothing", () => {
    const facts = withoutForeignAssets([samoaResident, row("foreign", KEY, samoaSavings(false))]);
    const run = evaluate(facts, single);
    expect(run.files("form-8938")).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.line("0.line.6_max_value_deposit_accounts")).toBe(80000);
  });

  it("asks nothing of a person who is not a possession resident", () => {
    const facts = withoutForeignAssets([row("foreign", KEY, samoaSavings())]);
    const run = evaluate(facts, single);
    expect(run.files("form-8938")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("asks nothing when the asset cannot file the form either way", () => {
    const small = { ...samoaSavings(), maximumValue: 30000, yearEndValue: 30000 };
    const facts = withoutForeignAssets([samoaResident, row("foreign", KEY, small)]);
    const run = evaluate(facts, single);
    expect(run.files("form-8938")).toBe(false);
    expect(run.missing).toEqual([]);
  });

  it("keeps the other assets on the form and leaves the possession's own off it", () => {
    const other = { ...samoaSavings(false), accountNumber: "OTHER-1", maximumValue: 60000 };
    const facts = withoutForeignAssets([
      samoaResident,
      row("foreign", KEY, samoaSavings(true)),
      row("foreign", ASSET("other-savings"), other),
    ]);
    const run = evaluate(facts, single);
    expect(run.files("form-8938")).toBe(true);
    expect(run.line("0.line.5_number_deposit_accounts")).toBe(1);
    expect(run.line("0.line.6_max_value_deposit_accounts")).toBe(60000);
  });
});
