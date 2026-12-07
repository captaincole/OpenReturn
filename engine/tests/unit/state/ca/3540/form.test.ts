/*
 * FTB 3540 on a whole return: who files, what it asks, Part I from Schedule
 * P (540) Sections A2 and B2 and without it, Part II and Form 540 line 63,
 * Form 540NR, and "no facts, nothing changes" (Schedule S line 2, FTB 3801-CR
 * and FTB 3804-CR are in otherCredits.test.ts). The
 * synthetic alviarin and daigian scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  CA_CREDIT_RECAPTURE_KEYS,
  isCaRepealedCreditCarryoverFactKey,
  makeCaRepealedCreditCarryoverFactKey,
  makeCaRepealedCreditCarryoverOriginFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { alviarinScenario as base } from "../../../../scenarios/synthetic/alviarin/index.js";
import { daigianScenario } from "../../../../scenarios/synthetic/daigian/index.js";
import { ottilieScenario } from "../../../../scenarios/synthetic/ottilie/index.js";
import { padanScenario } from "../../../../scenarios/synthetic/padan/index.js";
import type { Scenario } from "../../../../types.js";

const withDecision = (key: string, value: unknown, scenario: Scenario = base): AIDecisionRow[] => [
  ...scenario.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "t",
  }),
];

const row = (scenario: Scenario, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category: "state_local_tax",
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const RECAPTURE_KEYS: string[] = Object.values(CA_CREDIT_RECAPTURE_KEYS);
const is3540Key = (key: string) =>
  isCaRepealedCreditCarryoverFactKey(key) || RECAPTURE_KEYS.includes(key);

/* The scenario's facts with FTB 3540's replaced. */
function with3540(
  scenario: Scenario,
  carryovers: Array<[string, unknown]>,
  recapture: Array<[string, unknown]> = [],
): TaxFactRow[] {
  return [
    ...scenario.facts.filter((fact) => !is3540Key(fact.key)),
    ...carryovers.map(([code, value]) =>
      row(scenario, makeCaRepealedCreditCarryoverFactKey(code), value),
    ),
    ...recapture.map(([key, value]) => row(scenario, key, value)),
  ];
}

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  scenario: Scenario = base,
) {
  const result = evaluateScenario({
    filing: { id: "form-3540-test", taxYear: scenario.taxYear },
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
  const line = (id: string) => value("form-3540", `0.line.${id}`);
  const form540 = (id: string) => value("form-540", `line.${id}`);
  const missing = result.forms.get("form-3540")?.missingInputs ?? [];
  return { files, field, value, line, form540, missing };
}

const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3540 who files", () => {
  it("files with alviarin's facts, attaches Schedule P (540) and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3540")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("files with a recapture alone, and a Section B2 carryover alone does not attach Schedule P", () => {
    const recapture = evaluate(
      with3540(
        base,
        [],
        [[CA_CREDIT_RECAPTURE_KEYS.environmental, { totalCreditClaimed: 5000, yearsRemaining: 1 }]],
      ),
    );
    expect(recapture.files("form-3540")).toBe(true);
    expect(recapture.line("2b_environmental_recapture_amount_col_c")).toBe(1000);
    expect(recapture.form540("63_other_taxes_credit_recapture")).toBe(1000);
    const run = evaluate(daigianScenario.facts, daigianScenario.decisions, daigianScenario);
    expect(run.files("form-3540")).toBe(true);
    expect(run.files("schedule-p")).toBe(false);
  });

  it("takes no recapture after its period: 360 months or more, or no year of the term left", () => {
    const after = evaluate(
      with3540(
        base,
        [],
        [
          [
            CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing,
            { totalCreditClaimed: 12000, monthsOperated: 400 },
          ],
          [CA_CREDIT_RECAPTURE_KEYS.environmental, { totalCreditClaimed: 5000, yearsRemaining: 0 }],
        ],
      ),
    );
    expect(after.files("form-3540")).toBe(false);
    expect(after.form540("63_other_taxes_credit_recapture")).toBeUndefined();
    const mixed = evaluate(
      with3540(
        base,
        [],
        [
          [CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing, { monthsOperated: 360 }],
          [CA_CREDIT_RECAPTURE_KEYS.environmental, { totalCreditClaimed: 5000, yearsRemaining: 1 }],
        ],
      ),
    );
    expect(mixed.files("form-3540")).toBe(true);
    expect(mixed.missing).toEqual([]);
    expect(mixed.line("2a_fwhc_total_claimed_col_a")).toBeUndefined();
    expect(mixed.line("2a_fwhc_proration_percentage_col_b")).toBeUndefined();
    expect(mixed.line("2a_fwhc_recapture_amount_col_c")).toBeUndefined();
    expect(mixed.form540("63_other_taxes_credit_recapture")).toBe(1000);
  });

  it("attaches Schedule P (540) for a Section C credit (180, 181)", () => {
    const run = evaluate(
      with3540(daigianScenario, [["181", 900]]),
      daigianScenario.decisions,
      daigianScenario,
    );
    expect(run.files("schedule-p")).toBe(true);
    expect(run.line("1a_carryover_used_this_year_col_d")).toBe(900);
  });

  it("does not file with carryovers of 0, without a California return, or when the decision says no", () => {
    expect(
      evaluate(
        with3540(base, [
          ["196", 0],
          ["185", 0.4],
        ]),
      ).files("form-3540"),
    ).toBe(false);
    const no540 = withDecision("decisions.scope.must_file_ca_540", false);
    expect(evaluate(base.facts, no540).files("form-3540")).toBe(false);
    const no = withDecision("decisions.scope.must_file_3540", false);
    expect(evaluate(base.facts, no).files("form-3540")).toBe(false);
  });

  it("asks for a carryover not stated and a recapture with an answer missing; line 64 waits", () => {
    const run = evaluate(
      with3540(
        base,
        [["196", null]],
        [[CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing, { totalCreditClaimed: 9000 }]],
      ),
    );
    expect(run.files("form-3540")).toBe(true);
    expect(run.missing).toEqual([
      makeCaRepealedCreditCarryoverFactKey("196"),
      CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing,
    ]);
    expect(run.line("1a_carryover_used_this_year_col_d")).toBeUndefined();
    expect(run.line("2a_fwhc_recapture_amount_col_c")).toBeUndefined();
    expect(run.form540("64_total_tax")).toBeUndefined();
  });
});

