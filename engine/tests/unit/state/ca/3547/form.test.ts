/*
 * FTB 3547 on a whole return: who files, what it asks, line 7a from Schedule
 * P (540) Section A2, line 8, the gaps, the Schedule CA (540) column C
 * amounts, Form 540 line 43 and Schedule S line 2, and "no facts, nothing
 * changes". The synthetic padan scenario is the base; jori is the second.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AG_TRANSPORT_KEYS,
  CA_DISABLED_ACCESS_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  CA_FILING_STATUS_KEY,
  CA_HOMELESS_HIRING_KEYS,
  SPOUSE_KEYS,
  isCaAgTransportPassThroughFactKey,
  makeCaAgTransportPassThroughFactKey,
  makeCaFilmCreditFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type CaAgTransportCostsFactValue,
  type CaAgTransportPassThroughFactValue,
  type CaFilmCreditFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { domonScenario } from "../../../../scenarios/synthetic/domon/index.js";
import { joriScenario } from "../../../../scenarios/synthetic/jori/index.js";
import { kirunaScenario } from "../../../../scenarios/synthetic/kiruna/index.js";
import { lyrelleScenario } from "../../../../scenarios/synthetic/lyrelle/index.js";
import { padanScenario as base } from "../../../../scenarios/synthetic/padan/index.js";
import { shemerinScenario } from "../../../../scenarios/synthetic/shemerin/index.js";
import type { Scenario } from "../../../../types.js";

const decision = (scenario: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "t",
  });

const withDecision = (key: string, value: unknown, scenario: Scenario = base) => [
  ...scenario.decisions.filter((each) => each.decisionKey !== key),
  decision(scenario, key, value),
];

const row = (scenario: Scenario, category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const isAgKey = (key: string) =>
  key === CA_AG_TRANSPORT_KEYS.costs ||
  key === CA_AG_TRANSPORT_KEYS.carryover ||
  key === CA_AG_TRANSPORT_KEYS.carryoverDisregardedSmllc ||
  isCaAgTransportPassThroughFactKey(key);
const withoutAg = (facts: TaxFactRow[]) => facts.filter((fact) => !isAgKey(fact.key));

const K1 = { entityName: "Tulare Basin Growers Co-op LP", entityId: "202210552817" };

/* The scenario's facts with FTB 3547's replaced; null leaves a key unstated. */
function withAg(opts: {
  scenario?: Scenario;
  costs?: Partial<CaAgTransportCostsFactValue> | null;
  carryover?: number | null;
  rows?: Array<[string, Partial<CaAgTransportPassThroughFactValue>]>;
}): TaxFactRow[] {
  const scenario = opts.scenario ?? base;
  const facts = withoutAg(scenario.facts);
  if (opts.costs !== null) {
    const costs = opts.costs ?? { method: "actual", actualCosts: 0, deductedOn: "not_deducted" };
    facts.push(row(scenario, "self_employment", CA_AG_TRANSPORT_KEYS.costs, costs));
  }
  for (const [slug, value] of opts.rows ?? []) {
    const key = makeCaAgTransportPassThroughFactKey(slug);
    facts.push(row(scenario, "state_local_tax", key, value));
  }
  if (opts.carryover !== null) {
    facts.push(row(scenario, "other", CA_AG_TRANSPORT_KEYS.carryover, opts.carryover ?? 0));
  }
  return facts;
}

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  scenario: Scenario = base,
) {
  const result = evaluateScenario({
    filing: { id: "form-3547-test", taxYear: scenario.taxYear },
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
  const line = (id: string) => value("form-3547", `0.line.${id}`);
  const form540 = (id: string) => value("form-540", `line.${id}`);
  const missing = result.forms.get("form-3547")?.missingInputs ?? [];
  return { files, field, value, line, form540, missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const isBlockingGap = (result: unknown) =>
  isGap(result) && (result as { assumedNone?: boolean } | undefined)?.assumedNone !== true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3547 who files", () => {
  it("files with padan's facts, attaches Schedule P (540) and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3547")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("files with costs alone, a K-1 credit alone, or a carryover alone", () => {
    const costs = evaluate(
      withAg({
        costs: {
          method: "mileage",
          miles: 1000,
          deductedOn: "not_deducted",
          hasDoneeCertificate: true,
        },
      }),
    );
    expect(costs.files("form-3547")).toBe(true);
    expect([
      costs.line("1_eligible_transportation_costs"),
      costs.line("2_current_year_credit"),
    ]).toEqual([140, 70]);
    const k1 = evaluate(withAg({ rows: [["co-op", { ...K1, credit: 300 }]] }));
    expect(k1.files("form-3547")).toBe(true);
    expect(k1.line("3_pass_through_credit_k1")).toBe(300);
    const carry = evaluate(withAg({ carryover: 800 }));
    expect(carry.files("form-3547")).toBe(true);
    expect(carry.line("6_total_available_credit")).toBe(800);
  });

  it("does not file with costs of 0, a K-1 credit of 0 and no carryover", () => {
    const run = evaluate(withAg({ rows: [["zero", { ...K1, credit: 0 }]] }));
    expect(run.files("form-3547")).toBe(false);
    expect(run.missing).toEqual([]);
  });

  it("does not file without a California return, or when the decision says no", () => {
    const no540 = withDecision("decisions.scope.must_file_ca_540", false);
    expect(evaluate(base.facts, no540).files("form-3547")).toBe(false);
    const no = withDecision("decisions.scope.must_file_3547", false);
    expect(evaluate(base.facts, no).files("form-3547")).toBe(false);
  });

  it("asks for the costs and the carryover when not stated, and for a row that is not complete", () => {
    const run = evaluate(
      withAg({ costs: null, carryover: null, rows: [["partial", { entityName: "Half Done LP" }]] }),
    );
    expect(run.files("form-3547")).toBe(true);
    expect(run.missing).toEqual([
      CA_AG_TRANSPORT_KEYS.costs,
      makeCaAgTransportPassThroughFactKey("partial"),
      CA_AG_TRANSPORT_KEYS.carryover,
    ]);
    expect(run.line("6_total_available_credit")).toBeUndefined();
    expect(run.line("7a_credit_claimed")).toBeUndefined();
    expect(run.line("8_credit_carryover_future_years")).toBeUndefined();
  });

  it("asks for the costs while the method's amount or where they were deducted is missing", () => {
    for (const costs of [
      { method: "mileage", deductedOn: "schedule_c" },
      { method: "actual", miles: 500, deductedOn: "schedule_c" },
      { method: "actual", actualCosts: 500 },
    ] as Array<Partial<CaAgTransportCostsFactValue>>) {
      const run = evaluate(withAg({ costs, carryover: 100 }));
      expect(run.files("form-3547")).toBe(true);
      expect(run.missing).toContain(CA_AG_TRANSPORT_KEYS.costs);
    }
  });
});

describe("FTB 3547 line 7a and Schedule P (540) Section A2", () => {
  it("padan: the credit stops at the tax over TMT and the rest carries on line 8", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-p", "1.part3.3_excess_tax_offset_by_credits_col_c")).toBe(5372);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("204");
    expect(run.value("schedule-p", "2.part3.6_credit_amount_col_a")).toBe(10850);
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(5372);
    expect(run.value("schedule-p", "2.part3.6_tax_balance_col_c")).toBe(0);
    expect(run.value("schedule-p", "2.part3.6_credit_carryover_col_d")).toBe(5478);
    expect(run.line("7a_credit_claimed")).toBe(5372);
    expect(run.line("7b_total_credit_assigned")).toBe(0);
    expect(run.line("7c_credit_elected_refundable")).toBe(0);
    expect(run.line("8_credit_carryover_future_years")).toBe(5478);
    expect(run.form540("43_credit_amount")).toBe(5372);
    expect(run.form540("48_tax_after_credits")).toBe(3019);
  });

  it("jori: the whole credit is used and nothing carries", () => {
    const run = evaluate(joriScenario.facts, joriScenario.decisions, joriScenario);
    expect(run.line("6_total_available_credit")).toBe(648);
    expect(run.line("7a_credit_claimed")).toBe(648);
    expect(run.line("8_credit_carryover_future_years")).toBe(0);
    expect(run.value("schedule-p", "2.part3.6_credit_carryover_col_d")).toBe(0);
  });

  it("a line 6 of 0 claims 0 and carries 0", () => {
    const decisions = withDecision("decisions.scope.must_file_3547", true);
    const run = evaluate(withAg({}), decisions);
    expect(run.line("6_total_available_credit")).toBe(0);
    expect(run.line("7a_credit_claimed")).toBe(0);
    expect(run.line("8_credit_carryover_future_years")).toBe(0);
  });

  it("takes the Section A2 line after the LAMBRA credit (shemerin)", () => {
    const costs = {
      method: "actual",
      actualCosts: 2000,
      deductedOn: "not_deducted",
      hasDoneeCertificate: true,
    } as const;
    const facts = withAg({ scenario: shemerinScenario, costs });
    const run = evaluate(facts, shemerinScenario.decisions, shemerinScenario);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("198");
    expect(run.value("schedule-p", "2.part3.7_credit_code")).toBe("204");
    expect(run.value("schedule-p", "2.part3.7_credit_amount_col_a")).toBe(1000);
    expect(run.line("7a_credit_claimed")).toBe(
      run.value("schedule-p", "2.part3.7_credit_used_col_b"),
    );
  });

  it("takes the Section A2 line after FTB 3541's two credits (lyrelle)", () => {
    const costs = {
      method: "actual",
      actualCosts: 2000,
      deductedOn: "not_deducted",
      hasDoneeCertificate: true,
    } as const;
    const facts = withAg({ scenario: lyrelleScenario, costs });
    const run = evaluate(facts, lyrelleScenario.decisions, lyrelleScenario);
    expect(run.value("schedule-p", "2.part3.8_credit_code")).toBe("204");
    expect(run.line("7a_credit_claimed")).toBe(
      run.value("schedule-p", "2.part3.8_credit_used_col_b"),
    );
  });
});

describe("FTB 3547 gaps", () => {
  it("an explicit decision that Schedule P (540) does not file makes line 7a a gap", () => {
    const decisions = withDecision("decisions.scope.must_file_schedule_p", false);
    const run = evaluate(base.facts, decisions);
    expect(reasonOf(run.field("form-3547", "0.line.7a_credit_claimed"))).toContain(
      "Schedule P (540) does not file",
    );
  });
});

describe("Schedule CA (540) column C: the deduction for the same costs", () => {
  it("padan: line 3 takes line 2 (Schedule C) and line 5 takes line 3 (the K-1)", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(7400);
    expect(run.value("schedule-ca", "0.line.b5_additions")).toBe(1150);
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBeUndefined();
    expect(run.form540("16_ca_adjustments_additions")).toBe(8550);
  });

  it("jori: line 6 takes line 2 (Schedule F)", () => {
    const run = evaluate(joriScenario.facts, joriScenario.decisions, joriScenario);
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBe(648);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
  });

  it("costs that were not deducted change no Schedule CA line", () => {
    const costs = {
      method: "actual",
      actualCosts: 14800,
      deductedOn: "not_deducted",
      hasDoneeCertificate: true,
    } as const;
    const run = evaluate(withAg({ costs, carryover: 0 }));
    expect(run.line("2_current_year_credit")).toBe(7400);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(run.form540("16_ca_adjustments_additions")).toBe(0);
  });

  it("a K-1 credit on a return that files FTB 3801 makes line 5 column C a gap (kiruna)", () => {
    const rows: Array<[string, Partial<CaAgTransportPassThroughFactValue>]> = [
      ["co-op", { ...K1, credit: 300 }],
    ];
    const facts = withAg({ scenario: kirunaScenario, rows });
    const run = evaluate(facts, kirunaScenario.decisions, kirunaScenario);
    expect(run.files("form-3801")).toBe(true);
    expect(reasonOf(run.field("schedule-ca", "0.line.b5_additions"))).toContain("FTB 3801");
  });
});

