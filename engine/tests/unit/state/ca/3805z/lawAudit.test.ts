/*
 * Law-audit regression tests for FTB 3805Z:
 * - 3805z-F1: $5,000,000 aggregate business credit limitation when Form 540 line 35 > $5,000,000
 *   (including on the non-Schedule-P path with two business credits).
 * - 3805z-F2: line 1d and Schedule Z col. (g) propagate OVER_BUSINESS_CREDIT_LIMIT when
 *   Form 540 line 35 > $5,000,000, so FTB 3870 reads stated code 176 instead of a hardcoded 0.
 * - 3805z-F5: the 10-year carryover period: a sales/use tax credit with no extension is 0
 *   (decision 3805z-1) and one with an extension is a gap; pre-2015 hiring credits and 2015
 *   hiring credits past 2025 are gaps.
 * - 3805z-F8: code 176 placed on Schedule P (540) Section B2 line 19 behind three FTB 3541 credits.
 * - 3805z-F10: Schedule P (540) line 20 requests ca_amt.nol_carryover and subtracts it on line 21
 *   when an EZ NOL deduction is claimed.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AMT_KEYS,
  CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY,
  CA_CREDIT_LIMITATION_KEYS,
  CA_ENTERPRISE_ZONE_KEYS,
  CA_PRISON_INMATE_LABOR_KEYS,
  makeCaFilmCreditFactKey,
  makeCaRefundableCreditElectionFactKey,
  makeOtherStateTaxFactKey,
  makeW2FactKey,
  type CaEnterpriseZoneBusinessFactValue,
  type CaFilmCreditFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { sareneScenario as base } from "../../../../scenarios/synthetic/sarene/index.js";
import { seonidScenario } from "../../../../scenarios/synthetic/seonid/index.js";

const HIRING_ORIGINATION_YEAR_KEY = CA_ENTERPRISE_ZONE_KEYS.hiringCreditOriginationYear;
const SALES_PERIOD_KEY = CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn;

const row = (
  category: string,
  key: string,
  value: unknown,
  userId = base.userId,
  taxYear = base.taxYear,
): TaxFactRow => ({
  id: `f-${key}`,
  userId,
  taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-07T00:00:00Z",
});

const factOf = (facts: TaxFactRow[], key: string) => facts.find((fact) => fact.key === key);
const sareneBusiness = factOf(base.facts, CA_ENTERPRISE_ZONE_KEYS.business)
  ?.value as CaEnterpriseZoneBusinessFactValue;

function withFacts(
  replacements: Record<string, { category: string; value: unknown } | null>,
  facts: TaxFactRow[] = base.facts,
  userId = base.userId,
  taxYear = base.taxYear,
): TaxFactRow[] {
  const kept = facts.filter((fact) => !(fact.key in replacements));
  const added = Object.entries(replacements)
    .filter((entry): entry is [string, { category: string; value: unknown }] => entry[1] !== null)
    .map(([key, { category, value }]) => row(category, key, value, userId, taxYear));
  return [...kept, ...added];
}

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  name = "form-3805z-law-audit",
) {
  const result = evaluateScenario({
    filing: { id: name, taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok === true && form.mustFile.value === true;
  };
  const field = (fieldId: string) => {
    const formId = fieldId.split(".")[0];
    const found = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    if (!found) return { ok: false, value: undefined, unsupported: false, reason: undefined };
    const outcome = found.result as {
      ok: boolean;
      value?: unknown;
      unsupported?: boolean;
      reason?: string;
    };
    return {
      ok: outcome.ok,
      value: outcome.ok ? outcome.value : undefined,
      unsupported: outcome.unsupported === true,
      reason: outcome.reason,
    };
  };
  return {
    result,
    files,
    field,
    value: (id: string) => field(id).value,
    reason: (id: string) => field(id).reason,
    isGap: (id: string) => field(id).unsupported,
  };
}

const ezField = (id: string) => `form-3805z.${id}`;

const filmCert = (
  slug: string,
  certificateNumber: number,
  carryoverFromPriorYear: number,
  userId = base.userId,
  taxYear = base.taxYear,
): TaxFactRow =>
  row(
    "other",
    makeCaFilmCreditFactKey(slug),
    {
      certificateNumber,
      yearIssued: 2023,
      copyrightRegistrationNumber: `PAu-${certificateNumber}`,
      source: "generated",
      credit: 0,
      carryoverFromPriorYear,
    } satisfies CaFilmCreditFactValue,
    userId,
    taxYear,
  );

/* High-income return with Form 540 line 35 > $5,000,000 and an EZ credit <= $5,000,000. */
function highTaxBaseFacts(extra: TaxFactRow[] = []): TaxFactRow[] {
  const w2Key = makeW2FactKey("harbor-gateway");
  const baseW2 = factOf(seonidScenario.facts, w2Key)?.value as W2FactValue;
  const highW2: W2FactValue = {
    ...baseW2,
    box1: 60_000_000,
    box2: 20_000_000,
    box5: 60_000_000,
    box6: 870_000,
    box16: 60_000_000,
    box17: 7_500_000,
  };
  const baseEz = factOf(seonidScenario.facts, CA_ENTERPRISE_ZONE_KEYS.business)
    ?.value as CaEnterpriseZoneBusinessFactValue;
  const highEz: CaEnterpriseZoneBusinessFactValue = {
    ...baseEz,
    incomeItems: [
      {
        line: "wages",
        description: "Harbor Gateway Plating, Inc.",
        amount: 60_000_000,
        zoneShare: 0.4,
      },
    ],
  };
  const utahKey = makeOtherStateTaxFactKey("ut");
  const pteKey = "state_local_tax.ca_pte_elective_credit.south-bay-rack";
  const stripped = seonidScenario.facts.filter(
    (fact) =>
      fact.key !== utahKey &&
      !fact.key.startsWith("ca_pte_elective_credit.") &&
      fact.key !== pteKey,
  );
  return [
    ...withFacts(
      {
        [w2Key]: { category: "wages", value: highW2 },
        [CA_ENTERPRISE_ZONE_KEYS.business]: { category: "self_employment", value: highEz },
        [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 2_000_000 },
        [HIRING_ORIGINATION_YEAR_KEY]: { category: "other", value: 2017 },
        [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 0 },
      },
      stripped,
      seonidScenario.userId,
      seonidScenario.taxYear,
    ),
    ...extra,
  ];
}

