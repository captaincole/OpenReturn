/*
 * 8938-F2: "If you do not have to file an income tax return for the tax year,
 * you do not have to file Form 8938" (irs-8938-inst-2025::sec::who-must-file::b01;
 * 26 CFR 1.6038D-2(a)(7)). A Form 1040 filed only to claim a refund is not a
 * required return.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_ASSET_KEYS,
  makeW2FactKey,
  type ForeignFinancialAssetFactValue,
} from "../../../../src/facts/index.js";
import { ASSET, base, decisionsWith, evaluate, row, withoutForeignAssets } from "./fixture.js";

const single = decisionsWith({ "decisions.scope.filing_status": "single" });

const account: ForeignFinancialAssetFactValue = {
  part: "deposit_account",
  owner: "taxpayer",
  accountNumber: "DE-0008938",
  maximumValue: 60000,
  yearEndValue: 60000,
  institution: {
    name: "Elbe Sparkasse",
    address: { street: "Hafenstrasse 1", city: "Hamburg", country: "Germany" },
  },
};

const w2 = base.facts.find((fact) => fact.key === makeW2FactKey("lonestar-turbine"))!;

/* A $5,000 W-2 with $300 withheld, and a $60,000 account: under Chart A's $15,750. */
const smallWages = (extra = [] as ReturnType<typeof row>[]) =>
  withoutForeignAssets([row("foreign", ASSET("elbe-savings"), account), ...extra]).map((fact) =>
    fact.key === w2.key
      ? { ...fact, value: { ...(fact.value as object), box1: 5000, box2: 300 } }
      : fact,
  );

const REQUIRED = FOREIGN_ASSET_KEYS.incomeTaxReturnRequired;

describe("no income tax return required", () => {
  it("does not file when the person answers that no return is required", () => {
    const run = evaluate(smallWages([row("foreign", REQUIRED, false)]), single);
    expect(run.files("form-8938")).toBe(false);
  });

  it("asks whether a return is required when the facts do not show it", () => {
    const run = evaluate(smallWages(), single);
    expect(run.files("form-8938")).toBe(true);
    expect(run.missing).toContain(REQUIRED);
  });

  it("files when the person answers that a return is required", () => {
    const run = evaluate(smallWages([row("foreign", REQUIRED, true)]), single);
    expect(run.files("form-8938")).toBe(true);
    expect(run.missing).not.toContain(REQUIRED);
  });

  it("does not ask when the wages alone reach the filing threshold", () => {
    const run = evaluate(
      withoutForeignAssets([row("foreign", ASSET("elbe-savings"), account)]),
      single,
    );
    expect(run.files("form-8938")).toBe(true);
    expect(run.missing).not.toContain(REQUIRED);
  });

  it("does not ask when the assets are under the reporting threshold", () => {
    const small = { ...account, maximumValue: 20000, yearEndValue: 20000 };
    const facts = withoutForeignAssets([row("foreign", ASSET("elbe-savings"), small)]).map(
      (fact) =>
        fact.key === w2.key ? { ...fact, value: { ...(fact.value as object), box1: 5000 } } : fact,
    );
    const run = evaluate(facts, single);
    expect(run.files("form-8938")).toBe(false);
    expect(run.missing).toEqual([]);
  });
});
