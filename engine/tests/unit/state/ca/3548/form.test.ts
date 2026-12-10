/*
 * FTB 3548 on a whole return: who files, what it asks, line 9a's limits, the
 * gaps, Schedule P (540) Section A2, Form 540 line 43, Schedule CA (540) line
 * 3 column C, Schedule S line 2 and "no facts, nothing changes". The synthetic
 * leya scenario is the base; flann is the base of Schedule S line 2.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISABLED_ACCESS_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  CA_HOMELESS_HIRING_KEYS,
  DISABLED_ACCESS_KEYS,
  isCaDisabledAccessPassThroughFactKey,
  isDisabledAccessFactKey,
  isOtherStateTaxFactKey,
  makeCaDisabledAccessPassThroughFactKey,
  makeCaFilmCreditFactKey,
  type CaDisabledAccessPassThroughFactValue,
  type CaFilmCreditFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { elyasScenario as elyas } from "../../../../scenarios/synthetic/elyas/index.js";
import { flannScenario as flann } from "../../../../scenarios/synthetic/flann/index.js";
import { leyaScenario as base } from "../../../../scenarios/synthetic/leya/index.js";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withDecision = (key: string, value: unknown) => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const passThrough = (slug: string, value: Partial<CaDisabledAccessPassThroughFactValue>) =>
  row("state_local_tax", makeCaDisabledAccessPassThroughFactKey(slug), value);

const isCaliforniaKey = (key: string) =>
  key === CA_DISABLED_ACCESS_KEYS.carryover || isCaDisabledAccessPassThroughFactKey(key);
const isOwnKey = (key: string) =>
  isDisabledAccessFactKey(key) ||
  key === DISABLED_ACCESS_KEYS.priorYearGrossReceipts ||
  key === DISABLED_ACCESS_KEYS.priorYearFullTimeEmployees;

const without = (test: (key: string) => boolean, facts = base.facts) =>
  facts.filter((fact) => !test(fact.key));
const replacing = (key: string, value: unknown, category = "other") => [
  ...base.facts.filter((fact) => fact.key !== key),
  row(category, key, value),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3548-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-3548", `0.line.${id}`);
  const form540 = (id: string) => value("form-540", `line.${id}`);
  const missing = result.forms.get("form-3548")?.missingInputs ?? [];
  return { files, field, value, line, form540, missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

const K1 = { entityName: "Mad River Lofts LP", entityId: "202210998811" };

describe("FTB 3548 who files", () => {
  it("leya: files with her own expenditures, a K-1 credit and a carryover, and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3548")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("files with a K-1 credit alone, with a carryover alone", () => {
    const k1 = evaluate(without(isOwnKey));
    expect(k1.files("form-3548")).toBe(true);
    expect(k1.line("1_eligible_access_expenditures")).toBeUndefined();
    expect(k1.line("4_current_year_credit")).toBeUndefined();
    expect([k1.line("5_pass_through_credit_k1"), k1.line("6_total_current_year_credit")]).toEqual([
      40, 40,
    ]);
    // With only a K-1 credit the facility is the entity's: blank.
    expect(k1.value("form-3548", "0.header.facility_address")).toBeUndefined();
    const carry = evaluate(
      without((key) => isOwnKey(key) || isCaDisabledAccessPassThroughFactKey(key)),
    );
    expect(carry.files("form-3548")).toBe(true);
    expect(carry.line("8_total_available_credit")).toBe(400);
  });

  it("does not file with no credit input, without a California return, or when the decision says no", () => {
    const none = without((key) => isOwnKey(key) || isCaliforniaKey(key));
    expect(evaluate(none).files("form-3548")).toBe(false);
    const no540 = withDecision("decisions.scope.must_file_ca_540", false);
    expect(evaluate(base.facts, no540).files("form-3548")).toBe(false);
    const no = evaluate(base.facts, withDecision("decisions.scope.must_file_3548", false));
    expect(no.files("form-3548")).toBe(false);
    // Not claimed: no credit on Form 540 and no California reduction on Schedule CA.
    expect(no.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(no.value("schedule-ca", "0.line.b3_subtractions")).toBe(245);
  });

  it("a business that is not eligible has no own credit; its K-1 credit still files", () => {
    const facts = [
      ...replacing(DISABLED_ACCESS_KEYS.priorYearGrossReceipts, 1_400_000, "self_employment"),
      row("self_employment", DISABLED_ACCESS_KEYS.priorYearFullTimeEmployees, 45),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3548")).toBe(true);
    expect(run.line("1_eligible_access_expenditures")).toBeUndefined();
    expect(run.line("6_total_current_year_credit")).toBe(40);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    const alone = evaluate(without(isCaliforniaKey, facts));
    expect(alone.files("form-3548")).toBe(false);
  });

  it("asks for line 7 when it is not stated, and for a row that is not complete", () => {
    const partial = passThrough("partial", { entityName: "Half Done LP" });
    const facts = [...without(isCaliforniaKey), partial];
    const run = evaluate(facts);
    expect(run.files("form-3548")).toBe(true);
    expect(run.missing).toEqual([partial.key, CA_DISABLED_ACCESS_KEYS.carryover]);
    expect(run.line("4_current_year_credit")).toBe(125);
    expect(run.line("8_total_available_credit")).toBeUndefined();
    expect(run.line("9a_credit_claimed")).toBeUndefined();
  });

  it("asks the prior-year test answer when it is not stated", () => {
    const run = evaluate(without((key) => key === DISABLED_ACCESS_KEYS.priorYearGrossReceipts));
    expect(run.files("form-3548")).toBe(true);
    expect(run.missing).toContain(DISABLED_ACCESS_KEYS.priorYearGrossReceipts);
    expect(run.line("1_eligible_access_expenditures")).toBeUndefined();
  });
});

/*
 * The limit on a credit through a disregarded single member LLC
 * (ca-3548-form-2025::sec::f-limitations::b02; ca-rtc-2025::sec::s17039::g-2):
 * the stated tax on the LLC's income caps Schedule P (540) column (b) and line
 * 9a; the rest carries over on line 10 (::g-3). 3548-F1.
 */