describe("3805z-F1: $5,000,000 aggregate business credit limitation when line 35 > $5,000,000", () => {
  it("guards EZ credit on the non-Schedule-P path when line 35 > $5,000,000 with a $4M film credit and $2M EZ credit", () => {
    const facts = highTaxBaseFacts([
      filmCert("prog30", 7500, 4_000_000, seonidScenario.userId, seonidScenario.taxYear),
    ]);
    const run = evaluate(facts, seonidScenario.decisions, "3805z-f1-no-sched-p");
    expect(run.files("schedule-p")).toBe(false);
    expect(run.value("form-540.line.35_total_tax_after_credits") as number).toBeGreaterThan(
      5_000_000,
    );
    expect(run.isGap(ezField("0.line.1a_hiring_credit_carryover"))).toBe(true);
    expect(run.reason(ezField("0.line.1a_hiring_credit_carryover"))).toMatch(/\$5,000,000/);
    expect(run.isGap(ezField("0.line.1c_total_credit_carryover"))).toBe(true);
    expect(run.isGap("form-540.line.44_credit_amount")).toBe(true);
    expect(run.reason("form-540.line.44_credit_amount")).toMatch(/\$5,000,000/);
  });

  it("does not guard when line 35 > $5,000,000 but EZ income limitation (line 7) is 0", () => {
    const baseEz = factOf(seonidScenario.facts, CA_ENTERPRISE_ZONE_KEYS.business)
      ?.value as CaEnterpriseZoneBusinessFactValue;
    const lossEz: CaEnterpriseZoneBusinessFactValue = {
      ...baseEz,
      incomeItems: [{ line: "wages", description: "none", amount: 0, zoneShare: 0.4 }],
    };
    const facts = withFacts(
      {
        [CA_ENTERPRISE_ZONE_KEYS.business]: { category: "self_employment", value: lossEz },
      },
      highTaxBaseFacts(),
      seonidScenario.userId,
      seonidScenario.taxYear,
    );
    const run = evaluate(facts, seonidScenario.decisions, "3805z-f1-zero-available");
    expect(run.value("form-540.line.35_total_tax_after_credits") as number).toBeGreaterThan(
      5_000_000,
    );
    expect(run.value(ezField("1.line.7_ez_income_limitation"))).toBe(0);
    expect(run.value(ezField("0.line.1a_hiring_credit_carryover"))).toBe(0);
    expect(run.value(ezField("0.line.1d_credit_elected_refundable"))).toBe(0);
    expect(run.value(ezField("1.line.8_hiring_credit_row_b_col_g"))).toBe(2_000_000);
  });
});

