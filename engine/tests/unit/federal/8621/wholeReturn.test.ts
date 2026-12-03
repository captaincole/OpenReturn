/*
 * Law audit fixes of Form 8621 on a whole return (docs/law-audit/fixes/8621.md):
 * the $25,000 exception's aggregate, Election B and Form 1040 line 24, and a
 * deemed sale at a loss. The synthetic leane scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { makePficFundFactKey, type PficFundFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { pacificRim } from "../../../scenarios/synthetic/leane/facts.js";
import { leaneScenario as base } from "../../../scenarios/synthetic/leane/index.js";

const isFund = (fact: TaxFactRow) => fact.key.startsWith("pfic_fund.");
const otherFacts = base.facts.filter((fact) => !isFund(fact));
const template = base.facts.find(isFund)!;

const fund = (slug: string, value: PficFundFactValue): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makePficFundFactKey(slug),
  value,
});

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8621-law-audit", taxYear: base.taxYear },
    facts: [...otherFacts, ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const filed = result.filingInfo.form8621Totals?.filed.map((each) => each.key) ?? [];
  return { files, field, filed };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const smallFund: PficFundFactValue = {
  fundName: "Small Fund",
  fundAddress: "1 Main Street, Dublin, Ireland",
  shareClass: "Ordinary",
  acquiredDate: "2020-01-15",
  sharesAtYearEnd: 100,
  valueAtYearEnd: 10000,
  regime: "section_1291",
};

describe("8621-F3: the $25,000 aggregate counts PFIC stock only", () => {
  it("a corporation under the qualifying insurance corporation election is not PFIC stock", () => {
    const insurer = { ...smallFund, fundName: "Insurer", valueAtYearEnd: 30000 };
    const run = evaluate([
      fund("insurer", { ...insurer, qualifyingInsuranceElection: true }),
      fund("small", smallFund),
    ]);
    expect(run.filed).toEqual([makePficFundFactKey("insurer")]);
  });

  it("a value in another currency with no rate leaves the aggregate unknown: the fund files", () => {
    const inYen = {
      ...smallFund,
      fundName: "Yen Fund",
      currencyCode: "JPY",
      valueAtYearEnd: 100000,
    };
    const run = evaluate([fund("yen", inYen), fund("small", smallFund)]);
    expect(run.filed).toContain(makePficFundFactKey("small"));
  });
});

describe("8621-F7: Election B's deferred tax reaches Form 1040 line 24", () => {
  const electionB = {
    ...pacificRim,
    elections: { extendTime: true },
    qef: { ...pacificRim.qef!, distributionsPerUnit: undefined, distributions: 1000 },
  };

  it("with undistributed earnings on line 8e, the total tax is not printed without line 9c", () => {
    const run = evaluate([fund("rim", electionB)]);
    const line24 = run.field("form-1040", "line.24");
    expect(line24?.ok === true ? line24.value : undefined).toBeUndefined();
    expect(run.field("form-1040", "line.16")).toMatchObject(UNSUPPORTED);
  });

  it("without Election B line 24 is figured", () => {
    const run = evaluate([fund("rim", pacificRim)]);
    const line24 = run.field("form-1040", "line.24");
    expect(line24?.ok === true ? line24.value : undefined).toEqual(expect.any(Number));
  });
});

describe("8621-F20: line 7c's section 1(h) categories reach Schedule D lines 18 and 19", () => {
  const qef = (amounts: NonNullable<PficFundFactValue["qef"]>): PficFundFactValue => ({
    ...pacificRim,
    prior1294Elections: undefined,
    qef: { ordinaryEarnings: 0, netCapitalGain: 10000, ...amounts },
  });
  const value = (run: ReturnType<typeof evaluate>, id: string) => {
    const found = run.field("schedule-d", id);
    return found?.ok === true ? found.value : undefined;
  };

  it("a 28% rate gain category goes on the 28% Rate Gain Worksheet", () => {
    const run = evaluate([fund("rim", qef({ netCapitalGainRate28: 4000 }))]);
    expect(value(run, "1.line.18_rate_gain_worksheet_amount")).toBe(4000);
  });

  it("a statement under the highest-rate option: all of line 7c is 28% rate gain", () => {
    const run = evaluate([fund("rim", qef({ netCapitalGainAtHighestRate: true }))]);
    expect(value(run, "1.line.18_rate_gain_worksheet_amount")).toBe(10000);
  });

  it("an unrecaptured section 1250 gain category goes on line 19", () => {
    const run = evaluate([fund("rim", qef({ netCapitalGainUnrecaptured1250: 3000 }))]);
    expect(value(run, "1.line.19_unrecaptured_sec1250_gain")).toBe(3000);
  });

  it("the 28% rate gain is taxed at 28%, not 15%: Form 1040 line 16 rises by $1,300", () => {
    const tax = (run: ReturnType<typeof evaluate>) => {
      const found = run.field("form-1040", "line.16");
      return found?.ok === true ? (found.value as number) : Number.NaN;
    };
    const plain = tax(evaluate([fund("rim", qef({}))]));
    const rate28 = tax(evaluate([fund("rim", qef({ netCapitalGainAtHighestRate: true }))]));
    expect(rate28 - plain).toBe(1300);
  });

  it("no category stated: plain long-term gain, lines 18 and 19 blank", () => {
    const run = evaluate([fund("rim", qef({}))]);
    expect(value(run, "1.line.18_rate_gain_worksheet_amount")).toBeUndefined();
    expect(value(run, "0.line.11_long_term_gain_other_forms")).toBe(10000);
  });
});