describe("FTB 3548 credit through a disregarded single member LLC", () => {
  const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
  const llcTax = (...taxes: number[]) =>
    row(
      "state_local_tax",
      LLC_KEY,
      taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
    );
  const carryoverOnly = without(
    (key) => isOwnKey(key) || isCaDisabledAccessPassThroughFactKey(key),
  );
  const carryoverRun = (...extra: TaxFactRow[]) =>
    evaluate([
      ...carryoverOnly,
      row("other", CA_DISABLED_ACCESS_KEYS.carryoverDisregardedSmllc, true),
      ...extra,
    ]);

  it("waits for the tax on the LLC's income and asks for it, also when only the own business is an LLC", () => {
    const viaOwnFlag = evaluate([
      ...carryoverOnly,
      row("self_employment", CA_DISABLED_ACCESS_KEYS.ownBusinessDisregardedSmllc, true),
    ]);
    expect(viaOwnFlag.line("8_total_available_credit")).toBe(400);
    expect(viaOwnFlag.missing).toEqual([LLC_KEY]);
    expect(isGap(viaOwnFlag.field("form-3548", "0.line.9a_credit_claimed"))).toBe(false);
    expect(viaOwnFlag.line("9a_credit_claimed")).toBeUndefined();
    expect(carryoverRun().missing).toEqual([LLC_KEY]);
  });

  it("takes only the tax on the LLC's income when it is below the credit; line 10 carries the rest", () => {
    const run = carryoverRun(llcTax(150));
    expect(run.missing).toEqual([]);
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(150);
    expect(run.value("schedule-p", "2.part3.6_credit_carryover_col_d")).toBe(250);
    expect(run.line("9a_credit_claimed")).toBe(150);
    expect(run.line("10_credit_carryover_future_years")).toBe(250);
    expect(run.form540("43_credit_amount")).toBe(150);
  });

  it("takes the whole credit when the tax on the LLC's income is above it", () => {
    const run = carryoverRun(llcTax(1000));
    expect(run.line("9a_credit_claimed")).toBe(400);
    expect(run.line("10_credit_carryover_future_years")).toBe(0);
  });

  it("limits only the K-1 credit through the LLC, not the carryover", () => {
    const k1 = passThrough("smllc", { ...K1, credit: 40, throughDisregardedSmllc: true });
    // leya's own $40 K-1 credit and $400 carryover, and $40 more through the LLC.
    const run = evaluate([...without(isOwnKey), k1, llcTax(10)]);
    expect(run.line("8_total_available_credit")).toBe(480);
    expect(run.line("9a_credit_claimed")).toBe(450);
    expect(run.line("10_credit_carryover_future_years")).toBe(30);
  });

  it("is a gap when line 6 cuts a credit from both the LLC and elsewhere to $125", () => {
    const facts = [
      ...base.facts,
      row("self_employment", CA_DISABLED_ACCESS_KEYS.ownBusinessDisregardedSmllc, true),
      row("other", CA_DISABLED_ACCESS_KEYS.carryoverDisregardedSmllc, false),
      llcTax(1000),
    ];
    const run = evaluate(facts);
    expect(run.line("8_total_available_credit")).toBe(525);
    expect(reasonOf(run.field("form-3548", "0.line.9a_credit_claimed"))).toContain("$125");
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = carryoverRun(llcTax(150, 20));
    expect(reasonOf(run.field("form-3548", "0.line.9a_credit_claimed"))).toContain(
      "more than one disregarded single member LLC",
    );
  });
});