describe("3805z-F2: line 1d and Schedule Z col. (g) guard on Schedule P + FTB 3870 when line 35 > $5,000,000", () => {
  it("propagates OVER_BUSINESS_CREDIT_LIMIT to line 1d and col. (g) instead of committing 0 to FTB 3870", () => {
    const utah = factOf(seonidScenario.facts, makeOtherStateTaxFactKey("ut"))!;
    const facts = highTaxBaseFacts([
      utah,
      filmCert("prog30", 7500, 4_000_000, seonidScenario.userId, seonidScenario.taxYear),
      row(
        "state_local_tax",
        CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY,
        true,
        seonidScenario.userId,
        seonidScenario.taxYear,
      ),
      row(
        "state_local_tax",
        makeCaRefundableCreditElectionFactKey("ez-176"),
        { creditCode: "176", amount: 1_000_000 },
        seonidScenario.userId,
        seonidScenario.taxYear,
      ),
      row(
        "state_local_tax",
        makeCaRefundableCreditElectionFactKey("film-239"),
        { creditCode: "239", amount: 0 },
        seonidScenario.userId,
        seonidScenario.taxYear,
      ),
    ]);
    const run = evaluate(facts, seonidScenario.decisions, "3805z-f2-3870");
    expect(run.files("schedule-p")).toBe(true);
    expect(run.files("form-3870")).toBe(true);
    expect(run.isGap(ezField("0.line.1d_credit_elected_refundable"))).toBe(true);
    expect(run.reason(ezField("0.line.1d_credit_elected_refundable"))).toMatch(/\$5,000,000/);
    expect(run.isGap(ezField("1.line.8_hiring_credit_row_b_col_g"))).toBe(true);
    expect(run.reason(ezField("1.line.8_hiring_credit_row_b_col_g"))).toMatch(/\$5,000,000/);
    // FTB 3870 sees 3805Z's OVER_BUSINESS_CREDIT_LIMIT gap rather than reading a hardcoded 0 (no silent omission or figuredAndStated error).
    expect(run.value("form-3870.0.line.2_election_refundable_credit_amount")).toBeUndefined();
    expect(run.reason("form-3870.0.line.2_election_refundable_credit_amount")).toMatch(
      /ca-3805z-booklet-2025::sec::general-information::b02/,
    );
  });

  it("without FTB 3541, FTB 3870 directly cites form-3805z line 1d as its gap", () => {
    const utah = factOf(seonidScenario.facts, makeOtherStateTaxFactKey("ut"))!;
    const facts = highTaxBaseFacts([
      utah,
      row(
        "state_local_tax",
        CA_PRISON_INMATE_LABOR_KEYS.carryover,
        4_000_000,
        seonidScenario.userId,
        seonidScenario.taxYear,
      ),
      row(
        "state_local_tax",
        CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages,
        { wages: 0 },
        seonidScenario.userId,
        seonidScenario.taxYear,
      ),
      row(
        "state_local_tax",
        CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY,
        true,
        seonidScenario.userId,
        seonidScenario.taxYear,
      ),
      row(
        "state_local_tax",
        makeCaRefundableCreditElectionFactKey("ez-176"),
        { creditCode: "176", amount: 1_000_000 },
        seonidScenario.userId,
        seonidScenario.taxYear,
      ),
    ]);
    const run = evaluate(facts, seonidScenario.decisions, "3805z-f2-3870-direct");
    expect(run.files("schedule-p")).toBe(true);
    expect(run.files("form-3870")).toBe(true);
    expect(run.files("form-3541")).toBe(false);
    expect(run.value("form-3870.0.line.2_election_refundable_credit_amount")).toBeUndefined();
    expect(run.reason("form-3870.0.line.2_election_refundable_credit_amount")).toMatch(
      /form-3805z\.0\.line\.1d_credit_elected_refundable/,
    );
  });
});