describe("Schedule S line 2 leaves the credit out (domon)", () => {
  it("is Form 540 line 35 less the credit taken", () => {
    const before = evaluate(domonScenario.facts, domonScenario.decisions, domonScenario);
    const costs = {
      method: "actual",
      actualCosts: 2000,
      deductedOn: "not_deducted",
      hasDoneeCertificate: true,
    } as const;
    const facts = withAg({ scenario: domonScenario, costs });
    const after = evaluate(facts, domonScenario.decisions, domonScenario);
    const used = after.line("7a_credit_claimed") as number;
    expect(used).toBe(1000);
    const line2 = (run: typeof before) =>
      run.value("schedule-s", "0.line.2_california_tax_liability") as number;
    expect(line2(after)).toBe(line2(before) - used);
  });

  it("jori: line 2 is Form 540 line 35 less line 7a, and line 6 follows it", () => {
    const run = evaluate(joriScenario.facts, joriScenario.decisions, joriScenario);
    expect(run.form540("35_total_tax_after_credits")).toBe(6619);
    expect(run.line("7a_credit_claimed")).toBe(648);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(5971);
    expect(run.value("schedule-s", "0.line.6_california_tax_on_double_taxed_income")).toBe(1022);
    expect(run.form540("44_credit_amount")).toBe(860);
  });
});