describe("FTB 3540 Part I with Schedule P (540): alviarin", () => {
  const run = evaluate(base.facts);

  it("lists the five credits in the order of use, Section A2 first", () => {
    const codes = ["1a", "1b", "1c", "1d", "1e"].map((each) =>
      run.line(`${each}_credit_code_col_a`),
    );
    expect(codes).toEqual(["240", "203", "189", "196", "185"]);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("240");
    expect(run.value("schedule-p", "2.part3.8_credit_code")).toBe("189");
    expect(run.value("schedule-p", "3.part3.16_credit_code")).toBe("196");
    expect(run.value("schedule-p", "3.part3.17_credit_code")).toBe("185");
  });

  it("stops the Section A2 credits at the tax over TMT and the Section B2 credits at TMT", () => {
    expect(run.value("schedule-p", "1.part3.3_excess_tax_offset_by_credits_col_c")).toBe(11070);
    expect(run.line("1c_carryover_used_this_year_col_d")).toBe(3370);
    expect(run.line("1c_carryover_to_future_years_col_g")).toBe(2630);
    expect(run.value("schedule-p", "2.part3.11_tax_balance_col_c")).toBe(23296);
    expect(run.line("1e_carryover_used_this_year_col_d")).toBe(8296);
    expect(run.line("1e_carryover_to_future_years_col_g")).toBe(3704);
  });

  it("matches Schedule P column (d) in column (g), and the credits taken total Form 540 line 45", () => {
    expect(run.line("1c_carryover_to_future_years_col_g")).toBe(
      run.value("schedule-p", "2.part3.8_credit_carryover_col_d"),
    );
    const used = ["1a", "1b", "1c", "1d", "1e"].map(
      (each) => run.line(`${each}_carryover_used_this_year_col_d`) as number,
    );
    expect(used.reduce((total, each) => total + each, 0)).toBe(
      run.form540("45_schedule_p_credits"),
    );
    expect(run.form540("43_credit_amount")).toBeUndefined();
    expect(run.form540("48_tax_after_credits")).toBe(0);
  });

  it("adds both recaptures to Form 540 line 63 and line 64", () => {
    expect(run.line("2a_fwhc_recapture_amount_col_c")).toBe(13500);
    expect(run.line("2b_environmental_recapture_amount_col_c")).toBe(8000);
    expect(run.form540("63_other_taxes_credit_recapture")).toBe(21500);
    expect(run.form540("64_total_tax")).toBe(21500);
  });

  it("fills line 9 with a fourth Section A2 credit and reports a gap on a fifth", () => {
    const four = evaluate(
      with3540(base, [
        ["240", 3200],
        ["203", 4500],
        ["189", 6000],
        ["161", 300],
      ]),
    );
    expect(four.value("schedule-p", "2.part3.9_credit_code")).toBe("161");
    expect(typeof four.form540("45_schedule_p_credits")).toBe("number");

    const five = evaluate(
      with3540(base, [
        ["240", 3200],
        ["203", 4500],
        ["189", 6000],
        ["161", 300],
        ["175", 200],
      ]),
    );
    expect(reasonOf(five.field("form-3540", "0.line.1a_carryover_used_this_year_col_d"))).toContain(
      "lines 6 to 9",
    );
    expect(five.form540("45_schedule_p_credits")).toBeUndefined();
  });

  it("is a gap for a Section A2 credit when the decision says Schedule P does not file", () => {
    const noP = withDecision("decisions.scope.must_file_schedule_p", false);
    const gap = evaluate(base.facts, noP).field(
      "form-3540",
      "0.line.1a_carryover_used_this_year_col_d",
    );
    expect(reasonOf(gap)).toContain("Schedule P (540) does not file");
  });
});

