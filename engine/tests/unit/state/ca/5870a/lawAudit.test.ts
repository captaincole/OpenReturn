/*
 * Law-audit findings of FTB 5870A (docs/law-audit/fixes/5870a.md):
 * - 5870a-F1: IRC § 665(c) qualified trust / Rev. Rul. 91-6 gate on Part I
 * - 5870a-F2: Form 540NR untaxed trust distribution on Schedule CA (540NR) line 8z
 * - 5870a-F3: Part II negative prior-year taxable income not floored at zero
 * - 5870a-F4: Part I multiple trust rule $1,000 de minimis check on this trust
 */

import { describe, expect, it } from "vitest";
import {
  caCaliforniaAmountKey,
  makeCaEarlierYearReturnFactKey,
  makeTrustAccumulationDistributionFactKey,
  type CaEarlierYearReturnFactValue,
  type CaliforniaTrustDistribution,
  type ThrowbackYearRow,
  type TrustAccumulationDistributionFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { bodeScenario as bode } from "../../../../scenarios/synthetic/bode/index.js";
import { cennScenario as cenn } from "../../../../scenarios/synthetic/cenn/index.js";
import { malenarinScenario as malenarin } from "../../../../scenarios/synthetic/malenarin/index.js";
import type { Scenario } from "../../../../types.js";

const isTrust = (fact: TaxFactRow) => fact.key.startsWith("trust_accumulation_distribution.");

function evaluate(
  scenario: Scenario,
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = scenario.decisions,
) {
  const result = evaluateScenario({
    filing: { id: `5870a-law-audit-${scenario.name}`, taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found !== undefined && !found.ok && found.unsupported === true;
  };
  const behindGapOf = (formId: string, id: string) => {
    const found = field(formId, id) as { behindGap?: { fieldId: string } } | undefined;
    return found?.behindGap?.fieldId;
  };
  return { files, field, value, isGap, behindGapOf, pending: pendingInputs(result).pendingFacts };
}

function withTrust(
  facts: TaxFactRow[],
  change: Partial<TrustAccumulationDistributionFactValue>,
): TaxFactRow[] {
  return facts.map((fact) => {
    if (!isTrust(fact)) return fact;
    const value = fact.value as TrustAccumulationDistributionFactValue;
    return { ...fact, value: { ...value, ...change } };
  });
}

function withCalifornia(
  facts: TaxFactRow[],
  change: Partial<CaliforniaTrustDistribution>,
): TaxFactRow[] {
  return facts.map((fact) => {
    if (!isTrust(fact)) return fact;
    const value = fact.value as TrustAccumulationDistributionFactValue;
    return { ...fact, value: { ...value, california: { ...value.california!, ...change } } };
  });
}

function withYear(
  facts: TaxFactRow[],
  year: number,
  change: Partial<CaEarlierYearReturnFactValue>,
): TaxFactRow[] {
  const key = makeCaEarlierYearReturnFactKey(year);
  return facts.map((fact) =>
    fact.key === key ? { ...fact, value: { ...(fact.value as object), ...change } } : fact,
  );
}

describe("5870a-F1: Part I obeys IRC § 665(c) qualified trust rules and Rev. Rul. 91-6", () => {
  const cennTrust = cenn.facts.find(isTrust)!.value as TrustAccumulationDistributionFactValue;

  it("post-March 1, 1984 domestic trust (never foreign) is exempt from FTB 5870A Part I", () => {
    const run = evaluate(cenn, withTrust(cenn.facts, { createdBeforeMarch1984: false }));
    expect(run.files("form-5870a")).toBe(false);
    expect(run.value("form-540", "line.34_tax_amount")).toBeUndefined();
  });

  it("post-March 1, 1984 domestic trust with california undefined and federal throwbackYears does not file FTB 5870A", () => {
    const run = evaluate(
      cenn,
      withTrust(cenn.facts, {
        createdBeforeMarch1984: false,
        throwbackYears: [{ year: 2018, amount: 5000, taxes: 500 }],
        california: undefined,
      }),
    );
    expect(run.files("form-5870a")).toBe(false);
  });

  it("pre-March 1984 domestic trust established not aggregated under § 643(f) is exempt; false still files", () => {
    const exempt = evaluate(
      cenn,
      withTrust(cenn.facts, { createdBeforeMarch1984: true, notAggregatedUnder643f: true }),
    );
    expect(exempt.files("form-5870a")).toBe(false);

    const taxable = evaluate(
      cenn,
      withTrust(cenn.facts, { createdBeforeMarch1984: true, notAggregatedUnder643f: false }),
    );
    expect(taxable.files("form-5870a")).toBe(true);
    expect(taxable.value("form-540", "line.34_tax_amount")).toBe(2307);
  });

  it("formerly foreign domestic trust files FTB 5870A and emits a Rev. Rul. 91-6 gap", () => {
    const run = evaluate(
      cenn,
      withTrust(cenn.facts, { createdBeforeMarch1984: false, formerlyForeign: true }),
    );
    expect(run.files("form-5870a")).toBe(true);
    expect(run.isGap("form-5870a", "0.part1.1_current_distribution_earlier_years")).toBe(true);
    expect(run.isGap("form-540", "line.34_tax_amount")).toBe(true);
  });

  it("foreign trust created after March 1, 1984 still files FTB 5870A Part I", () => {
    const run = evaluate(
      cenn,
      withTrust(cenn.facts, { trustType: "foreign", createdBeforeMarch1984: false }),
    );
    expect(run.files("form-5870a")).toBe(true);
    expect(run.value("form-5870a", "0.part1.26_partial_tax_accumulation_distribution")).toBe(2580);
  });

  it("Part II contingent beneficiary on a post-March 1, 1984 trust is unaffected", () => {
    const run = evaluate(bode, bode.facts);
    expect(bode.facts.find(isTrust)?.value).toMatchObject({
      createdBeforeMarch1984: false,
      california: { beneficiaryInterest: "contingent" },
    });
    expect(run.files("form-5870a")).toBe(true);
    expect(run.value("form-540", "line.34_tax_amount")).toBe(23078);
  });

  it("cenn scenario uses createdBeforeMarch1984: true so Part I remains active", () => {
    expect(cennTrust.createdBeforeMarch1984).toBe(true);
  });
});

describe("5870a-F2: Form 540NR carries untaxed trust distributions on Schedule CA (540NR) line 8z", () => {
  const untaxedTrust = (amount: number | undefined): TaxFactRow => ({
    ...malenarin.facts[0]!,
    id: "f-untaxed-trust",
    category: "trust_estate",
    key: makeTrustAccumulationDistributionFactKey("untaxed-family-trust"),
    value: {
      trustName: "Untaxed Family Trust",
      trustAddress: "100 Main St, Sacramento, CA 95814",
      trustEin: "00-0005872",
      trustType: "domestic",
      createdBeforeMarch1984: false,
      estateOrGenerationSkippingTax: false,
      throwbackYears: [],
      california: {
        beneficiaryInterest: "untaxed",
        trustStreet: "100 Main St",
        trustCity: "Sacramento",
        trustState: "CA",
        trustZip: "95814",
        accumulationDistribution: amount,
      },
    } satisfies TrustAccumulationDistributionFactValue,
  });

  const colE = (amount: number): TaxFactRow => ({
    ...malenarin.facts[0]!,
    id: "f-ca-8z",
    category: "state_local_tax",
    key: caCaliforniaAmountKey("b8z"),
    value: amount,
  });

  it("carries $20,000 to line 8z col C/D, line 9a col C, and asks for column E instead of a gap", () => {
    const run = evaluate(malenarin, [...malenarin.facts, untaxedTrust(20000)]);
    expect(run.files("form-5870a")).toBe(false);
    expect(run.value("schedule-ca-540nr", "1.line.b8z_additions")).toBe(20000);
    expect(run.value("schedule-ca-540nr", "1.line.b8z_income_type")).toBe(
      "Trust accumulation distribution",
    );
    expect(run.value("schedule-ca-540nr", "1.line.b8z_total_ca_law")).toBe(20000);
    expect(run.value("schedule-ca-540nr", "1.line.b9a_additions")).toBe(20000);
    expect(run.pending).toContain(caCaliforniaAmountKey("b8z"));
    expect(run.isGap("schedule-ca-540nr", "1.line.b8z_ca_amounts")).toBe(false);
    expect(run.value("schedule-ca-540nr", "1.line.b8z_ca_amounts")).toBeUndefined();
  });

  it("once column E is stated ($20,000 CA-source), it flows to lines 9a, 10, 27 and Part IV", () => {
    const base = evaluate(malenarin, malenarin.facts);
    const run = evaluate(malenarin, [...malenarin.facts, untaxedTrust(20000), colE(20000)]);
    const expectedB10 =
      (base.value("schedule-ca-540nr", "2.line.b10_ca_amounts") as number) + 20000;
    const expectedC27 =
      expectedB10 - (run.value("schedule-ca-540nr", "3.line.c26_ca_amounts") as number);
    expect(run.pending).not.toContain(caCaliforniaAmountKey("b8z"));
    expect(run.value("schedule-ca-540nr", "1.line.b8z_ca_amounts")).toBe(20000);
    expect(run.value("schedule-ca-540nr", "1.line.b9a_ca_amounts")).toBe(20000);
    expect(run.value("schedule-ca-540nr", "2.line.b10_ca_amounts")).toBe(expectedB10);
    expect(run.value("schedule-ca-540nr", "3.line.c27_ca_amounts")).toBe(expectedC27);
    expect(run.value("schedule-ca-540nr", "4.part4.1_california_agi")).toBe(expectedC27);
  });

  it("an untaxed trust missing accumulationDistribution makes line 8z col C a gap and blocks col D/E", () => {
    const run = evaluate(malenarin, [...malenarin.facts, untaxedTrust(undefined)]);
    expect(run.isGap("schedule-ca-540nr", "1.line.b8z_additions")).toBe(true);
    expect(run.behindGapOf("schedule-ca-540nr", "1.line.b8z_total_ca_law")).toBe(
      "schedule-ca-540nr.1.line.b8z_additions",
    );
    expect(run.behindGapOf("schedule-ca-540nr", "1.line.b8z_ca_amounts")).toBe(
      "schedule-ca-540nr.1.line.b8z_additions",
    );
  });
});

describe("5870a-F3: Part II does not floor negative prior-year taxable income at zero", () => {
  it("Part II Section A line 4 keeps -$15,000 so recomputed 2023 income is $5,000 (tax $50, not $296)", () => {
    const facts = withYear(
      withCalifornia(bode.facts, { accumulationDistribution: 120000, accumulationYears: 7 }),
      2023,
      { taxableIncome: -15000, taxBeforeCredits: 0, behavioralHealthTaxPaid: 0 },
    );
    const run = evaluate(bode, facts);
    expect(run.value("form-5870a", "1.part2a.4_taxable_income_before_distribution_col_b")).toBe(
      -15000,
    );
    expect(run.value("form-5870a", "1.part2a.6_recomputed_taxable_income_col_b")).toBe(5000);
    expect(run.value("form-5870a", "1.part2a.7_tax_on_recomputed_income_col_b")).toBe(50);
  });

  it("Part II Section B line 6 keeps -$15,000 and handles recomputed income <= 0 as $0 tax", () => {
    const facts = withYear(
      withYear(
        withCalifornia(bode.facts, { accumulationDistribution: 80000, accumulationYears: 3 }),
        2023,
        { taxableIncome: -15000, taxBeforeCredits: 0, behavioralHealthTaxPaid: 0 },
      ),
      2022,
      { taxableIncome: -25000, taxBeforeCredits: 0, minimumTaxChange: 0 },
    );
    const run = evaluate(bode, facts);
    expect(run.value("form-5870a", "1.part2b.6_taxable_income_before_distribution_col_b")).toBe(
      -15000,
    );
    expect(run.value("form-5870a", "1.part2b.8_recomputed_taxable_income_col_b")).toBe(5000);
    expect(run.value("form-5870a", "1.part2b.9_tax_on_recomputed_income_col_b")).toBe(50);
    expect(run.value("form-5870a", "1.part2b.6_taxable_income_before_distribution_col_c")).toBe(
      -25000,
    );
    expect(run.value("form-5870a", "1.part2b.8_recomputed_taxable_income_col_c")).toBe(-5000);
    expect(run.value("form-5870a", "1.part2b.9_tax_on_recomputed_income_col_c")).toBe(0);
  });

  it("Part I lines 11 and 12 still floor negative prior-year taxable income at zero per IRC § 667(b)(2)", () => {
    const facts = withYear(
      withYear(cenn.facts, 2020, { taxableIncome: -25000, taxBeforeCredits: 0 }),
      2021,
      { taxableIncome: -15000, taxBeforeCredits: 0 },
    );
    const run = evaluate(cenn, facts);
    expect(run.value("form-5870a", "0.part1.11_taxable_income_2021")).toBe(0);
    expect(run.value("form-5870a", "0.part1.12_taxable_income_col_c")).toBe(0);
  });
});

describe("5870a-F4: Part I line 2 multiple trust rule checks the $1,000 de minimis threshold on this trust", () => {
  const trustKey = makeTrustAccumulationDistributionFactKey("tallowmere-family-trust");
  const oneRow = (row: Partial<ThrowbackYearRow>) =>
    withCalifornia(cenn.facts, {
      throwbackYears: [{ year: 2019, amount: 600, taxes: 100, otherTrustsCounted: 2, ...row }],
    });

  it("waits and asks for the trust fact when otherTrustsCounted >= 2, amount < $1,000, and earlierFromThisTrust is omitted", () => {
    const run = evaluate(cenn, oneRow({}));
    expect(run.value("form-5870a", "0.part1.2_taxes_imposed_on_trust")).toBeUndefined();
    expect(run.pending).toContain(trustKey);
  });

  it("$600 now and $0 earlier from this trust: rule does not apply, line 2 keeps the $100 tax", () => {
    const run = evaluate(cenn, oneRow({ earlierFromThisTrust: 0 }));
    expect(run.value("form-5870a", "0.part1.2_taxes_imposed_on_trust")).toBe(100);
    expect(run.value("form-5870a", "0.part1.25_amount_from_line_2")).toBe(100);
  });

  it("$600 now and $400 earlier from this trust ($1,000 total): rule applies, line 2 drops the $100 tax", () => {
    const run = evaluate(cenn, oneRow({ earlierFromThisTrust: 400 }));
    expect(run.value("form-5870a", "0.part1.2_taxes_imposed_on_trust")).toBe(0);
    expect(run.value("form-5870a", "0.part1.25_amount_from_line_2")).toBe(0);
  });

  it("$1,000 or more now: rule applies without waiting for earlierFromThisTrust", () => {
    const run = evaluate(cenn, oneRow({ amount: 1000 }));
    expect(run.value("form-5870a", "0.part1.2_taxes_imposed_on_trust")).toBe(0);
  });
});
