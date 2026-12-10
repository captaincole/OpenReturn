/*
 * Law-audit regression and locking tests for FTB 3540 (Class 1 findings):
 * - 3540-F1: Schedule P filing exception (must_file_3540 = false) keeps Part I credits
 * - 3540-F2: locking test for namesOnCaliforniaReturn on RDP joint returns
 * - 3540-F3: the limit on a carryover from a disregarded SMLLC (R&TC § 17039(g)(2)): the stated tax on the LLC's income
 * - 3540-F5: finite carryover expiration (the limitation answer) and the last year's column (g) (codes 240, 224, 218, 203)
 * - 3540-F6: Form 540 line 63 waits when an FTB 3540 Part II recapture waits
 */

import { describe, expect, it } from "vitest";
import {
  CA_CREDIT_LIMITATION_KEYS,
  CA_CREDIT_RECAPTURE_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  isCaRepealedCreditCarryoverFactKey,
  makeCaRepealedCreditCarryoverFactKey,
  makeCaRepealedCreditCarryoverOriginFactKey,
  makeCaRepealedCreditDisregardedEntityFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import type { Form540FilingInfo } from "../../../../../src/state/ca/540/filingInfo.js";
import type { Form540Form } from "../../../../../src/state/ca/540/form540Binding.js";
import { line63OtherTaxesCreditRecapture } from "../../../../../src/state/ca/540/otherTaxes.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { alviarinScenario as alviarin } from "../../../../scenarios/synthetic/alviarin/index.js";
import { annouraScenario as annoura } from "../../../../scenarios/synthetic/annoura/index.js";
import { daigianScenario as daigian } from "../../../../scenarios/synthetic/daigian/index.js";
import { kairenScenario as kairen } from "../../../../scenarios/synthetic/kairen/index.js";
import type { Scenario } from "../../../../types.js";

const withDecision = (key: string, value: unknown, scenario: Scenario): AIDecisionRow[] => [
  ...scenario.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "law audit test",
  }),
];

