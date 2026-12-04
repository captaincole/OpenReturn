/*
 * Law-audit findings of Form 4970 (docs/law-audit/fixes/4970.md): the $1,000
 * test of the multiple trust rule for this trust, the section 665(c)(2)(B)
 * exception, and a foreign trust's distribution in the same year. The
 * synthetic seaine scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeTrustAccumulationDistributionFactKey,
  type ThrowbackYearRow,
  type TrustAccumulationDistributionFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { seaineScenario as base } from "../../../scenarios/synthetic/seaine/index.js";

const isTrust = (fact: TaxFactRow) => fact.key.startsWith("trust_accumulation_distribution.");
const template = base.facts.find(isTrust)!;
const baseTrust = template.value as TrustAccumulationDistributionFactValue;
const otherFacts = base.facts.filter((fact) => !isTrust(fact));

const trust = (slug: string, value: Partial<TrustAccumulationDistributionFactValue> = {}) => ({
  ...template,
  id: `f-${slug}`,
  key: makeTrustAccumulationDistributionFactKey(slug),
  value: { ...baseTrust, ...value },
});

function evaluate(...trusts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-4970-law-audit", taxYear: base.taxYear },
    facts: [...otherFacts, ...trusts],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-4970");
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `form-4970.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    field,
    value,
    pending: pendingInputs(result).pendingFacts,
  };
}

const LINE_4 = "0.line.4_taxes_imposed_on_trust";
const oneYear = (
  row: Partial<ThrowbackYearRow>,
): Partial<TrustAccumulationDistributionFactValue> => ({
  throwbackYears: [{ year: 2019, amount: 800, taxes: 300, otherTrustsCounted: 2, ...row }],
});

describe("4970-F1: this trust counts only with $1,000 in the year (line-4::b01, 26 U.S.C. 667(c)(2))", () => {
  it("$800 from this trust and nothing earlier: the rule does not apply, line 4 keeps the $300", () => {
    const run = evaluate(trust("third", oneYear({ earlierFromThisTrust: 0 })));
    expect(run.value(LINE_4)).toBe(300);
  });

  it("$800 now and $300 earlier from this trust: $1,100, the rule applies, line 4 is 0", () => {
    const run = evaluate(trust("third", oneYear({ earlierFromThisTrust: 300 })));
    expect(run.value(LINE_4)).toBe(0);
  });

  it("$800 with no answer for earlier distributions: the form waits and asks", () => {
    const run = evaluate(trust("third", oneYear({})));
    expect(run.value(LINE_4)).toBeUndefined();
    expect(run.pending).toContain(makeTrustAccumulationDistributionFactKey("third"));
  });

  it("$1,000 or more now: the rule applies with no further answer", () => {
    const run = evaluate(trust("third", oneYear({ amount: 1000 })));
    expect(run.value(LINE_4)).toBe(0);
  });
});

describe("4970-F2: a trust not aggregated under section 643(f) is a qualified trust (26 U.S.C. 665(c)(2)(B))", () => {
  it("established not aggregated: no Form 4970", () => {
    expect(evaluate(trust("corvell", { notAggregatedUnder643f: true })).files).toBe(false);
  });

  it("not established: Form 4970 files", () => {
    expect(evaluate(trust("corvell", { notAggregatedUnder643f: false })).files).toBe(true);
  });
});

describe("4970-F3: a foreign trust's distribution in the same year (face-header::b01, line-13::b01)", () => {
  const foreign = trust("abroad", { trustType: "foreign", createdBeforeMarch1984: false });

  it("item G counts the foreign trust too", () => {
    expect(evaluate(trust("corvell"), foreign).value("0.header.g_number_of_trusts")).toBe(2);
  });

  it("the foreign distribution considered made first: line 13 is a gap, Part I stays", () => {
    const run = evaluate(foreign, trust("corvell"));
    expect(run.field("0.line.13_taxable_income_before_distribution_col_a")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(typeof run.value("0.line.1_current_distribution_earlier_years")).toBe("number");
  });

  it("the domestic distribution considered made first: line 13 is figured", () => {
    const run = evaluate(trust("corvell"), foreign);
    expect(typeof run.value("0.line.13_taxable_income_before_distribution_col_a")).toBe("number");
  });
});