describe("3805z-F5: 10-year carryover expiration guards", () => {
  it("guards a sales or use tax credit carryover whose period a credit limitation extended", () => {
    const facts = withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 1_400 },
      [HIRING_ORIGINATION_YEAR_KEY]: { category: "other", value: 2016 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 2_600 },
      [SALES_PERIOD_KEY]: { category: "other", value: true },
    });
    const run = evaluate(facts, base.decisions, "3805z-f5-sales-expired");
    expect(run.isGap(ezField("0.line.1b_sales_use_tax_credit_carryover"))).toBe(true);
    expect(run.reason(ezField("0.line.1b_sales_use_tax_credit_carryover"))).toMatch(/10 years/);
    expect(run.isGap(ezField("1.line.9_sales_use_tax_credit_row_b_col_b"))).toBe(true);
    expect(run.isGap(ezField("1.line.9_sales_use_tax_credit_row_b_col_g"))).toBe(true);
    expect(run.isGap("form-540.line.43_credit_amount")).toBe(true);
  });

  it("guards a positive sales or use tax credit carryover even when EZ income is a loss (line 7 = 0)", () => {
    const loss = { ...sareneBusiness, incomeItems: [{ line: "schedule_c", amount: -20_000 }] };
    const facts = withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.business]: { category: "self_employment", value: loss },
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 0 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 2_600 },
      [SALES_PERIOD_KEY]: { category: "other", value: true },
    });
    const run = evaluate(facts, base.decisions, "3805z-f5-sales-loss");
    expect(run.isGap(ezField("1.line.9_sales_use_tax_credit_row_b_col_g"))).toBe(true);
    expect(run.reason(ezField("1.line.9_sales_use_tax_credit_row_b_col_g"))).toMatch(/10 years/);
  });

  it("asks for hiring credit origination year when hiring carryover > 0 and waits", () => {
    const facts = withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 1_400 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 0 },
      [HIRING_ORIGINATION_YEAR_KEY]: null,
    });
    const run = evaluate(facts, base.decisions, "3805z-f5-hiring-missing-year");
    expect(pendingInputs(run.result).pendingFacts).toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(run.value(ezField("0.line.1a_hiring_credit_carryover"))).toBeUndefined();
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
  });

  it("does not ask for hiring credit origination year on an NOL-only return", () => {
    const facts = withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 0 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 0 },
      [HIRING_ORIGINATION_YEAR_KEY]: null,
    });
    const run = evaluate(facts, base.decisions, "3805z-f5-nol-only");
    expect(pendingInputs(run.result).pendingFacts).not.toContain(HIRING_ORIGINATION_YEAR_KEY);
    expect(run.value(ezField("0.line.1c_total_credit_carryover"))).toBe(0);
  });

  it("guards a pre-2015 hiring credit carryover (2014) on Side 1, Schedule Z Part II, and Form 540", () => {
    const facts = withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 4_000 },
      [HIRING_ORIGINATION_YEAR_KEY]: { category: "other", value: 2014 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 0 },
    });
    const run = evaluate(facts, base.decisions, "3805z-f5-hiring-2014");
    expect(run.isGap(ezField("0.line.1a_hiring_credit_carryover"))).toBe(true);
    expect(run.reason(ezField("0.line.1a_hiring_credit_carryover"))).toMatch(/10/);
    expect(run.isGap(ezField("1.line.8_hiring_credit_row_b_col_b"))).toBe(true);
    expect(run.isGap(ezField("1.line.8_hiring_credit_row_b_col_g"))).toBe(true);
    expect(run.isGap("form-540.line.43_credit_amount")).toBe(true);
  });

  it("allows a 2015 hiring credit in 2025 but guards unused carryover past 2025 on line 8B col. (g)", () => {
    const facts = withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 4_000 },
      [HIRING_ORIGINATION_YEAR_KEY]: { category: "other", value: 2015 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 0 },
    });
    const run = evaluate(facts, base.decisions, "3805z-f5-hiring-2015-partial");
    expect(run.value(ezField("0.line.1a_hiring_credit_carryover"))).toBe(3_200);
    expect(run.value("form-540.line.43_credit_amount")).toBe(3_200);
    expect(run.isGap(ezField("1.line.8_hiring_credit_row_b_col_g"))).toBe(true);
    expect(run.reason(ezField("1.line.8_hiring_credit_row_b_col_g"))).toMatch(/2025/);
  });

  it("allows a 2015 hiring credit used in full with $0 on line 8B col. (g)", () => {
    const facts = withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 1_400 },
      [HIRING_ORIGINATION_YEAR_KEY]: { category: "other", value: 2015 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 0 },
    });
    const run = evaluate(facts, base.decisions, "3805z-f5-hiring-2015-full");
    expect(run.value(ezField("0.line.1a_hiring_credit_carryover"))).toBe(1_400);
    expect(run.value(ezField("1.line.8_hiring_credit_row_b_col_g"))).toBe(0);
  });
});