describe("FTB 3548 line 9a, Schedule P (540) and Form 540", () => {
  it("leya: the tax over TMT limits line 9a, and line 10 carries the rest", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-p", "1.part3.3_excess_tax_offset_by_credits_col_c")).toBe(471);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("205");
    expect(run.value("schedule-p", "2.part3.6_credit_amount_col_a")).toBe(525);
    expect(run.value("schedule-p", "2.part3.6_credit_used_col_b")).toBe(471);
    expect(run.value("schedule-p", "2.part3.6_credit_carryover_col_d")).toBe(54);
    expect(run.line("9a_credit_claimed")).toBe(471);
    expect([
      run.line("9b_total_credit_assigned"),
      run.line("9c_credit_elected_refundable"),
    ]).toEqual([0, 0]);
    expect(run.line("10_credit_carryover_future_years")).toBe(54);
    expect([run.form540("43_credit_name"), run.form540("43_credit_code")]).toEqual([
      "Disabled Access",
      "205",
    ]);
    expect(run.form540("43_credit_amount")).toBe(471);
    expect(run.form540("48_tax_after_credits")).toBe(0);
  });

  it("a larger tax uses the whole credit, and line 10 is 0", () => {
    const facts = replacing(CA_DISABLED_ACCESS_KEYS.carryover, 0);
    const run = evaluate(facts);
    expect(run.line("8_total_available_credit")).toBe(125);
    expect(run.line("9a_credit_claimed")).toBe(125);
    expect(run.line("10_credit_carryover_future_years")).toBe(0);
    expect(run.form540("48_tax_after_credits")).toBe(471 - 125);
  });

  it("is a gap when the decision says Schedule P (540) does not file", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_schedule_p", false));
    const claimed = run.field("form-3548", "0.line.9a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("Schedule P (540)");
    expect(isGap(run.field("form-540", "line.43_credit_amount"))).toBe(true);
    expect(run.line("8_total_available_credit")).toBe(525);
  });

  it("places code 205 on Schedule P (540) Section A2 line 9 when three Section A2 credits precede it (3548-F2)", () => {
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
    const flannRow = (category: string, key: string, value: unknown): TaxFactRow => ({
      ...row(category, key, value),
      userId: flann.userId,
      taxYear: flann.taxYear,
    });
    const facts = [
      ...flann.facts,
      flannRow("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      flannRow("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      flannRow("other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
    ];
    const result = evaluateScenario({
      filing: { id: "form-3548-line-9-test", taxYear: flann.taxYear },
      facts,
      decisions: flann.decisions,
      authEmail: null,
    });
    const value = (formId: string, id: string) => {
      const found = result.forms
        .get(formId)
        ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    expect(value("schedule-p", "2.part3.6_credit_code")).toBe("223");
    expect(value("schedule-p", "2.part3.7_credit_code")).toBe("237");
    expect(value("schedule-p", "2.part3.8_credit_code")).toBe("244");
    expect(value("schedule-p", "2.part3.9_credit_code")).toBe("205");
    expect(value("schedule-p", "2.part3.9_credit_amount_col_a")).toBe(125);
    expect(value("schedule-p", "2.part3.9_credit_used_col_b")).toBe(125);
    expect(value("schedule-p", "2.part3.9_credit_carryover_col_d")).toBe(0);
    expect(value("form-3548", "0.line.9a_credit_claimed")).toBe(125);
    expect(value("form-3548", "0.line.10_credit_carryover_future_years")).toBe(0);
    expect(value("form-540", "line.45_schedule_p_credits")).toBe(100 + 200 + 300 + 125);
  });
});

describe("FTB 3548 and Schedule S (540) line 2", () => {
  /*
   * Line 2: "Residents – Form 540, line 48 (without other state tax credit and
   * PTE elective tax credit)" (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01),
   * so line 48 has the disabled access credit taken off. flann (Form 540 line
   * 35 $10,623, line 9a $125) with elyas's Massachusetts tax.
   */
  const isOtherState = (fact: TaxFactRow) => isOtherStateTaxFactKey(fact.key);
  const flannWithOtherState = [...flann.facts, ...elyas.facts.filter(isOtherState)];
  const scheduleS = (decisions: AIDecisionRow[]) => {
    const result = evaluateScenario({
      filing: { id: "form-3548-schedule-s", taxYear: flann.taxYear },
      facts: flannWithOtherState,
      decisions,
      authEmail: null,
    });
    const found = (formId: string, id: string) =>
      result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    const value = (formId: string, id: string) => {
      const field = found(formId, id);
      return field?.ok ? field.value : undefined;
    };
    return {
      line2: value("schedule-s", "0.line.2_california_tax_liability"),
      line35: value("form-540", "line.35_total_tax_after_credits"),
      line9a: value("form-3548", "0.line.9a_credit_claimed"),
    };
  };

  it("flann: line 2 is Form 540 line 35 less FTB 3548 line 9a", () => {
    expect(scheduleS(flann.decisions)).toEqual({ line2: 10498, line35: 10623, line9a: 125 });
  });

  it("flann: with the credit not claimed, line 2 is line 35", () => {
    const noCredit = [
      ...flann.decisions.filter((each) => each.decisionKey !== "decisions.scope.must_file_3548"),
      decisionRow({
        userId: flann.userId,
        taxYear: flann.taxYear,
        key: "decisions.scope.must_file_3548",
        decision: false,
        rationale: "t",
      }),
    ];
    // Without the credit Schedule CA adds back no $125 (column C), so line 35 is $12 lower too.
    expect(scheduleS(noCredit)).toEqual({ line2: 10611, line35: 10611, line9a: undefined });
  });
});

describe("FTB 3548 and Schedule CA (540) line 3", () => {
  it("leya: column B gives back the federal credit, column C takes the California credit off", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-ca", "0.line.b3_subtractions")).toBe(245);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(125);
    expect(run.form540("16_ca_adjustments_additions")).toBe(125);
  });

  it("expenditures under $250 have no federal credit, only the California one", () => {
    const facts = base.facts.map((fact) =>
      isDisabledAccessFactKey(fact.key)
        ? { ...fact, value: { ...(fact.value as object), expenditures: 90 } }
        : fact,
    );
    const run = evaluate(facts);
    expect(run.line("1_eligible_access_expenditures")).toBe(180);
    expect(run.line("4_current_year_credit")).toBe(90);
    expect(run.value("form-8826", "0.line.6_multiply_5_by_50_percent_dollars")).toBe(0);
    expect(run.value("schedule-ca", "0.line.b3_subtractions")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(90);
  });

  it("capitalized expenditures are a gap on lines 1 to 8 and on line 3 column C", () => {
    const facts = base.facts.map((fact) =>
      isDisabledAccessFactKey(fact.key)
        ? { ...fact, value: { ...(fact.value as object), deductedOn: "capitalized" } }
        : fact,
    );
    const run = evaluate(facts);
    expect(isGap(run.field("form-3548", "0.line.1_eligible_access_expenditures"))).toBe(true);
    expect(isGap(run.field("form-3548", "0.line.8_total_available_credit"))).toBe(true);
    expect(isGap(run.field("schedule-ca", "0.line.b3_additions"))).toBe(true);
  });
});

describe("FTB 3548 header", () => {
  it("leya: the facility is the studio's address", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-3548", "0.header.id_number_type")).toBe("ssn_or_itin");
    expect(run.value("form-3548", "0.header.name_on_return")).toBe("Leya Calderwick");
    expect(run.value("form-3548", "0.header.facility_address")).toBe("412 Second Street");
    expect(run.value("form-3548", "0.header.sos_file_number")).toBeUndefined();
  });

  it("a business with no address of its own is at the home address", () => {
    const facts = base.facts.map((fact) =>
      fact.key === "business.calderwick-music"
        ? { ...fact, value: { ...(fact.value as object), address: undefined } }
        : fact,
    );
    const run = evaluate(facts);
    expect(run.value("form-3548", "0.header.facility_address")).toBe("1817 Buhne Street");
    expect(run.value("form-3548", "0.header.facility_zip")).toBe("95501");
  });
});

describe("FTB 3548: no facts, nothing changes", () => {
  it("with no disabled access facts, Schedule CA and Form 540 have no trace of the credit", () => {
    const run = evaluate(without((key) => isOwnKey(key) || isCaliforniaKey(key)));
    expect(run.files("form-3548")).toBe(false);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.value("schedule-ca", "0.line.b3_subtractions")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(isGap(run.field("form-540", "line.43_credit_amount"))).toBe(true);
  });
});
