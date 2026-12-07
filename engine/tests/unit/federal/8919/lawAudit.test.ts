/*
 * Law-audit finding of Form 8919 (docs/law-audit/fixes/8919.md):
 * 8919-F1 — railroad retirement (RRTA) compensation on line 8.
 */

import { describe, expect, it } from "vitest";
import {
  makeUncollectedWagesFactKey,
  makeW2FactKey,
  type UncollectedWagesFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { egweneScenario as base } from "../../../scenarios/synthetic/egwene/index.js";

const isIncome = (fact: TaxFactRow) =>
  fact.category === "wages" || fact.category === "self_employment";
const otherFacts = base.facts.filter((fact) => !isIncome(fact));
const template = base.facts.find(isIncome)!;

const factRow = (key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category: "wages",
  key,
  value,
});

const w2 = (slug: string, value: Partial<W2FactValue>): TaxFactRow =>
  factRow(makeW2FactKey(slug), {
    employerName: `${slug} Inc`,
    employerEin: "00-0000001",
    box1: 30000,
    box2: 1000,
    box3: 30000,
    box5: 30000,
    ...value,
  });

const firm = (slug: string, value: Partial<UncollectedWagesFactValue>): TaxFactRow =>
  factRow(makeUncollectedWagesFactKey(slug), {
    firmName: `${slug} LLC`,
    firmTin: "00-0000002",
    reasonCode: "G",
    received1099: false,
    wages: 10000,
    ...value,
  });

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const joint = [decision("decisions.scope.filing_status", "married_filing_jointly")];
const spouseIdentity = [
  ["spouse.name.first", "Mireille"],
  ["spouse.name.last", "Marchetti"],
  ["spouse.ssn", "400-00-8929"],
].map(([suffix, value]) =>
  identityFact({ userId: base.userId, taxYear: base.taxYear, suffix, value }),
);