describe("3805z-F8: code 176 on Schedule P (540) Section B2 line 19 behind three FTB 3541 credits", () => {
  it("places code 176 on line 19 after Program 3.0 (239), Soundstage (245), and Program 4.0 (248)", () => {
    const facts = [
      ...withFacts({
        [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 4_000 },
        [HIRING_ORIGINATION_YEAR_KEY]: { category: "other", value: 2016 },
        [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 0 },
      }),
      filmCert("prog30", 7500, 500),
      filmCert("soundstage", 8050, 600),
      filmCert("prog40", 8300, 700),
      row("other", CA_AMT_KEYS.nolCarryover, 15_000),
    ];
    const run = evaluate(facts, base.decisions, "3805z-f8-line-19");
    expect(run.files("schedule-p")).toBe(true);
    expect(
      [16, 17, 18, 19].map((line) => run.value(`schedule-p.3.part3.${line}_credit_code`)),
    ).toEqual(["239", "245", "248", "176"]);
    expect(run.value("schedule-p.3.part3.19_credit_amount_col_a")).toBe(3_200);
    // Tax is 5,167; after 500 + 600 + 700 = 1,800 of film credits, 3,367 remains, covering all 3,200.
    expect(run.value("schedule-p.3.part3.19_credit_used_col_b")).toBe(3_200);
    expect(run.value(ezField("0.line.1a_hiring_credit_carryover"))).toBe(3_200);
    expect(run.value("form-540.line.45_schedule_p_credits")).toBe(5_000);
  });
});

