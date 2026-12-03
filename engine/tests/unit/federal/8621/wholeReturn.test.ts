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
