/*
 * Form 5329 Parts III–IX on a whole return (the alex filer: single, born 2002,
 * $79,000 of wages, covered by a plan at work): the lines that take a part's
 * result (Schedule 2 line 8, Schedule 1 line 20, Form 8889 line 13, Form 2210
 * line 2), and the Form 8889 lines Part VII repeats.
 */

import { describe, expect, it } from "vitest";
import {
  HSA_COVERAGE_KEYS,
  makeTaxFavoredAccountsFactKey,
  makeTraditionalIraFactKey,
  type TaxFavoredAccountsFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { partIReturnAmounts } from "../../../../src/federal/2210/returnAmounts.js";
import { form8889Lines } from "../../../../src/federal/5329/healthAccounts.js";
import { resolve8853Info } from "../../../../src/federal/8853/resolveInfo.js";
import { resolve8889Info } from "../../../../src/federal/8889/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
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
const hsa = (type: string, own: number) => [
  fact("hsa", HSA_COVERAGE_KEYS.coverageType, type),
  fact("hsa", HSA_COVERAGE_KEYS.coverageMonths, 12),
  fact("hsa", HSA_COVERAGE_KEYS.ownContributions, own),
];

function evaluate(extra: TaxFactRow[]) {
  const facts = [...base.facts, ...extra];
  const result = evaluateScenario({
    filing: { id: "form-5329-parts", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`);
    return found?.result.ok ? found.result.value : undefined;
  };
  return { result, facts, field };
}

describe("Form 5329 Parts III–IX on a return", () => {
  it("Schedule 2 line 8 adds the tax of every part", () => {
    const { field } = evaluate([
      accounts({
        coverdellPriorExcess: 300,
        coverdellContributions: 2500,
        coverdellYearEndValue: 5000,
        ableContributions: 20000,
        ableYearEndValue: 40000,
        minimumRequiredOther: 2000,
        distributedOther: 1000,
      }),
    ]);
    expect(field("form-5329", "1.line.33_coverdell_additional_tax")).toBe(48);
    expect(field("form-5329", "1.line.51_able_additional_tax")).toBe(60);
    expect(field("form-5329", "2.line.55_excess_accumulation_additional_tax")).toBe(250);
    expect(field("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(358);
    expect(field("form-1040", "line.23")).toBe(358);
  });

  it("Form 2210 line 2 leaves the excess-contribution and accumulation taxes out of line 8", () => {
    const { field } = evaluate([accounts({ minimumRequiredOther: 2000, distributedOther: 1000 })]);
    const fields: Record<string, unknown> = {
      "form-1040.line.22": 1000,
      "form-1040.line.25d": 0,
      "form-1040.line.33": 0,
      "schedule-2.0.line.8_additional_tax_iras_tax_favored_accounts": field(
        "schedule-2",
        "0.line.8_additional_tax_iras_tax_favored_accounts",
      ),
      "form-5329.2.line.55_excess_accumulation_additional_tax": field(
        "form-5329",
        "2.line.55_excess_accumulation_additional_tax",
      ),
    };
    expect(partIReturnAmounts(fields, {})?.otherTaxesWithoutHousehold).toBe(0);
  });

  it("a Roth IRA contribution within the limit files Part IV with a tax of 0", () => {
    const { field } = evaluate([accounts({ rothIraContributions: 6000 })]);
    expect(field("form-5329", "0.line.23_roth_ira_excess_2025")).toBe(0);
    expect(field("form-5329", "0.line.25_additional_tax_roth_ira")).toBe(0);
    expect(field("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts")).toBe(0);
  });

  it("the prior traditional IRA excess absorbed on line 10 adds to Schedule 1 line 20", () => {
    const ira = fact("retirement", makeTraditionalIraFactKey("taxpayer"), { contributions: 1000 });
    const without = evaluate([ira]);
    const withPrior = evaluate([
      ira,
      accounts({ traditionalIraPriorExcess: 2000, traditionalIraYearEndValue: 9000 }),
    ]);
    expect(without.field("schedule-1", "1.line.20")).toBe(1000);
    expect(withPrior.field("form-5329", "0.line.10_traditional_ira_contribution_shortfall")).toBe(
      6000,
    );
    expect(withPrior.field("form-5329", "0.line.14_traditional_ira_prior_year_excess")).toBe(0);
    expect(withPrior.field("schedule-1", "1.line.20")).toBe(3000);
  });

  it("the prior HSA excess absorbed on line 43 adds to Form 8889 line 13", () => {
    const { field } = evaluate([...hsa("self-only", 3000), accounts({ hsaPriorExcess: 500 })]);
    expect(field("form-5329", "1.line.43_hsa_contributions_under_maximum")).toBe(1300);
    expect(field("form-5329", "1.line.46_hsa_prior_year_excess")).toBe(0);
    expect(field("form-8889", "0.line.13_hsa_deduction")).toBe(3500);
  });

  it("the Form 8889 lines Part VII repeats match the evaluated Form 8889", () => {
    const { facts, field } = evaluate([
      ...hsa("family", 9500),
      accounts({ hsaYearEndValue: 20000 }),
    ]);
    const inputs = makeResolverInputs({ facts, decisions: base.decisions });
    const lines = form8889Lines({ ...resolve8853Info(inputs), ...resolve8889Info(inputs) });
    expect(lines).toEqual({
      line2: field("form-8889", "0.line.2_hsa_contributions"),
      line8: field("form-8889", "0.line.8_add_lines_6_and_7"),
      line9: field("form-8889", "0.line.9_employer_contributions") ?? 0,
      line10: field("form-8889", "0.line.10_qualified_hsa_funding_distributions") ?? 0,
      line12: field("form-8889", "0.line.12_subtract_line11_from_line8"),
      line16: field("form-8889", "0.line.16_taxable_hsa_distributions"),
    });
    expect(field("form-5329", "1.line.47_hsa_excess_contributions_2025")).toBe(950);
  });
});