describe("3805z-F10: Schedule P (540) line 20 AMT NOL deduction with an EZ NOL carryover", () => {
  it("requests ca_amt.nol_carryover when Schedule P files with an EZ NOL and subtracts line 20 on line 21", () => {
    // Add two film credits so Schedule P (540) files alongside sarene's EZ NOL and credit.
    const withSchedP = [
      ...withFacts({
        [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 4_000 },
        [HIRING_ORIGINATION_YEAR_KEY]: { category: "other", value: 2016 },
        [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 0 },
      }),
      filmCert("prog30", 7500, 500),
      filmCert("soundstage", 8050, 600),
    ];
    const waiting = evaluate(withSchedP, base.decisions, "3805z-f10-waiting");
    expect(waiting.files("schedule-p")).toBe(true);
    expect(pendingInputs(waiting.result).pendingFacts).toContain(CA_AMT_KEYS.nolCarryover);

    const withAmtNol = [...withSchedP, row("other", CA_AMT_KEYS.nolCarryover, 12_000)];
    const run = evaluate(withAmtNol, base.decisions, "3805z-f10-computed");
    const line19 = run.value("schedule-p.1.line.19_combine_lines_14_through_18") as number;
    expect(run.value("schedule-p.1.line.20_amt_nol_deduction")).toBe(12_000);
    expect(run.value("schedule-p.1.line.21_alternative_minimum_taxable_income")).toBe(
      line19 - 12_000,
    );
  });
});

describe("3805z-F5: the period of a sales or use tax credit carryover (decision 3805z-1)", () => {
  const sales = (extended: boolean | null) =>
    withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 1_400 },
      [HIRING_ORIGINATION_YEAR_KEY]: { category: "other", value: 2016 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 2_600 },
      [SALES_PERIOD_KEY]: extended === null ? null : { category: "other", value: extended },
    });

  it("asks whether a credit limitation extended the period, and waits", () => {
    const run = evaluate(sales(null), base.decisions, "3805z-f5-sales-asks");
    expect(pendingInputs(run.result).pendingFacts).toContain(SALES_PERIOD_KEY);
    expect(run.value(ezField("0.line.1b_sales_use_tax_credit_carryover"))).toBeUndefined();
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
  });

  it("does not ask without a sales or use tax credit carryover", () => {
    const run = evaluate(base.facts, base.decisions, "3805z-f5-sales-not-asked");
    expect(pendingInputs(run.result).pendingFacts).not.toContain(SALES_PERIOD_KEY);
  });

  it("claims none of an expired credit: line 9B column (b) is 0 and nothing carries on", () => {
    const run = evaluate(sales(false), base.decisions, "3805z-f5-sales-expired");
    expect(pendingInputs(run.result).pendingFacts).not.toContain(SALES_PERIOD_KEY);
    expect(run.value(ezField("1.line.9_sales_use_tax_credit_row_b_col_b"))).toBe(0);
    expect(run.value(ezField("1.line.9_sales_use_tax_credit_row_b_col_g"))).toBe(0);
    expect(run.value(ezField("0.line.1b_sales_use_tax_credit_carryover"))).toBe(0);
    expect(run.value(ezField("0.line.1a_hiring_credit_carryover"))).toBe(1_400);
    expect(run.value("form-540.line.43_credit_amount")).toBe(1_400);
  });

  it("does not file for an expired credit alone", () => {
    const facts = withFacts({
      [CA_ENTERPRISE_ZONE_KEYS.hiringCreditCarryover]: { category: "other", value: 0 },
      [CA_ENTERPRISE_ZONE_KEYS.salesTaxCreditCarryover]: { category: "other", value: 2_600 },
      [SALES_PERIOD_KEY]: { category: "other", value: false },
      [CA_ENTERPRISE_ZONE_KEYS.nolCarryovers]: { category: "other", value: [] },
    });
    const run = evaluate(facts, base.decisions, "3805z-f5-sales-expired-alone");
    expect(run.files("form-3805z")).toBe(false);
  });
});
