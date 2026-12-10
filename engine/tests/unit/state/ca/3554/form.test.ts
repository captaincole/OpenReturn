/*
 * FTB 3554 on a whole return: who files, what it asks, line 25a's limit, the
 * header, Schedule P (540) Section A2 and its order, Form 540 lines 43 and 63
 * and "no facts, nothing changes". The synthetic bodewhin scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISABLED_ACCESS_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  CA_HOMELESS_HIRING_KEYS,
  CA_LAMBRA_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  isCaNewEmploymentPassThroughFactKey,
  isOtherStateTaxFactKey,
  makeCaFilmCreditFactKey,
  type CaFilmCreditFactValue,
  type CaNewEmploymentBusinessFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import {
  newEmploymentCreditOffered,
  newEmploymentReturnGap,
} from "../../../../../src/state/ca/3554/creditUsed.js";
import type { Form3554FilingInfo } from "../../../../../src/state/ca/3554/filingInfo.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { bodewhinScenario as base } from "../../../../scenarios/synthetic/bodewhin/index.js";
import { elyasScenario as elyas } from "../../../../scenarios/synthetic/elyas/index.js";
import { shemerinScenario as shemerin } from "../../../../scenarios/synthetic/shemerin/index.js";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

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

const isNewEmploymentKey = (key: string) =>
  Object.values(CA_NEW_EMPLOYMENT_KEYS).includes(key as never) ||
  isCaNewEmploymentPassThroughFactKey(key);

const without = (test: (key: string) => boolean, facts = base.facts) =>
  facts.filter((fact) => !test(fact.key));

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

const baseBusiness = base.facts.find((fact) => fact.key === CA_NEW_EMPLOYMENT_KEYS.business)
  ?.value as CaNewEmploymentBusinessFactValue;

const withBusiness = (patch: Partial<CaNewEmploymentBusinessFactValue>) => [
  ...without((key) => key === CA_NEW_EMPLOYMENT_KEYS.business),
  row("self_employment", CA_NEW_EMPLOYMENT_KEYS.business, { ...baseBusiness, ...patch }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3554-test", taxYear: base.taxYear },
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
  return {
    files,
    field,
    value,
    line: (id: string) => value("form-3554", `0.line.${id}`),
    header: (id: string) => value("form-3554", `0.header.${id}`),
    form540: (id: string) => value("form-540", `line.${id}`),
    scheduleP: (id: string) => value("schedule-p", `2.part3.${id}`),
    missing: result.forms.get("form-3554")?.missingInputs ?? [],
  };
}

describe("FTB 3554 on bodewhin's return", () => {
  const run = evaluate(base.facts);

  it("files with Schedule P (540), which a Section A2 credit attaches", () => {
    expect(run.files("form-3554")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("line 25a is Schedule P (540) line 6 column (b), and line 26 carries the rest", () => {
    expect(run.scheduleP("6_credit_code")).toBe("234");
    expect(run.scheduleP("6_credit_amount_col_a")).toBe(8818);
    expect(run.line("25a_credit_claimed")).toBe(run.scheduleP("6_credit_used_col_b"));
    expect(run.line("25a_credit_claimed")).toBe(5881);
    expect(run.line("26_credit_carryover_future_years")).toBe(2937);
    expect(run.scheduleP("6_credit_carryover_col_d")).toBe(2937);
  });

  it("Form 540 line 43 takes the credit and line 63 the recapture", () => {
    expect(run.form540("43_credit_code")).toBe("234");
    expect(run.form540("43_credit_amount")).toBe(5881);
    expect(run.form540("63_other_taxes_credit_recapture")).toBe(640);
    expect(run.form540("64_total_tax")).toBe(4567 + 640);
  });
});

describe("FTB 3554: who files and what it asks", () => {
  it("with no New Employment Credit facts, nothing changes", () => {
    const run = evaluate(without(isNewEmploymentKey));
    expect(run.files("form-3554")).toBe(false);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.field("form-540", "line.43_credit_amount")).toMatchObject({ unsupported: true });
    expect(run.form540("63_other_taxes_credit_recapture")).toBeUndefined();
    expect(run.form540("48_tax_after_credits")).toBe(run.form540("35_total_tax_after_credits"));
  });

  it("the explicit decision false keeps it off the return", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3554", false)];
    const run = evaluate(base.facts, decisions);
    expect(run.files("form-3554")).toBe(false);
    expect(run.form540("63_other_taxes_credit_recapture")).toBeUndefined();
  });

  it("asks for the carryover and the recapture; line 64 waits for the recapture", () => {
    const facts = without(
      (key) => key === CA_NEW_EMPLOYMENT_KEYS.carryover || key === CA_NEW_EMPLOYMENT_KEYS.recapture,
    );
    const run = evaluate(facts);
    expect(run.missing).toEqual([
      CA_NEW_EMPLOYMENT_KEYS.carryover,
      CA_NEW_EMPLOYMENT_KEYS.recapture,
    ]);
    expect(run.line("24_total_available_credit")).toBeUndefined();
    expect(run.form540("64_total_tax")).toBeUndefined();
  });

  it("an incomplete business waits and is asked again", () => {
    const facts = [
      ...without((key) => key === CA_NEW_EMPLOYMENT_KEYS.business),
      row("self_employment", CA_NEW_EMPLOYMENT_KEYS.business, { owner: "taxpayer" }),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3554")).toBe(true);
    expect(run.missing).toContain(CA_NEW_EMPLOYMENT_KEYS.business);
    expect(run.line("21_credit_generated")).toBeUndefined();
    expect(run.line("24_total_available_credit")).toBeUndefined();
  });

  it("a recapture alone files the form for Part III, with no credit to attach Schedule P (540)", () => {
    const facts = [
      ...without(isNewEmploymentKey),
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 0),
      row("other", CA_NEW_EMPLOYMENT_KEYS.recapture, 900),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3554")).toBe(true);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.line("24_total_available_credit")).toBe(0);
    expect(run.line("25a_credit_claimed")).toBe(0);
    expect(run.line("27_credit_recapture")).toBe(900);
    expect(run.form540("63_other_taxes_credit_recapture")).toBe(900);
  });

  it("a K-1 credit alone names the entity as the taxpayer generating the credit", () => {
    const facts = without((key) => key === CA_NEW_EMPLOYMENT_KEYS.business);
    const run = evaluate(facts);
    expect(run.header("generating_taxpayer_name")).toBe("Sycamore Tool Partners LP");
    expect(run.header("generating_id_number_type")).toBe("fein");
    expect(run.header("generating_id_number")).toBe("84-3916622");
    expect(run.header("a_tentative_credit_reservation")).toBeUndefined();
    expect(run.line("21_credit_generated")).toBeUndefined();
    expect(run.line("24_total_available_credit")).toBe(812 + 1500);
  });
});

describe("FTB 3554 in Schedule P (540) Section A2", () => {
  it("comes before FTB 3548's disabled access credit (the DECISION in 3554/creditUsed.ts)", () => {
    const facts = [...base.facts, row("other", CA_DISABLED_ACCESS_KEYS.carryover, 100)];
    const run = evaluate(facts);
    expect(run.files("form-3548")).toBe(true);
    expect(run.scheduleP("6_credit_code")).toBe("234");
    expect(run.scheduleP("7_credit_code")).toBe("205");
    // The tax over TMT is used up on line 6, so line 7 takes nothing and carries all.
    expect(run.scheduleP("7_credit_used_col_b")).toBe(0);
    expect(run.value("form-3548", "0.line.9a_credit_claimed")).toBe(0);
    expect(run.form540("43_credit_code")).toBe("234");
  });

  it("is a named gap on a Form 540NR return and above $5,000,000 of tax", () => {
    const info = (mustFile: string[]): Form3554FilingInfo => ({
      mustFile: Object.fromEntries(
        mustFile.map((id) => [id, { decisionKey: "t", value: true, derivation: undefined }]),
      ),
      form3554: { businessStated: false, passThroughRows: [], carryover: 100, recapture: 0 },
    });
    expect(newEmploymentReturnGap(info(["form-3554", "form-540nr"]))).toMatchObject({
      unsupported: true,
    });
    const offered = newEmploymentCreditOffered(() => 6_000_000, info(["form-3554", "form-540"]));
    expect(offered).toMatchObject({ unsupported: true });
    expect(newEmploymentCreditOffered(() => 10_000, info(["form-3554", "form-540"]))).toBe(100);
  });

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

  it("places code 234 on Schedule P (540) Section A2 line 9 when three credits precede it (3554-F1)", () => {
    const facts = [
      ...base.facts,
      row("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row("other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
    ];
    const run = evaluate(facts);
    expect(run.scheduleP("6_credit_code")).toBe("223");
    expect(run.scheduleP("7_credit_code")).toBe("237");
    expect(run.scheduleP("8_credit_code")).toBe("244");
    expect(run.scheduleP("9_credit_code")).toBe("234");
    expect(run.scheduleP("9_credit_amount_col_a")).toBe(8818);
    // Excess tax over TMT is 5,881; lines 6–8 use 100 + 200 + 300 = 600, leaving 5,281 for line 9.
    expect(run.scheduleP("9_credit_used_col_b")).toBe(5281);
    expect(run.scheduleP("9_credit_carryover_col_d")).toBe(8818 - 5281);
    expect(run.line("25a_credit_claimed")).toBe(5281);
    expect(run.line("26_credit_carryover_future_years")).toBe(8818 - 5281);
    expect(run.form540("45_schedule_p_credits")).toBe(100 + 200 + 300 + 5281);
  });

  it("returns a continuation-statement gap when four credits precede code 234 (3554-F1)", () => {
    const lambraKeys = new Set<string>(Object.values(CA_LAMBRA_KEYS));
    const lambraFacts = shemerin.facts
      .filter((fact) => lambraKeys.has(fact.key))
      .map((fact) => ({
        ...fact,
        userId: base.userId,
        taxYear: base.taxYear,
        value: fact.key === CA_LAMBRA_KEYS.nolCarryovers ? [] : fact.value,
      }));
    const facts = [
      ...base.facts,
      row("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      ...lambraFacts,
      row("other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
    ];
    const run = evaluate(facts);
    const claimed = run.field("form-3554", "0.line.25a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("continuation statement");
    expect(isGap(run.field("form-3554", "0.line.26_credit_carryover_future_years"))).toBe(true);
    expect(isGap(run.field("schedule-p", "2.part3.6_credit_used_col_b"))).toBe(true);
    expect(run.field("form-540", "line.45_schedule_p_credits")).toMatchObject({
      ok: false,
      behindGap: { fieldId: "schedule-p.2.part3.6_credit_used_col_b" },
    });
  });
});

describe("FTB 3554 law-audit eligibility and SMLLC guards", () => {
  it("requires gross receipts for PBA roll-up codes without non-excluded naicsCode and emits a gap at >= $2M (3554-F2)", () => {
    // Missing priorYearGrossReceipts on roll-up 561300 without naicsCode waits.
    const waits = evaluate(withBusiness({ principalBusinessActivityCode: "561300" }));
    expect(waits.missing).toContain(CA_NEW_EMPLOYMENT_KEYS.business);
    expect(waits.line("21_credit_generated")).toBeUndefined();
    expect(waits.line("24_total_available_credit")).toBeUndefined();

    // Non-excluded naicsCode (561311) resolves roll-up without requiring priorYearGrossReceipts.
    const allowed = evaluate(
      withBusiness({ principalBusinessActivityCode: "561300", naicsCode: "561311" }),
    );
    expect(allowed.missing).toEqual([]);
    expect(allowed.line("21_credit_generated")).toBe(6506);

    // Excluded naicsCode (561320) with >= $2M stops own credit; K-1 + carryover remain.
    const excluded = evaluate(
      withBusiness({
        principalBusinessActivityCode: "561300",
        naicsCode: "561320",
        priorYearGrossReceipts: 5_000_000,
      }),
    );
    expect(excluded.missing).toEqual([]);
    expect(excluded.line("21_credit_generated")).toBeUndefined();
    expect(excluded.line("24_total_available_credit")).toBe(812 + 1500);

    // Roll-up 561300 with >= $2M and no naicsCode propagates a named gap through Part II, Schedule P, and Form 540.
    const gapRun = evaluate(
      withBusiness({
        principalBusinessActivityCode: "561300",
        priorYearGrossReceipts: 5_000_000,
      }),
    );
    expect(gapRun.missing).toEqual([]);
    expect(gapRun.header("c_principal_business_activity_code")).toBe("561300");
    expect(gapRun.line("22_pass_through_credit_k1")).toBe(812);
    expect(gapRun.line("23_credit_carryover_prior_year")).toBe(1500);
    for (const id of [
      "17_net_increase_full_time_employees",
      "18_total_qualified_full_time_employees",
      "19_applicable_percentage",
      "20_tentative_credit",
      "21_credit_generated",
      "24_total_available_credit",
      "25a_credit_claimed",
      "25c_credit_elected_refundable",
      "26_credit_carryover_future_years",
    ]) {
      expect(isGap(gapRun.field("form-3554", `0.line.${id}`))).toBe(true);
    }
    expect(isGap(gapRun.field("schedule-p", "2.part3.6_credit_code"))).toBe(true);
    expect(isGap(gapRun.field("form-540", "line.43_credit_amount"))).toBe(true);

    // Roll-up 561300 with < $2M and no naicsCode qualifies under small-business exception.
    const small = evaluate(
      withBusiness({
        principalBusinessActivityCode: "561300",
        priorYearGrossReceipts: 1_500_000,
      }),
    );
    expect(small.missing).toEqual([]);
    expect(small.line("21_credit_generated")).toBe(6506);
  });

  it("stops own credit for a sexually oriented business without requiring gross receipts (3554-F3)", () => {
    const noReceipts = evaluate(
      withBusiness({
        principalBusinessActivityCode: "722410",
        sexuallyOrientedBusiness: true,
      }),
    );
    expect(noReceipts.missing).toEqual([]);
    expect(noReceipts.line("21_credit_generated")).toBeUndefined();
    expect(noReceipts.line("24_total_available_credit")).toBe(812 + 1500);

    const smallReceipts = evaluate(
      withBusiness({
        principalBusinessActivityCode: "722410",
        priorYearGrossReceipts: 1_200_000,
        sexuallyOrientedBusiness: true,
      }),
    );
    expect(smallReceipts.missing).toEqual([]);
    expect(smallReceipts.line("21_credit_generated")).toBeUndefined();
    expect(smallReceipts.line("24_total_available_credit")).toBe(812 + 1500);
  });

  it("guards relocating non-small, non-SEAL businesses without comparable written offers (3554-F4)", () => {
    // Non-SEAL without gross receipts waits.
    const waits = evaluate(withBusiness({ relocatedToDgaWithoutComparableOffers: true }));
    expect(waits.missing).toContain(CA_NEW_EMPLOYMENT_KEYS.business);
    expect(waits.line("21_credit_generated")).toBeUndefined();

    // Non-SEAL with >= $2M gross receipts disallows own credit.
    const disallowed = evaluate(
      withBusiness({
        priorYearGrossReceipts: 3_000_000,
        relocatedToDgaWithoutComparableOffers: true,
      }),
    );
    expect(disallowed.missing).toEqual([]);
    expect(disallowed.line("21_credit_generated")).toBeUndefined();
    expect(disallowed.line("24_total_available_credit")).toBe(812 + 1500);

    // Non-SEAL small business (< $2M) stays exempt.
    const small = evaluate(
      withBusiness({
        priorYearGrossReceipts: 1_500_000,
        relocatedToDgaWithoutComparableOffers: true,
      }),
    );
    expect(small.missing).toEqual([]);
    expect(small.line("21_credit_generated")).toBe(6506);

    // SEAL business stays exempt even without gross receipts.
    const seal = evaluate(
      withBusiness({
        sealIndustry: true,
        principalBusinessActivityCode: "334413",
        relocatedToDgaWithoutComparableOffers: true,
      }),
    );
    expect(seal.missing).toEqual([]);
    expect(seal.line("21_credit_generated")).toBeGreaterThan(0);
  });

  it("with $0 carryover, the SMLLC carryover flag asks nothing on a recapture-only return", () => {
    const zeroCarryover = evaluate([
      ...without(isNewEmploymentKey),
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 0),
      row("other", CA_NEW_EMPLOYMENT_KEYS.recapture, 900),
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryoverDisregardedSmllc, true),
    ]);
    expect(zeroCarryover.missing).toEqual([]);
    expect(zeroCarryover.line("25a_credit_claimed")).toBe(0);
    expect(zeroCarryover.line("27_credit_recapture")).toBe(900);
  });
});

/*
 * The limit on a credit through a disregarded single member LLC
 * (ca-3554-booklet-2025::sec::h-limitations::b01; ca-rtc-2025::sec::s17039::g-2):
 * the stated tax on the LLC's income caps Schedule P (540) column (b) and line
 * 25a; the rest carries over on line 26 (::g-3). 3554-F5.
 */