function evaluate(
  wages: TaxFactRow[],
  extraDecisions: AIDecisionRow[] = [],
  extra: TaxFactRow[] = [],
) {
  const keys = new Set(extraDecisions.map((each) => each.decisionKey));
  const result = evaluateScenario({
    filing: { id: "form-8919-law-audit", taxYear: base.taxYear },
    facts: [...otherFacts, ...extra, ...wages],
    decisions: [...base.decisions.filter((each) => !keys.has(each.decisionKey)), ...extraDecisions],
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value, filingInfo: result.filingInfo };
}

const line = (run: ReturnType<typeof evaluate>, id: string) =>
  run.value("form-8919", `0.line.${id}`);

/* A railroad employer's W-2: no social security wages, RRTA amounts in box 14. */
const railroadW2 = (
  slug: string,
  compensation: number | undefined,
  extra: Partial<W2FactValue> = {},
) =>
  w2(slug, {
    box1: compensation ?? 50000,
    box3: 0,
    box5: compensation ?? 50000,
    box14: [
      ...(compensation === undefined ? [] : [{ label: "RRTA compensation", amount: compensation }]),
      { label: "Tier 1 tax", amount: 3100 },
    ],
    ...extra,
  });

describe("8919-F1: line 8 adds RRTA compensation, up to $176,100 (line-8::b01)", () => {
  it("$150,000 RRTA compensation and $40,000 misclassified wages: only $26,100 owes 6.2% tax", () => {
    const run = evaluate([railroadW2("rail", 150000), firm("acme", { wages: 40000 })]);
    expect([
      line(run, "8_total_social_security_wages_tips"),
      line(run, "9_subtract_line_8_from_7"),
      line(run, "10_wages_subject_social_security_tax"),
    ]).toEqual([150000, 26100, 26100]);
    // 26,100 × 6.2% = 1,618.20 → 1,618; 40,000 × 1.45% = 580; total = 2,198.
    expect([
      line(run, "11_social_security_tax"),
      line(run, "12_medicare_tax"),
      line(run, "13_total_uncollected_tax"),
    ]).toEqual([1618, 580, 2198]);
    expect(run.value("schedule-2", "0.line.6_uncollected_ss_medicare_tax_wages")).toBe(2198);
  });

  it("a railroad job's $176,100 fills the base: no social security tax on the misclassified wages", () => {
    const run = evaluate([
      railroadW2("rail", 176100),
      w2("cafe", { box1: 5000, box3: 5000, box5: 5000 }),
      firm("acme", { wages: 10000 }),
    ]);
    expect([
      line(run, "8_total_social_security_wages_tips"),
      line(run, "9_subtract_line_8_from_7"),
      line(run, "10_wages_subject_social_security_tax"),
      line(run, "11_social_security_tax"),
      line(run, "13_total_uncollected_tax"),
    ]).toEqual([181100, 0, 0, 0, 145]);
  });

  it("compensation over $176,100 (and over $200,000 without Add'l Medicare box 14) counts only $176,100", () => {
    const run = evaluate([railroadW2("rail", 220000), firm("acme", { wages: 10000 })]);
    expect(line(run, "8_total_social_security_wages_tips")).toBe(176100);
    expect(line(run, "9_subtract_line_8_from_7")).toBe(0);
    expect(line(run, "11_social_security_tax")).toBe(0);
    expect(line(run, "13_total_uncollected_tax")).toBe(145);
    expect(run.filingInfo.missingInputs?.["form-8919"]).not.toContain(makeW2FactKey("rail"));
  });

  it("multiple railroad W-2s cap their combined RRTA compensation at $176,100", () => {
    const run = evaluate([
      railroadW2("rail-a", 100000),
      railroadW2("rail-b", 90000),
      firm("acme", { wages: 10000 }),
    ]);
    expect(line(run, "8_total_social_security_wages_tips")).toBe(176100);
  });

  it("a railroad W-2 with no RRTA compensation entry: line 8 waits and the W-2 is asked", () => {
    const run = evaluate([railroadW2("rail", undefined), firm("acme", { wages: 10000 })]);
    expect(line(run, "6_total_wages")).toBe(10000);
    expect(line(run, "8_total_social_security_wages_tips")).toBeUndefined();
    expect(line(run, "11_social_security_tax")).toBeUndefined();
    expect(line(run, "12_medicare_tax")).toBe(145);
    expect(line(run, "13_total_uncollected_tax")).toBeUndefined();
    expect(run.filingInfo.missingInputs?.["form-8919"]).toContain(makeW2FactKey("rail"));
  });

  it("joint return: one spouse's RRTA compensation does not count on the other spouse's Form 8919", () => {
    const run = evaluate(
      [
        railroadW2("rail", 150000, { owner: "spouse" }),
        firm("acme", { owner: "taxpayer", wages: 40000 }),
      ],
      joint,
      spouseIdentity,
    );
    expect(line(run, "8_total_social_security_wages_tips")).toBe(0);
    expect(line(run, "10_wages_subject_social_security_tax")).toBe(40000);
    expect(line(run, "11_social_security_tax")).toBe(2480);
  });

  it("joint return: a non-filing spouse's incomplete railroad W-2 does not block the other spouse's Form 8919", () => {
    const run = evaluate(
      [
        railroadW2("rail", undefined, { owner: "spouse" }),
        w2("job", { owner: "taxpayer", box1: 50000, box3: 50000, box5: 50000 }),
        firm("acme", { owner: "taxpayer", wages: 10000 }),
      ],
      joint,
      spouseIdentity,
    );
    expect(line(run, "8_total_social_security_wages_tips")).toBe(50000);
    expect(line(run, "11_social_security_tax")).toBe(620);
    expect(run.filingInfo.missingInputs?.["form-8919"] ?? []).not.toContain(makeW2FactKey("rail"));
  });

  it("joint return: a filing spouse's incomplete railroad W-2 makes line 8 wait and asks about that W-2", () => {
    const run = evaluate(
      [
        railroadW2("rail", undefined, { owner: "spouse" }),
        firm("acme", { owner: "spouse", wages: 10000 }),
      ],
      joint,
      spouseIdentity,
    );
    expect(line(run, "8_total_social_security_wages_tips")).toBeUndefined();
    expect(run.filingInfo.missingInputs?.["form-8919"]).toContain(makeW2FactKey("rail"));
  });
});
