/*
 * Law audit schedule-2-F3: an excess contribution to an HSA, a traditional IRA
 * or an Archer MSA files Form 5329 and Schedule 2 on its own, and line 8 takes
 * its 6% tax ("Excess contributions were made to your IRA, Coverdell education
 * savings account (ESA), Archer MSA, health savings account (HSA), or ABLE
 * account", irs-1040-inst-2025::sec::line-8::b01; usc-26-2025::sec::s4973::a-cont).
 * With an early distribution too, line 8 adds Part I and the other parts. The
 * base is alex: single, born 2002, one W-2, no other Schedule 2 tax.
 */

import { describe, expect, it } from "vitest";
import {
  ARCHER_MSA_KEYS,
  HSA_COVERAGE_KEYS,
  makeRetirementDistributionFactKey,
  makeTaxFavoredAccountsFactKey,
  makeTraditionalIraFactKey,
  type TaxFavoredAccountsFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const template = base.facts[0];
const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});
const accounts = (value: TaxFavoredAccountsFactValue) =>
  fact("retirement", makeTaxFavoredAccountsFactKey("taxpayer"), value);
const selfOnlyHsa = (own: number) => [
  fact("hsa", HSA_COVERAGE_KEYS.coverageType, "self-only"),
  fact("hsa", HSA_COVERAGE_KEYS.coverageMonths, 12),
  fact("hsa", HSA_COVERAGE_KEYS.ownContributions, own),
];

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-5329-excess-alone", taxYear: base.taxYear },
    facts: [...base.facts, ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const mustFile = result.forms.get(formId)?.mustFile;
    return mustFile?.ok ? mustFile.value : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const line8 = value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts");
  return { files, value, line8, line23: value("form-1040", "line.23") };
}

describe("an excess contribution alone files Form 5329 and Schedule 2", () => {
  it("HSA: $6,000 against the $4,300 self-only limit owes 6% of $1,700, $102", () => {
    const run = evaluate([...selfOnlyHsa(6_000), accounts({ hsaYearEndValue: 10_000 })]);
    expect(run.files("form-5329")).toBe(true);
    expect(run.files("schedule-2")).toBe(true);
    expect(run.value("form-5329", "1.line.47_hsa_excess_contributions_2025")).toBe(1_700);
    expect(run.value("form-5329", "1.line.49_hsa_additional_tax")).toBe(102);
    expect(run.line8).toBe(102);
    expect(run.line23).toBe(102);
  });

  it("traditional IRA: $8,000 at age 23 is $1,000 over $7,000, a tax of $60", () => {
    const ira = fact("retirement", makeTraditionalIraFactKey("taxpayer"), { contributions: 8_000 });
    const run = evaluate([ira, accounts({ traditionalIraYearEndValue: 9_000 })]);
    expect(run.files("form-5329")).toBe(true);
    expect(run.files("schedule-2")).toBe(true);
    expect(run.value("form-5329", "0.line.17_additional_tax_traditional_ira")).toBe(60);
    expect(run.line8).toBe(60);
  });

  it("Archer MSA: $2,500 against 65% of a $3,000 deductible ($1,950) owes 6% of $550, $33", () => {
    const run = evaluate([
      fact("hsa", ARCHER_MSA_KEYS.coverage, [
        { months: 12, coverage: "self-only", annualDeductible: 3_000, owner: "taxpayer" },
      ]),
      fact("hsa", ARCHER_MSA_KEYS.ownContributions, 2_500),
      fact("hsa", ARCHER_MSA_KEYS.compensation, 79_000),
      accounts({ archerMsaYearEndValue: 4_000 }),
    ]);
    expect(run.files("form-5329")).toBe(true);
    expect(run.files("schedule-2")).toBe(true);
    expect(run.value("form-5329", "1.line.41_archer_msa_additional_tax")).toBe(33);
    expect(run.line8).toBe(33);
  });
});

describe("line 8 with an early distribution and an excess", () => {
  it("10% of a $10,000 code 1 distribution plus the $102 HSA tax: $1,102", () => {
    const distribution = fact("retirement", makeRetirementDistributionFactKey("payer", "1"), {
      payerName: "Payer",
      box1: 10_000,
      box2a: 10_000,
      box7: "1",
      box7IraSepSimple: false,
    });
    const run = evaluate([
      distribution,
      ...selfOnlyHsa(6_000),
      accounts({ hsaYearEndValue: 10_000 }),
    ]);
    expect(run.files("form-5329")).toBe(true);
    expect(run.value("form-5329", "0.line.4_additional_tax_early_distributions")).toBe(1_000);
    expect(run.line8).toBe(1_102);
  });
});
