/*
 * Law-audit findings of Form 4137 (docs/law-audit/fixes/4137.md): railroad
 * retirement (RRTA) compensation on line 8, tips from RRTA work, the
 * government-employee tips of line 10, and each spouse's own line 6.
 */

import { describe, expect, it } from "vitest";
import {
  makeTipsFactKey,
  makeW2FactKey,
  type TipsFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { delphineScenario as base } from "../../../scenarios/synthetic/delphine/index.js";

const isWages = (fact: TaxFactRow) => fact.category === "wages";
const otherFacts = base.facts.filter((fact) => !isWages(fact));
const template = base.facts.find(isWages)!;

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

const tips = (slug: string, value: Partial<TipsFactValue>): TaxFactRow =>
  factRow(makeTipsFactKey(slug), {
    employerName: `${slug} Inc`,
    employerEin: "00-0000001",
    tipsReceived: 0,
    tipsReported: 0,
    ...value,
  });

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const joint = [decision("decisions.scope.filing_status", "married_filing_jointly")];
const spouseIdentity = [
  ["spouse.name.first", "Remy"],
  ["spouse.name.last", "Arceneaux"],
  ["spouse.ssn", "400-00-4138"],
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
    filing: { id: "form-4137-law-audit", taxYear: base.taxYear },
    facts: [...otherFacts, ...extra, ...wages],
    decisions: [...base.decisions.filter((each) => !keys.has(each.decisionKey)), ...extraDecisions],
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { files, value, filingInfo: result.filingInfo };
}

const line = (run: ReturnType<typeof evaluate>, id: string) =>
  run.value("form-4137", `0.line.${id}`);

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

describe("4137-F1: line 8 adds RRTA compensation, up to $176,100 (line-8::b01)", () => {
  it("a railroad job's $176,100 fills the base: no social security tax on the restaurant tips", () => {
    const run = evaluate([
      railroadW2("rail", 176100),
      w2("cafe", { box1: 5000, box3: 5000, box5: 5000 }),
      tips("cafe", { tipsReceived: 10000, tipsReported: 0 }),
    ]);
    expect([
      line(run, "8_social_security_wages_tips"),
      line(run, "9_remaining_social_security_base"),
    ]).toEqual([181100, 0]);
    expect([
      line(run, "10_tips_subject_social_security_tax"),
      line(run, "11_social_security_tax"),
    ]).toEqual([0, 0]);
    expect(line(run, "13_total_tax_unreported_tips")).toBe(145);
  });

  it("compensation over $176,100 counts only $176,100", () => {
    const run = evaluate([
      railroadW2("rail", 200000),
      w2("cafe", { box1: 0, box3: 0, box5: 0 }),
      tips("cafe", { tipsReceived: 1000, tipsReported: 0 }),
    ]);
    expect(line(run, "8_social_security_wages_tips")).toBe(176100);
  });

  it("a railroad W-2 with no RRTA compensation entry: line 8 waits and the W-2 is asked", () => {
    const run = evaluate([
      railroadW2("rail", undefined),
      w2("cafe", { box1: 0, box3: 0, box5: 0 }),
      tips("cafe", { tipsReceived: 1000, tipsReported: 0 }),
    ]);
    expect(line(run, "8_social_security_wages_tips")).toBeUndefined();
    expect(run.filingInfo.missingInputs?.["form-4137"]).toContain(makeW2FactKey("rail"));
  });
});

describe("4137-F2: tips for RRTA work do not go on Form 4137 (what-s-new::b04)", () => {
  it("allocated tips on a railroad W-2: no Form 4137, still Form 1040 line 1c", () => {
    const run = evaluate([railroadW2("rail", 50000, { box8: 2000 })]);
    expect(run.files("form-4137")).toBe(false);
    expect(run.value("schedule-2", "0.line.5_ss_medicare_tax_unreported_tips")).toBeUndefined();
    expect(run.value("form-1040", "line.1c")).toBe(2000);
  });

  it("a tip record for the railroad employer leaves Form 4137; another employer's stays", () => {
    const run = evaluate([
      railroadW2("rail", 50000),
      tips("rail", { tipsReceived: 2000, tipsReported: 0 }),
      w2("cafe", { box1: 0, box3: 0, box5: 0 }),
      tips("cafe", { tipsReceived: 1000, tipsReported: 0 }),
    ]);
    expect(line(run, "2_total_tips_received")).toBe(1000);
    expect(run.value("form-1040", "line.1c")).toBe(3000);
  });
});

describe("4137-F3: line 10 subtracts only the government tips in line 6 (line-10::b01)", () => {
  it("$3,000 government tips, $2,500 reported: $500 comes off, line 10 = $4,000", () => {
    const run = evaluate([
      w2("city", { box1: 20000, box3: 0, box5: 20000 }),
      tips("city", { tipsReceived: 3000, tipsReported: 2500, medicareOnlyGovernmentTips: 3000 }),
      w2("diner", { box1: 0, box3: 0, box5: 0 }),
      tips("diner", { tipsReceived: 4000, tipsReported: 0 }),
    ]);
    expect(line(run, "6_tips_subject_medicare_tax")).toBe(4500);
    expect([
      line(run, "10_tips_subject_social_security_tax"),
      line(run, "11_social_security_tax"),
    ]).toEqual([4000, 248]);
  });
});

describe("4137-F4: each spouse's own line 6 decides who files (face-page-1::b01)", () => {
  it("$100.40 received and $100 reported by each spouse: no Form 4137, no line 1c", () => {
    const run = evaluate(
      [
        w2("bar", { owner: "spouse" }),
        tips("bar", { tipsReceived: 100.4, tipsReported: 100 }),
        w2("cafe", { owner: "taxpayer" }),
        tips("cafe", { tipsReceived: 100.4, tipsReported: 100 }),
      ],
      joint,
      spouseIdentity,
    );
    expect(run.files("form-4137")).toBe(false);
    expect(run.value("form-1040", "line.1c")).toBeUndefined();
  });

  it("one spouse's overstated record does not net against the other's unreported tips", () => {
    const run = evaluate(
      [
        w2("bar", { owner: "spouse", box3: 0, box5: 0 }),
        tips("bar", { tipsReceived: 5000, tipsReported: 0 }),
        w2("cafe", { owner: "taxpayer" }),
        tips("cafe", { tipsReceived: 0, tipsReported: 5000 }),
      ],
      joint,
      spouseIdentity,
    );
    expect(run.files("form-4137")).toBe(true);
    expect(line(run, "6_tips_subject_medicare_tax")).toBe(5000);
    expect(run.value("schedule-2", "0.line.5_ss_medicare_tax_unreported_tips")).toBe(383);
    expect(run.value("form-1040", "line.1c")).toBe(5000);
  });
});