describe("FTB 3554 credit through a disregarded single member LLC", () => {
  const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
  const llcTax = (...taxes: number[]) =>
    row(
      "state_local_tax",
      LLC_KEY,
      taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
    );
  const carryoverOnly = without(
    (key) => key === CA_NEW_EMPLOYMENT_KEYS.business || isCaNewEmploymentPassThroughFactKey(key),
  );
  const carryoverRun = (...extra: TaxFactRow[]) =>
    evaluate([
      ...carryoverOnly,
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryoverDisregardedSmllc, true),
      ...extra,
    ]);

  it("waits for the tax on the LLC's income and asks for it", () => {
    const run = carryoverRun();
    expect(run.line("24_total_available_credit")).toBe(1500);
    expect(run.missing).toEqual([LLC_KEY]);
    expect(isGap(run.field("form-3554", "0.line.25a_credit_claimed"))).toBe(false);
    expect(run.line("25a_credit_claimed")).toBeUndefined();
  });

  it("takes only the tax on the LLC's income when it is below the credit; line 26 carries the rest", () => {
    const run = carryoverRun(llcTax(600));
    expect(run.missing).toEqual([]);
    expect(run.line("25a_credit_claimed")).toBe(600);
    expect(run.line("26_credit_carryover_future_years")).toBe(900);
    expect(run.form540("43_credit_amount")).toBe(600);
  });

  it("takes the whole credit when the tax on the LLC's income is above it", () => {
    const run = carryoverRun(llcTax(5000));
    expect(run.line("25a_credit_claimed")).toBe(1500);
    expect(run.line("26_credit_carryover_future_years")).toBe(0);
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = carryoverRun(llcTax(600, 100));
    expect(reasonOf(run.field("form-3554", "0.line.25a_credit_claimed"))).toContain(
      "more than one disregarded single member LLC",
    );
  });

  it("asks nothing and changes nothing with no LLC", () => {
    const run = evaluate([...carryoverOnly, llcTax(600)]);
    expect(run.missing).toEqual([]);
    expect(run.line("25a_credit_claimed")).toBe(1500);
  });
});

describe("FTB 3554 and Schedule S (540) line 2", () => {
  /*
   * Line 2: "Residents – Form 540, line 48 (without other state tax credit and
   * PTE elective tax credit)" (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01),
   * so the New Employment Credit taken (line 25a) comes off Form 540 line 35.
   * bodewhin (line 35 $10,448, line 25a $5,881) with elyas's Massachusetts tax.
   */
  const withOtherState = [
    ...base.facts,
    ...elyas.facts.filter((fact) => isOtherStateTaxFactKey(fact.key)),
  ];

  it("line 2 is Form 540 line 35 less FTB 3554 line 25a", () => {
    const run = evaluate(withOtherState);
    expect(run.files("schedule-s")).toBe(true);
    expect(run.form540("35_total_tax_after_credits")).toBe(10_448);
    expect(run.line("25a_credit_claimed")).toBe(5_881);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(10_448 - 5_881);
  });

  it("with the credit not claimed, line 2 is line 35", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3554", false)];
    const run = evaluate(withOtherState, decisions);
    expect(run.files("form-3554")).toBe(false);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(10_448);
  });
});