const factRow = (
  scenario: Scenario,
  key: string,
  value: unknown,
  category = "state_local_tax",
): TaxFactRow => ({
  id: `f-${key}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category,
  key,
  value,
  sourceNote: "law audit test",
  createdAt: "2026-12-07T00:00:00Z",
});

const RECAPTURE_KEYS: string[] = Object.values(CA_CREDIT_RECAPTURE_KEYS);
const is3540Key = (key: string) =>
  isCaRepealedCreditCarryoverFactKey(key) ||
  key.startsWith("ca_repealed_credit.") ||
  RECAPTURE_KEYS.includes(key);

function replace3540(
  scenario: Scenario,
  carryovers: Array<[string, unknown]>,
  extraFacts: TaxFactRow[] = [],
): TaxFactRow[] {
  return [
    ...scenario.facts.filter((fact) => !is3540Key(fact.key)),
    ...carryovers.map(([code, value]) =>
      factRow(scenario, makeCaRepealedCreditCarryoverFactKey(code), value),
    ),
    ...extraFacts,
  ];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[], scenario: Scenario) {
  const result = evaluateScenario({
    filing: { id: "form-3540-law-audit", taxYear: scenario.taxYear },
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
  const gapReason = (formId: string, id: string) => {
    const found = field(formId, id);
    return found !== undefined && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, gapReason, missing };
}

describe("3540-F1: Schedule P filing exception keeps Part I repealed credit carryovers", () => {
  it("keeps all five Part I credits on Schedule P and Form 540 when must_file_3540 = false (alviarin)", () => {
    const no3540 = withDecision("decisions.scope.must_file_3540", false, alviarin);
    const run = evaluate(alviarin.facts, no3540, alviarin);
    expect(run.files("form-3540")).toBe(false);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("240");
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(3200);
    expect(run.value("schedule-p", "2.part3.7_credit_code")).toBe("203");
    expect(run.value("schedule-p", "2.part3.7_credit_used_col_b")).toBe(4500);
    expect(run.value("schedule-p", "2.part3.8_credit_code")).toBe("189");
    expect(run.value("schedule-p", "2.part3.8_credit_used_col_b")).toBe(3370);
    expect(run.value("schedule-p", "3.part3.16_credit_code")).toBe("196");
    expect(run.value("schedule-p", "3.part3.16_credit_used_col_b")).toBe(15000);
    expect(run.value("schedule-p", "3.part3.17_credit_code")).toBe("185");
    expect(run.value("schedule-p", "3.part3.17_credit_used_col_b")).toBe(8296);
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(34366);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
    // Part II recaptures still require FTB 3540.
    expect(run.value("form-540", "line.63_other_taxes_credit_recapture")).toBeUndefined();
  });

  it("reports a single repealed credit on Form 540 line 43 when must_file_3540 = false and Schedule P files", () => {
    const facts = replace3540(alviarin, [["240", 3000]]);
    const no3540 = withDecision("decisions.scope.must_file_3540", false, alviarin);
    const run = evaluate(facts, no3540, alviarin);
    expect(run.files("form-3540")).toBe(false);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("240");
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(3000);
    expect(run.value("form-540", "line.43_credit_code")).toBe("240");
    expect(run.value("form-540", "line.43_credit_amount")).toBe(3000);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(34366 - 3000);
  });

  it("keeps Schedule P Section C solar energy credits against AMT when must_file_3540 = false (kairen)", () => {
    const no3540 = withDecision("decisions.scope.must_file_3540", false, kairen);
    const run = evaluate(kairen.facts, no3540, kairen);
    expect(run.files("form-3540")).toBe(false);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.value("schedule-p", "3.part3.16_credit_used_col_b")).toBe(73);
    expect(run.value("schedule-p", "3.part3.23_solar_energy_carryover_credit_used_col_b")).toBe(
      2400,
    );
    expect(run.value("schedule-p", "3.part3.24_commercial_solar_carryover_credit_used_col_b")).toBe(
      1727,
    );
    expect(run.value("schedule-p", "3.part3.25_adjusted_amt_col_c")).toBe(3004);
    expect(run.value("form-540", "line.44_credit_code")).toBe("181");
    expect(run.value("form-540", "line.44_credit_amount")).toBe(73);
    expect(run.value("form-540", "line.61_alternative_minimum_tax")).toBe(3004);
  });

  it("reports unstated carryover keys in schedule-p missingInputs when Schedule P files without FTB 3540", () => {
    const facts = replace3540(alviarin, [["240", null]]);
    const no3540 = withDecision("decisions.scope.must_file_3540", false, alviarin);
    const run = evaluate(facts, no3540, alviarin);
    expect(run.files("form-3540")).toBe(false);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing("form-3540")).toEqual([]);
    expect(run.missing("schedule-p")).toContain(makeCaRepealedCreditCarryoverFactKey("240"));
  });

  it("takes no Part I credits when neither FTB 3540 nor Schedule P files (daigian)", () => {
    const no3540 = withDecision("decisions.scope.must_file_3540", false, daigian);
    const run = evaluate(daigian.facts, no3540, daigian);
    expect(run.files("form-3540")).toBe(false);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
    expect(run.gapReason("form-540", "line.43_credit_amount")).toContain("No ingestion path");
  });
});

describe("3540-F2: locking test for RDP California joint header name", () => {
  it("prints both RDP partners on 0.header.name_on_return using namesOnCaliforniaReturn", () => {
    const facts = [
      ...annoura.facts,
      factRow(annoura, makeCaRepealedCreditCarryoverFactKey("196"), 500),
    ];
    const run = evaluate(facts, annoura.decisions, annoura);
    expect(run.files("form-3540")).toBe(true);
    expect(run.value("form-3540", "0.header.name_on_return")).toBe(
      "Annoura Selwyn & Alliandre Tremaine",
    );
  });
});

describe("3540-F3: the limit on a carryover from a disregarded SMLLC (ca-rtc-2025::sec::s17039::g-2)", () => {
  const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
  const llcTax = (...taxes: number[]) =>
    factRow(
      daigian,
      LLC_KEY,
      taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
    );
  const llcRun = (code: string, amount: number, ...extra: TaxFactRow[]) =>
    evaluate(
      replace3540(
        daigian,
        [[code, amount]],
        [factRow(daigian, makeCaRepealedCreditDisregardedEntityFactKey(code), true), ...extra],
      ),
      daigian.decisions,
      daigian,
    );
  const USED = "0.line.1a_carryover_used_this_year_col_d";
  const CARRIED = "0.line.1a_carryover_to_future_years_col_g";

  it("waits for the tax on the LLC's income and asks for it", () => {
    const run = llcRun("241", 4000);
    expect(run.files("form-3540")).toBe(true);
    expect(run.missing("form-3540")).toEqual([LLC_KEY]);
    expect(run.gapReason("form-3540", USED)).toBeUndefined();
    expect(run.value("form-3540", USED)).toBeUndefined();
  });

  it("uses only the tax on the LLC's income when it is below the carryover; the rest carries", () => {
    const run = llcRun("241", 4000, llcTax(1500));
    expect(run.missing("form-3540")).toEqual([]);
    expect(run.value("form-3540", USED)).toBe(1500);
    expect(run.value("form-3540", CARRIED)).toBe(2500);
  });

  it("uses the whole carryover when the tax on the LLC's income is above it", () => {
    const run = llcRun("241", 4000, llcTax(9000));
    expect(run.value("form-3540", USED)).toBe(4000);
    expect(run.value("form-3540", CARRIED)).toBe(0);
  });

  it("a Section B2 credit without Schedule P (540): Form 540 line 43 takes the limit", () => {
    const run = llcRun("196", 2000, llcTax(500));
    expect(run.value("form-3540", USED)).toBe(500);
    expect(run.value("form-540", "line.43_credit_amount")).toBe(500);
  });

  it("a solar energy carryover through an LLC is a gap: its AMT part has no rule", () => {
    const run = llcRun("181", 2000, llcTax(500));
    expect(run.gapReason("form-3540", USED)).toContain("Section C");
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = llcRun("241", 4000, llcTax(1500, 700));
    expect(run.gapReason("form-3540", USED)).toContain("more than one disregarded");
  });

  it("does not guard when the disregarded-entity flag is false or absent", () => {
    const facts = replace3540(
      daigian,
      [["196", 2000]],
      [factRow(daigian, makeCaRepealedCreditDisregardedEntityFactKey("196"), false)],
    );
    const run = evaluate(facts, daigian.decisions, daigian);
    expect(run.value("form-3540", "0.line.1a_carryover_used_this_year_col_d")).toBe(2000);
    expect(run.value("form-540", "line.43_credit_amount")).toBe(2000);
  });
});

describe("3540-F5: finite carryover expiration and the last year's column (g)", () => {
  const origin = (code: string, value: unknown) =>
    factRow(alviarin, makeCaRepealedCreditCarryoverOriginFactKey(code), value);
  const denied = (value: boolean) =>
    factRow(alviarin, CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn, value, "other");
  const run3540 = (carryovers: Array<[string, unknown]>, extra: TaxFactRow[] = []) =>
    evaluate(replace3540(alviarin, carryovers, extra), alviarin.decisions, alviarin);

  it("Code 240 in its last year: column (g) and Schedule P column (d) print the unused part (decision 3540-1)", () => {
    // Alviarin has $11,070 Section A2 room (tax over TMT). $12,000 of Code 240 uses $11,070 and leaves $930 unused.
    const partial = run3540([["240", 12000]]);
    expect(partial.value("form-3540", "0.line.1a_carryover_from_prior_years_col_c")).toBe(12000);
    expect(partial.value("form-3540", "0.line.1a_carryover_used_this_year_col_d")).toBe(11070);
    expect(partial.value("form-3540", "0.line.1a_carryover_to_future_years_col_g")).toBe(930);
    expect(partial.value("schedule-p", "2.part3.6_credit_carryover_col_d")).toBe(930);
    expect(partial.value("form-540", "line.43_credit_amount")).toBe(11070);
    expect(partial.missing("form-3540")).toEqual([]);
  });

  it("Code 224 past its seven years waits for the limitation answer", () => {
    const run = run3540([["224", 1500]]);
    expect(run.files("form-3540")).toBe(true);
    expect(run.missing("form-3540")).toEqual([CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn]);
    expect(run.value("form-3540", "0.line.1a_carryover_from_prior_years_col_c")).toBeUndefined();
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
    expect(run.gapReason("form-540", "line.43_credit_amount")).toBeUndefined();
  });

  it("Code 224 with no limitation: expired, off Part I; the other credit stays", () => {
    const run = run3540(
      [
        ["224", 1500],
        ["196", 2000],
      ],
      [denied(false)],
    );
    expect(run.missing("form-3540")).toEqual([]);
    expect(run.value("form-3540", "0.line.1a_credit_code_col_a")).toBe("196");
    expect(run.value("form-3540", "0.line.1b_credit_code_col_a")).toBeUndefined();
    expect(run.value("form-540", "line.43_credit_amount")).toBe(2000);

    const alone = run3540([["224", 1500]], [denied(false)]);
    expect(alone.files("form-3540")).toBe(false);
  });

  it("Code 224 after a limitation: asks the extended last year, then uses it", () => {
    const asks = run3540([["224", 1500]], [denied(true)]);
    expect(asks.missing("form-3540")).toEqual([makeCaRepealedCreditCarryoverOriginFactKey("224")]);
    expect(asks.value("form-540", "line.43_credit_amount")).toBeUndefined();

    const extended = run3540(
      [["224", 1500]],
      [denied(true), origin("224", { extendedThroughYear: 2026 })],
    );
    expect(extended.value("form-3540", "0.line.1a_carryover_used_this_year_col_d")).toBe(1500);
    expect(extended.value("form-540", "line.43_credit_amount")).toBe(1500);

    const ended = run3540(
      [
        ["224", 1500],
        ["196", 2000],
      ],
      [origin("224", { extendedThroughYear: 2024 })],
    );
    expect(ended.missing("form-3540")).toEqual([]);
    expect(ended.value("form-3540", "0.line.1a_credit_code_col_a")).toBe("196");
  });

  it("pre-2014 Code 218 and pre-2010 Code 203 wait, and are expired with no limitation", () => {
    for (const [code, year] of [
      ["218", 2013],
      ["203", 2009],
    ] as const) {
      const waits = run3540([[code, 1000]], [origin(code, { originationYear: year })]);
      expect(waits.missing("form-3540")).toEqual([CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn]);
      expect(waits.value("form-3540", "0.line.1a_carryover_used_this_year_col_d")).toBeUndefined();
      const expired = run3540(
        [
          [code, 1000],
          ["196", 2000],
        ],
        [origin(code, { originationYear: year }), denied(false)],
      );
      expect(expired.value("form-3540", "0.line.1a_credit_code_col_a")).toBe("196");
      expect(expired.value("form-540", "line.43_credit_amount")).toBe(2000);
    }
  });

  it("2014 Code 218 and 2010 Code 203 in their last year: column (g) prints the unused part", () => {
    for (const [code, year] of [
      ["218", 2014],
      ["203", 2010],
    ] as const) {
      const run = run3540([[code, 12000]], [origin(code, { originationYear: year })]);
      expect(run.value("form-3540", "0.line.1a_carryover_used_this_year_col_d")).toBe(11070);
      expect(run.value("form-3540", "0.line.1a_carryover_to_future_years_col_g")).toBe(930);
      expect(run.missing("form-3540")).toEqual([]);
    }
  });
});

describe("3540-F6: Form 540 line 63 waits when an FTB 3540 Part II recapture waits", () => {
  it("waits on Form 540 line 63 when line 2a is complete and line 2b is incomplete", () => {
    const facts = replace3540(
      alviarin,
      [],
      [
        factRow(alviarin, CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing, {
          totalCreditClaimed: 45000,
          monthsOperated: 252,
        }),
        factRow(alviarin, CA_CREDIT_RECAPTURE_KEYS.environmental, {
          totalCreditClaimed: 20000,
        }),
      ],
    );
    const run = evaluate(facts, alviarin.decisions, alviarin);
    expect(run.value("form-3540", "0.line.2a_fwhc_recapture_amount_col_c")).toBe(13500);
    expect(
      run.value("form-3540", "0.line.2b_environmental_recapture_amount_col_c"),
    ).toBeUndefined();
    expect(run.value("form-540", "line.63_other_taxes_credit_recapture")).toBeUndefined();
    expect(run.value("form-540", "line.64_total_tax")).toBeUndefined();
  });

  it("waits on Form 540 line 63 when an FTB 3540 recapture waits alongside another populated line 63 item", () => {
    const facts = replace3540(
      alviarin,
      [],
      [
        factRow(alviarin, CA_NEW_EMPLOYMENT_KEYS.recapture, 400, "other"),
        factRow(alviarin, CA_CREDIT_RECAPTURE_KEYS.environmental, {
          totalCreditClaimed: 20000,
        }),
      ],
    );
    const run = evaluate(facts, alviarin.decisions, alviarin);
    expect(run.value("form-3554", "0.line.27_credit_recapture")).toBe(400);
    expect(run.value("form-540", "line.63_other_taxes_credit_recapture")).toBeUndefined();
    expect(run.value("form-540", "line.64_total_tax")).toBeUndefined();
  });

  it("preserves gap precedence from another line 63 part while FTB 3540 recapture waits", () => {
    const form = {
      "form-3540.0.line.2a_fwhc_recapture_amount_col_c": 13500,
    } as unknown as Form540Form;
    const info = {
      mustFile: { "form-3540": { value: true }, "form-3805p": { value: true } },
      environmentalCreditRecapture: { totalCreditClaimed: 20000, yearsRemaining: undefined },
      // An FTB 3805P Part I gap takes precedence over a waiting FTB 3540 recapture.
      earlyDistributionPart: { status: "gap", reason: "two spouses need two forms" },
    } as unknown as Form540FilingInfo;
    const result = line63OtherTaxesCreditRecapture(form, info);
    expect(result).toMatchObject({ unsupported: true, reason: "two spouses need two forms" });
  });
});