describe("FTB 3547: no facts, nothing changes", () => {
  it("without FTB 3547's facts the form does not file and padan's return has no credit", () => {
    const run = evaluate(withoutAg(base.facts));
    expect(run.files("form-3547")).toBe(false);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b5_additions")).toBeUndefined();
    expect(run.form540("16_ca_adjustments_additions")).toBe(0);
    expect(reasonOf(run.field("form-540", "line.43_credit_amount"))).toContain(
      "No ingestion path for user-supplied special credits",
    );
  });
});

describe("law audit: 3547-F1 (California header name on RDP joint return)", () => {
  it("prints both partners' names on a joint California RDP return filed Single federally", () => {
    const facts = [
      ...base.facts,
      row(base, "filing_status", CA_FILING_STATUS_KEY, "married_filing_jointly"),
      row(base, "identity", SPOUSE_KEYS.firstName, "Morgan"),
      row(base, "identity", SPOUSE_KEYS.lastName, "Vellacourt"),
    ];
    const run = evaluate(facts);
    expect(run.value("form-3547", "0.header.name_on_return")).toBe(
      "Padan Vellacourt & Morgan Vellacourt",
    );
    expect(isGap(run.field("form-3547", "0.line.1_eligible_transportation_costs"))).toBe(true);
  });
});