describe("FTB 3540 Part I without Schedule P (540): daigian", () => {
  const run = evaluate(daigianScenario.facts, daigianScenario.decisions, daigianScenario);

  it("takes each credit up to the tax left, and Form 540 lines 43 and 44 hold them", () => {
    expect(run.line("1a_carryover_used_this_year_col_d")).toBe(2600);
    expect(run.line("1b_carryover_used_this_year_col_d")).toBe(2084);
    expect(run.line("1b_carryover_to_future_years_col_g")).toBe(2016);
    expect(run.form540("43_credit_code")).toBe("196");
    expect(run.form540("43_credit_amount")).toBe(2600);
    expect(run.form540("44_credit_code")).toBe("185");
    expect(run.form540("44_credit_amount")).toBe(2084);
    expect(run.form540("45_schedule_p_credits")).toBeUndefined();
    expect(run.form540("48_tax_after_credits")).toBe(0);
  });

  it("leaves lines 1c to 1e and Part II blank", () => {
    expect(run.line("1c_credit_code_col_a")).toBeUndefined();
    expect(run.line("1c_carryover_to_future_years_col_g")).toBeUndefined();
    expect(run.line("2a_fwhc_recapture_amount_col_c")).toBeUndefined();
    expect(run.form540("63_other_taxes_credit_recapture")).toBeUndefined();
  });
});

describe("FTB 3540 next to the other California credit forms", () => {
  it("comes after FTB 3547's credit in Section A2 (padan)", () => {
    const facts = with3540(padanScenario, [["203", 2000]]);
    const run = evaluate(facts, padanScenario.decisions, padanScenario);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("204");
    expect(run.value("schedule-p", "2.part3.7_credit_code")).toBe("203");
    expect(run.value("schedule-p", "2.part3.7_credit_used_col_b")).toBe(0);
    expect(run.line("1a_carryover_to_future_years_col_g")).toBe(2000);
    // A credit of 0 is not taken: line 43 holds FTB 3547's credit alone.
    expect(run.form540("43_credit_code")).toBe("204");
    expect(run.form540("44_credit_code")).toBeUndefined();
  });

  it("orders two FTB 3540 credits after FTB 3547's, the shorter carryover limit first", () => {
    const facts = [
      ...with3540(padanScenario, [
        ["203", 2000],
        ["224", 100],
      ]),
      // Code 224 expired after TY 2023 unless extended by prior limitation years (3540-F5).
      row(padanScenario, makeCaRepealedCreditCarryoverOriginFactKey("224"), {
        extendedThroughYear: 2026,
      }),
    ];
    const run = evaluate(facts, padanScenario.decisions, padanScenario);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("204");
    expect(run.value("schedule-p", "2.part3.7_credit_code")).toBe("224");
    expect(run.value("schedule-p", "2.part3.8_credit_code")).toBe("203");
    expect(run.line("1a_credit_code_col_a")).toBe("224");
  });

  it("is a gap on Form 540NR lines 58 to 60 and line 73", () => {
    const decisions = [
      ...withDecision("decisions.scope.must_file_ca_540", false, daigianScenario),
      decisionRow({
        userId: daigianScenario.userId,
        taxYear: daigianScenario.taxYear,
        key: "decisions.scope.must_file_540nr",
        decision: true,
        rationale: "t",
      }),
    ];
    const nonresident = decisions.filter(
      (each) => each.decisionKey !== "decisions.scope.ca_residency",
    );
    const run = evaluate(daigianScenario.facts, nonresident, daigianScenario);
    expect(run.files("form-540nr")).toBe(true);
    expect(run.files("form-3540")).toBe(true);
    expect(reasonOf(run.field("form-540nr", "2.line.58_credit_amount"))).toContain("FTB 3540");
    expect(reasonOf(run.field("form-540nr", "2.line.73_other_taxes_credit_recapture"))).toContain(
      "FTB 3540",
    );
  });
});

describe("FTB 3540 with no facts, nothing changes", () => {
  it("does not file and leaves Form 540 lines 43 to 48 and 63 as they were", () => {
    for (const scenario of [padanScenario, ottilieScenario]) {
      const run = evaluate(scenario.facts, scenario.decisions, scenario);
      expect(run.files("form-3540")).toBe(false);
      const expected =
        scenario.forms.find((form) => form.formId === "form-540")?.expected.engineFields ?? {};
      for (const id of [
        "43_credit_amount",
        "47_total_credits",
        "48_tax_after_credits",
        "63_other_taxes_credit_recapture",
      ]) {
        expect(run.form540(id)).toBe(expected[`form-540.line.${id}`]);
      }
    }
  });
});
