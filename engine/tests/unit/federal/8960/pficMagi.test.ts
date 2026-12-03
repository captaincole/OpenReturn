/*
 * Form 8960 lines 6 and 13 for a PFIC (Regulations section 1.1411-10(c)(1)(i)
 * and (e)(1); the Line 13—MAGI Worksheet line 3,
 * irs-8960-inst-2025::sec::line-13-modified-adjusted-gross-income-magi::b02).
 * The base is berelain with a 300,000 W-2 added, as in line5bPfic.test.ts.
 */

import { describe, expect, it } from "vitest";
import {
  NET_INVESTMENT_INCOME_KEYS as KEYS,
  makePficFundFactKey,
  makeW2FactKey,
  type PficFundFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { berelainScenario as base } from "../../../scenarios/synthetic/berelain/index.js";
import { rhineValley } from "../../../scenarios/synthetic/leane/facts.js";

const template = base.facts.find((fact) => fact.category === "wages")!;
const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const bigW2 = fact("wages", makeW2FactKey("plains-hospital"), {
  ...(template.value as object),
  employerName: "Plains Regional Hospital",
  box1: 300000,
  box2: 60000,
  box3: 176100,
  box4: 10918,
  box5: 300000,
  box6: 4350,
});

/* A U.S. dollar QEF held all year, with its statement's pro rata shares. */
const qefFund = (qef: PficFundFactValue["qef"]): PficFundFactValue => ({
  fundName: "Harbor Income Fund Ltd",
  fundAddress: "1 Harbour Road, Hamilton, Bermuda",
  shareClass: "Ordinary shares",
  acquiredDate: "2021-01-04",
  sharesAtYearEnd: 1000,
  valueAtYearEnd: 150000,
  regime: "qef",
  qef,
});

const fund = (slug: string, value: PficFundFactValue) =>
  fact("foreign", makePficFundFactKey(slug), value);

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8960-pfic-magi-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    if (found?.ok) return found.value;
    return (found as { unsupported?: boolean } | undefined)?.unsupported ? "GAP" : undefined;
  };
  const missing = result.forms.get("form-8960")?.missingInputs ?? [];
  return { value, missing };
}

describe("Form 8960 line 13 with a PFIC (8960-F3)", () => {
  it("takes a QEF's section 1293(a) inclusions out of AGI without the (g) election", () => {
    const { value } = evaluate([
      ...base.facts,
      bigW2,
      fund("harbor", qefFund({ ordinaryEarnings: 15000, netCapitalGain: 5000 })),
    ]);
    const agi = value("form-1040", "line.11b") as number;
    // Lines 6c 15,000 + 7c 5,000 are in AGI (Schedule 1 line 8z, Schedule D line 11).
    expect(value("form-8960", "0.line.13")).toBe(agi - 20000);
  });

  it("keeps the inclusions in MAGI with the (g) election", () => {
    const { value } = evaluate([
      ...base.facts,
      bigW2,
      fund(
        "harbor",
        qefFund({ ordinaryEarnings: 15000, netCapitalGain: 5000, section1411gElection: true }),
      ),
    ]);
    expect(value("form-8960", "0.line.13")).toBe(value("form-1040", "line.11b"));
  });

  it("adds a section 1291 fund's excess distribution that is not in gross income", () => {
    const { value } = evaluate([...base.facts, bigW2, fund("rhine-valley", rhineValley)]);
    const agi = value("form-1040", "line.11b") as number;
    // Line 15e(2) 6,948 is in NII (line 6); only line 16b 1,015 is in AGI (Schedule 1 line 8z).
    expect(value("form-8960", "0.line.6")).toBe(6948);
    expect(value("form-8960", "0.line.13")).toBe(agi + 6948 - 1015);
  });
});

describe("Form 8960 with a QEF's distribution of earnings taxed before (8960-F4)", () => {
  it("adds the part out of this year's inclusions to NII and to MAGI", () => {
    const { value, missing } = evaluate([
      ...base.facts,
      bigW2,
      fund(
        "harbor",
        qefFund({ ordinaryEarnings: 15000, netCapitalGain: 5000, distributions: 10000 }),
      ),
    ]);
    const agi = value("form-1040", "line.11b") as number;
    // The 10,000 distribution comes first out of 2025's 20,000 of inclusions.
    expect(value("form-8960", "0.line.6")).toBe(10000);
    expect(value("form-8960", "0.line.13")).toBe(agi - 20000 + 10000);
    expect(missing).not.toContain(KEYS.qefEarlierInclusionDistributions);
  });

  it("asks for the part of the rest out of earlier inclusions, then adds it", () => {
    const facts = [
      ...base.facts,
      bigW2,
      fund(
        "harbor",
        // Form 8621 (8621-F21): the 6,000 beyond 2025's inclusions was included before.
        qefFund({
          ordinaryEarnings: 3000,
          netCapitalGain: 1000,
          distributions: 10000,
          previouslyIncludedDistributions: 6000,
        }),
      ),
    ];
    const waiting = evaluate(facts);
    expect(waiting.missing).toContain(KEYS.qefEarlierInclusionDistributions);
    expect(waiting.value("form-8960", "0.line.6")).toBeUndefined();
    expect(waiting.value("form-8960", "0.line.13")).toBeUndefined();

    const stated = evaluate([
      ...facts,
      fact("investment_income", KEYS.qefEarlierInclusionDistributions, 5000),
    ]);
    const agi = stated.value("form-1040", "line.11b") as number;
    // 4,000 out of 2025's inclusions, 5,000 out of inclusions of 2013 or later.
    expect(stated.value("form-8960", "0.line.6")).toBe(9000);
    expect(stated.value("form-8960", "0.line.13")).toBe(agi - 4000 + 9000);
  });

  it("adds nothing for the distributions with the (g) election", () => {
    const { value, missing } = evaluate([
      ...base.facts,
      bigW2,
      fund(
        "harbor",
        qefFund({
          ordinaryEarnings: 15000,
          netCapitalGain: 5000,
          distributions: 10000,
          section1411gElection: true,
        }),
      ),
    ]);
    // Line 6 is the line 6c inclusion only (line-6-adjustments-to-investment-income-for::b03).
    expect(value("form-8960", "0.line.6")).toBe(15000);
    expect(missing).not.toContain(KEYS.qefEarlierInclusionDistributions);
  });
});