describe("law audit: 3547-F2 (Schedule P Section A2 line 9)", () => {
  const film = (
    certificateNumber: number,
    carryoverFromPriorYear: number,
  ): CaFilmCreditFactValue => ({
    certificateNumber,
    yearIssued: 2023,
    copyrightRegistrationNumber: `PAu-${certificateNumber}`,
    source: "generated",
    credit: 0,
    carryoverFromPriorYear,
  });

  it("places code 204 on Schedule P (540) Section A2 line 9 when three Section A2 credits precede it", () => {
    const facts = [
      ...withAg({ carryover: 1000 }),
      row(base, "other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row(base, "other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row(base, "other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
    ];
    const run = evaluate(facts);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("223");
    expect(run.value("schedule-p", "2.part3.7_credit_code")).toBe("237");
    expect(run.value("schedule-p", "2.part3.8_credit_code")).toBe("244");
    expect(run.value("schedule-p", "2.part3.9_credit_code")).toBe("204");
    expect(run.value("schedule-p", "2.part3.9_credit_amount_col_a")).toBe(1000);
    expect(run.value("schedule-p", "2.part3.9_credit_used_col_b")).toBe(1000);
    expect(run.value("schedule-p", "2.part3.9_credit_carryover_col_d")).toBe(0);
    expect(run.line("7a_credit_claimed")).toBe(1000);
    expect(run.line("8_credit_carryover_future_years")).toBe(0);
    expect(run.form540("45_schedule_p_credits")).toBe(100 + 200 + 300 + 1000);
  });

  it("reports a continuation-statement gap when four Section A2 credits precede code 204", () => {
    const facts = [
      ...withAg({ carryover: 1000 }),
      row(base, "other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row(base, "other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row(base, "other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
      row(base, "other", CA_DISABLED_ACCESS_KEYS.carryover, 50),
    ];
    const run = evaluate(facts);
    const claimed = run.field("form-3547", "0.line.7a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("lines 6 to 9");
  });
});

describe("law audit: 3547-F3 (Schedule CA line 5 K-1 double-count and Schedule A blocking guard)", () => {
  const k1Facts = (californiaScheduleEAdjustment: number): TaxFactRow[] => {
    const k1: PartnershipK1FactValue = {
      form: "1065",
      entityName: "Kings River Packing LP",
      entityEin: "94-1234567",
      partnerType: "general",
      boxes: [{ box: "1", amount: 20000 }],
    };
    const holding: K1HoldingFactValue = {
      materiallyParticipated: true,
      californiaScheduleEAdjustment,
    };
    return [
      row(base, "k1", makePartnershipK1FactKey("kings-river-packing"), k1),
      row(base, "k1", makeK1HoldingFactKey("kings-river-packing"), holding),
    ];
  };

  it("does not double-count line 3 on Schedule CA line 5 col C when California K-1 col (c) is stated", () => {
    const facts = [
      ...withAg({ rows: [["kings-river-packing", { ...K1, credit: 1000 }]] }),
      ...k1Facts(1000),
    ];
    const run = evaluate(facts);
    expect(run.line("3_pass_through_credit_k1")).toBe(1000);
    expect(run.value("schedule-ca", "0.line.b5_additions")).toBe(1000);
  });

  it("adds nothing on Schedule CA line 5 col C when California K-1 col (c) is stated as 0", () => {
    const facts = [
      ...withAg({ rows: [["kings-river-packing", { ...K1, credit: 1000 }]] }),
      ...k1Facts(0),
    ];
    const run = evaluate(facts);
    expect(run.value("schedule-ca", "0.line.b5_additions")).toBeUndefined();
  });

  it("blocks Schedule CA Part II lines 11 and 14 col B when own costs were deducted on Schedule A", () => {
    const costs: CaAgTransportCostsFactValue = {
      method: "actual",
      actualCosts: 2000,
      deductedOn: "schedule_a",
      hasDoneeCertificate: true,
    };
    const run = evaluate(withAg({ costs, carryover: 0 }));
    expect(run.line("2_current_year_credit")).toBe(1000);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBeUndefined();
    const line11 = run.field("schedule-ca", "5.page2.charity_11_subtractions");
    const line14 = run.field("schedule-ca", "5.page2.charity_14_subtractions");
    const line17 = run.field("schedule-ca", "5.page2.total_itemized_17_subtractions");
    expect(isBlockingGap(line11)).toBe(true);
    expect(reasonOf(line11)).toContain("FTB 3547");
    expect(isBlockingGap(line14)).toBe(true);
    expect(reasonOf(line14)).toContain("FTB 3547");
    expect((line17 as { behindGap?: { fieldId?: string } } | undefined)?.behindGap?.fieldId).toBe(
      "schedule-ca.5.page2.charity_14_subtractions",
    );
  });
});

/*
 * The limit on a credit through a disregarded single member LLC
 * (ca-3547-form-2025::sec::d-definitions::b03; ca-rtc-2025::sec::s17039::g-2):
 * the stated tax on the LLC's income caps Schedule P (540) column (b) and line
 * 7a; the rest carries over on line 8 (::g-3).
 */
describe("law audit: 3547-F4 (a credit or carryover from a disregarded SMLLC)", () => {
  const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
  const llcTax = (...taxes: number[]) =>
    row(
      base,
      "state_local_tax",
      LLC_KEY,
      taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
    );
  const llcCosts: CaAgTransportCostsFactValue = {
    method: "actual",
    actualCosts: 2000,
    deductedOn: "not_deducted",
    hasDoneeCertificate: true,
    throughDisregardedSmllc: true,
  };
  const carryoverRun = (...extra: TaxFactRow[]) =>
    evaluate([
      ...withAg({ carryover: 2000 }),
      row(base, "other", CA_AG_TRANSPORT_KEYS.carryoverDisregardedSmllc, true),
      ...extra,
    ]);

  it("waits for the tax on the LLC's income and asks for it", () => {
    const run = carryoverRun();
    expect(run.missing).toEqual([LLC_KEY]);
    expect(run.line("6_total_available_credit")).toBe(2000);
    expect(isGap(run.field("form-3547", "0.line.7a_credit_claimed"))).toBe(false);
    expect(run.line("7a_credit_claimed")).toBeUndefined();
    expect(run.line("8_credit_carryover_future_years")).toBeUndefined();
  });

  it("takes only the tax on the LLC's income when it is below the credit; line 8 carries the rest", () => {
    const run = carryoverRun(llcTax(300));
    expect(run.missing).toEqual([]);
    expect(run.line("7a_credit_claimed")).toBe(300);
    expect(run.line("8_credit_carryover_future_years")).toBe(1700);
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(300);
    expect(run.value("schedule-p", "2.part3.6_credit_carryover_col_d")).toBe(1700);
  });

  it("takes the whole credit when the tax on the LLC's income is above it", () => {
    const run = carryoverRun(llcTax(5000));
    expect(run.line("7a_credit_claimed")).toBe(2000);
    expect(run.line("8_credit_carryover_future_years")).toBe(0);
  });

  it("limits this year's credit when the costs were paid through the LLC", () => {
    const run = evaluate([...withAg({ costs: llcCosts, carryover: 0 }), llcTax(400)]);
    expect(run.line("6_total_available_credit")).toBe(1000);
    expect(run.line("7a_credit_claimed")).toBe(400);
    expect(run.line("8_credit_carryover_future_years")).toBe(600);
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = carryoverRun(llcTax(300, 200));
    expect(reasonOf(run.field("form-3547", "0.line.7a_credit_claimed"))).toContain(
      "more than one disregarded single member LLC",
    );
  });

  it("ignores the SMLLC carryover flag when line 5 carryover is 0", () => {
    const costs: CaAgTransportCostsFactValue = {
      method: "actual",
      actualCosts: 2000,
      deductedOn: "not_deducted",
      hasDoneeCertificate: true,
    };
    const facts = [
      ...withAg({ costs, carryover: 0 }),
      row(base, "other", CA_AG_TRANSPORT_KEYS.carryoverDisregardedSmllc, true),
    ];
    const run = evaluate(facts);
    expect(run.line("7a_credit_claimed")).toBe(1000);
  });
});

describe("law audit: 3547-F5 (donee nonprofit certificate required for line 1)", () => {
  it("waits and asks for ca_ag_transport.costs when own costs > 0 and hasDoneeCertificate is omitted", () => {
    const costs = {
      method: "actual",
      actualCosts: 2000,
      deductedOn: "schedule_c",
    } as const;
    const run = evaluate(withAg({ costs, carryover: 0 }));
    expect(run.files("form-3547")).toBe(true);
    expect(run.missing).toContain(CA_AG_TRANSPORT_KEYS.costs);
    expect(run.line("1_eligible_transportation_costs")).toBeUndefined();
    expect(run.line("2_current_year_credit")).toBeUndefined();
    expect(run.line("7a_credit_claimed")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
  });

  it("does not file on uncertified own costs alone when hasDoneeCertificate is false", () => {
    const costs: CaAgTransportCostsFactValue = {
      method: "actual",
      actualCosts: 2000,
      deductedOn: "schedule_c",
      hasDoneeCertificate: false,
    };
    const run = evaluate(withAg({ costs, carryover: 0 }));
    expect(run.files("form-3547")).toBe(false);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.missing).toEqual([]);
  });

  it("disallows line 1 to 0 when hasDoneeCertificate is false and another credit input files the form", () => {
    const costs: CaAgTransportCostsFactValue = {
      method: "actual",
      actualCosts: 2000,
      deductedOn: "schedule_c",
      hasDoneeCertificate: false,
    };
    const run = evaluate(withAg({ costs, carryover: 800 }));
    expect(run.files("form-3547")).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.line("1_eligible_transportation_costs")).toBe(0);
    expect(run.line("2_current_year_credit")).toBe(0);
    expect(run.line("6_total_available_credit")).toBe(800);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
  });
});
