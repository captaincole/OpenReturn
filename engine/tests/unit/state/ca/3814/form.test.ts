/*
 * FTB 3814 on a whole return: who files, what it asks, Part I rows, line 6a
 * from Schedule P (540) Section A2, line 7, the gaps, the Schedule CA (540)
 * amounts, the Section A2 order next to FTB 3547, and "no facts, nothing
 * changes". The synthetic graendal scenario is the base; haviar is the second.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AG_TRANSPORT_KEYS,
  CA_CREDIT_LIMITATION_KEYS,
  CA_FILING_STATUS_KEY,
  CA_FRESH_FRUIT_KEYS,
  CA_HOMELESS_HIRING_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  SPOUSE_KEYS,
  isCaFreshFruitDonationFactKey,
  isCaFreshFruitPassThroughFactKey,
  makeCaFilmCreditFactKey,
  makeCaFreshFruitDonationFactKey,
  makeCaFreshFruitPassThroughFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type CaFilmCreditFactValue,
  type CaFreshFruitDonationFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { donationsOnCopy, form3814CopyCount } from "../../../../../src/state/ca/3814/copies.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { graendalScenario as base } from "../../../../scenarios/synthetic/graendal/index.js";
import { haviarScenario } from "../../../../scenarios/synthetic/haviar/index.js";
import { kirunaScenario } from "../../../../scenarios/synthetic/kiruna/index.js";
import type { Scenario } from "../../../../types.js";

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

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

const isFreshFruitKey = (key: string) =>
  key === CA_FRESH_FRUIT_KEYS.deduction ||
  key === CA_FRESH_FRUIT_KEYS.carryover ||
  key === CA_FRESH_FRUIT_KEYS.carryoverPre2019 ||
  key === CA_FRESH_FRUIT_KEYS.carryoverIncludes2017 ||
  isCaFreshFruitDonationFactKey(key) ||
  isCaFreshFruitPassThroughFactKey(key);
const withoutFreshFruit = (facts: TaxFactRow[]) =>
  facts.filter((each) => !isFreshFruitKey(each.key));
const without = (key: string) => base.facts.filter((each) => each.key !== key);
const replaced = (key: string, value: unknown) =>
  base.facts.map((each) => (each.key === key ? { ...each, value } : each));

const DONATION: CaFreshFruitDonationFactValue = {
  date: "2025-05-01",
  productType: "Cherries",
  quantity: 1000,
  unit: "lbs",
  county: "San Joaquin",
  valuation: { method: "certificate", qualifiedValue: 2000 },
};
const donation = (slug: string, value: Partial<CaFreshFruitDonationFactValue>) =>
  row("self_employment", makeCaFreshFruitDonationFactKey(slug), { ...DONATION, ...value });

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  scenario: Scenario = base,
) {
  const result = evaluateScenario({
    filing: { id: "form-3814-test", taxYear: scenario.taxYear },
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
  const line = (id: string) => value("form-3814", id);
  const missing = result.forms.get("form-3814")?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3814 who files", () => {
  it("files with graendal's facts, attaches Schedule P (540) and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3814")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("does not file with no FTB 3814 facts, and Form 540 takes no credit", () => {
    const run = evaluate(withoutFreshFruit(base.facts));
    expect(run.files("form-3814")).toBe(false);
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b5_additions")).toBeUndefined();
  });

  it("the explicit decision wins", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_3814", false));
    expect(run.files("form-3814")).toBe(false);
  });

  it("files with a carryover alone and does not ask where a cost was deducted", () => {
    const facts = [
      ...withoutFreshFruit(base.facts),
      row("other", CA_FRESH_FRUIT_KEYS.carryover, 800),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3814")).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.line("0.part2.5_total_available_credit")).toBe(800);
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBeUndefined();
  });

  it("a donation made in 2024 is not on the 2025 form", () => {
    const facts = [
      ...withoutFreshFruit(base.facts),
      donation("old", { date: "2024-12-20" }),
      row("other", CA_FRESH_FRUIT_KEYS.carryover, 0),
    ];
    expect(evaluate(facts).files("form-3814")).toBe(false);
  });
});

describe("FTB 3814 asks", () => {
  it("a donation with no valuation, and Part I to Part II wait", () => {
    const key = makeCaFreshFruitDonationFactKey("peaches-june");
    const original = base.facts.find((each) => each.key === key)!.value as object;
    const run = evaluate(replaced(key, { ...original, valuation: undefined }));
    expect(run.missing).toContain(key);
    expect(run.line("0.part1.row1_qualified_value_col_e")).toBeUndefined();
    expect(run.line("0.part1.row1_product_type_col_b")).toBe("Yellow peaches");
    expect(run.line("0.part2.5_total_available_credit")).toBeUndefined();
  });

  it("where the cost was deducted, while own donations count", () => {
    const run = evaluate(without(CA_FRESH_FRUIT_KEYS.deduction));
    expect(run.missing).toContain(CA_FRESH_FRUIT_KEYS.deduction);
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBeUndefined();
    expect(run.line("0.part2.2_credit_at_15_percent")).toBe(3748);
  });

  it("the 2024 carryover", () => {
    expect(evaluate(without(CA_FRESH_FRUIT_KEYS.carryover)).missing).toContain(
      CA_FRESH_FRUIT_KEYS.carryover,
    );
  });

  it("a K-1 row with no credit", () => {
    const key = makeCaFreshFruitPassThroughFactKey("kings-canyon-packers");
    const run = evaluate(replaced(key, { entityName: "Kings Canyon Packers LP", entityId: "1" }));
    expect(run.missing).toContain(key);
    expect(run.line("0.part2.3_pass_through_credit")).toBeUndefined();
  });
});

describe("FTB 3814 Part I rows", () => {
  it("prints the donations by date and leaves the later rows blank", () => {
    const facts = [...base.facts, donation("first", { date: "2025-01-15" })];
    const run = evaluate(facts);
    expect(run.line("0.part1.row1_donation_date_col_a")).toBe("01/15/2025");
    expect(run.line("0.part1.row1_quantity_donated_col_c")).toBe("1000 lbs");
    expect(run.line("0.part1.row1_county_location_col_d")).toBe("San Joaquin");
    expect(run.line("0.part1.row2_donation_date_col_a")).toBe("06/12/2025");
    expect(run.line("0.part1.row7_donation_date_col_a")).toBeUndefined();
    expect(run.line("0.part1.2_total_qualified_value")).toBe(26986);
  });

  it("21 donations fill rows a to u", () => {
    const facts = [
      ...withoutFreshFruit(base.facts),
      ...Array.from({ length: 21 }, (_, index) => donation(`d${index}`, {})),
      row("other", CA_FRESH_FRUIT_KEYS.carryover, 0),
      row("self_employment", CA_FRESH_FRUIT_KEYS.deduction, { deductedOn: "schedule_f" }),
    ];
    const run = evaluate(facts);
    expect(run.line("0.part1.row21_qualified_value_col_e")).toBe(2000);
    expect(run.line("0.part1.2_total_qualified_value")).toBe(42000);
  });

  it("22 donations take a second copy: the first prints 21 rows, Part II adds all 22", () => {
    const facts = [
      ...base.facts,
      ...Array.from({ length: 17 }, (_, index) => donation(`d${index}`, {})),
    ];
    const run = evaluate(facts);
    // By date: the 17 May donations, then June to September; November's is the 22nd.
    expect(run.line("0.part1.row21_product_type_col_b")).toBe("Bell peppers");
    // Copy 1 line 2: 17 × 2,000 + 6,400 + 5,070 + 5,520 + 2,613.75, rounded once.
    expect(run.line("0.part1.2_total_qualified_value")).toBe(53604);
    // Part II line 1: every row, the almonds (5,382) on copy 2 too.
    expect(run.line("0.part2.1_qualified_donation_value")).toBe(58986);
    expect(run.line("0.part2.2_credit_at_15_percent")).toBe(8848);
    expect(typeof run.line("0.part2.6a_credit_claimed")).toBe("number");
    expect(typeof run.value("form-540", "line.43_credit_amount")).toBe("number");
  });

  it("the copies: one for each 21 donations, copy 2 prints the 22nd", () => {
    expect(form3814CopyCount(0)).toBe(1);
    expect(form3814CopyCount(21)).toBe(1);
    expect(form3814CopyCount(22)).toBe(2);
    expect(form3814CopyCount(43)).toBe(3);
    const rows = Array.from({ length: 22 }, (_, index) => index);
    expect(donationsOnCopy(rows, 0)).toHaveLength(21);
    expect(donationsOnCopy(rows, 1)).toEqual([21]);
  });
});

describe("FTB 3814 Part II and Schedule P (540)", () => {
  it("line 6a is Schedule P (540) line 6 column (b), and line 7 carries the rest", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("238");
    expect(run.value("schedule-p", "2.part3.6_credit_amount_col_a")).toBe(5810);
    expect(run.line("0.part2.6a_credit_claimed")).toBe(4899);
    expect(run.line("0.part2.6b_total_credit_assigned")).toBe(0);
    expect(run.line("0.part2.6c_credit_elected_refundable")).toBe(0);
    expect(run.line("0.part2.7_credit_carryover_future_years")).toBe(911);
    expect(run.value("form-540", "line.43_credit_code")).toBe("238");
    expect(run.value("form-540", "line.43_credit_amount")).toBe(4899);
  });

  it("with Schedule P (540) decided off, line 6a is a gap", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_schedule_p", false));
    expect(isGap(run.field("form-3814", "0.part2.6a_credit_claimed"))).toBe(true);
  });

  it("a disregarded single member LLC makes line 6a a gap", () => {
    const run = evaluate(
      replaced(CA_FRESH_FRUIT_KEYS.deduction, {
        deductedOn: "schedule_f",
        throughDisregardedSmllc: true,
      }),
    );
    const claimed = run.field("form-3814", "0.part2.6a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("single member LLC");
    expect(run.line("0.part2.5_total_available_credit")).toBe(5810);
  });

  it("goes on Schedule P (540) Section A2 before FTB 3547's credit (the DECISION)", () => {
    const facts = [
      ...base.facts,
      row("self_employment", CA_AG_TRANSPORT_KEYS.costs, {
        method: "actual",
        actualCosts: 1000,
        deductedOn: "schedule_f",
        hasDoneeCertificate: true,
      }),
      row("other", CA_AG_TRANSPORT_KEYS.carryover, 0),
    ];
    const run = evaluate(facts);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("238");
    expect(run.value("schedule-p", "2.part3.7_credit_code")).toBe("204");
    expect(run.line("0.part2.6a_credit_claimed")).toBe(
      run.value("schedule-p", "2.part3.6_credit_used_col_b"),
    );
    expect(run.value("schedule-p", "2.part3.6_tax_balance_col_c")).toBe(0);
    // The tax over TMT is used up on line 6, so code 204 is carried in full.
    expect(run.value("form-3547", "0.line.7a_credit_claimed")).toBe(0);
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBe(3748 + 500);
  });
});

describe("FTB 3814 and the deduction for the same items", () => {
  it("Schedule F: Schedule CA line 6 column C takes line 2; line 5 column C leaves out K-1 line 3", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBe(3748);
    expect(run.value("schedule-ca", "0.line.b5_additions")).toBeUndefined();
    expect(run.value("form-540", "line.16_ca_adjustments_additions")).toBe(3748);
  });

  it("the carryover does not reduce this year's deduction (the DECISION)", () => {
    const run = evaluate(replaced(CA_FRESH_FRUIT_KEYS.carryover, 9000));
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBe(3748);
    expect(run.line("0.part2.5_total_available_credit")).toBe(13360);
  });

  it("not deducted: no column C amount for line 2", () => {
    const run = evaluate(replaced(CA_FRESH_FRUIT_KEYS.deduction, { deductedOn: "not_deducted" }));
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBeUndefined();
    expect(run.value("schedule-ca", "0.line.b5_additions")).toBeUndefined();
  });

  it("a charitable deduction (Schedule A): Schedule CA line 12 column B is a named gap", () => {
    const run = evaluate(replaced(CA_FRESH_FRUIT_KEYS.deduction, { deductedOn: "schedule_a" }));
    const line12 = run.field("schedule-ca", "5.page2.charity_12_subtractions");
    expect(isGap(line12)).toBe(true);
    expect(reasonOf(line12)).toContain("FTB 3814");
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBeUndefined();
  });

  it("Schedule C (haviar): Schedule CA line 3 column C takes line 2", () => {
    const result = evaluateScenario({
      filing: { id: "haviar-test", taxYear: haviarScenario.taxYear },
      facts: haviarScenario.facts,
      decisions: haviarScenario.decisions,
      authEmail: null,
    });
    const line3 = result.forms
      .get("schedule-ca")
      ?.fields.find((each) => each.fieldId === "schedule-ca.0.line.b3_additions")?.result;
    expect(line3?.ok && line3.value).toBe(4289);
  });
});

describe("FTB 3814 and Schedule S (haviar)", () => {
  it("line 2 is Form 540 line 35 less the FTB 3814 credit", () => {
    const scenario: Scenario = haviarScenario;
    const result = evaluateScenario({
      filing: { id: "haviar-s", taxYear: scenario.taxYear },
      facts: scenario.facts,
      decisions: scenario.decisions,
      authEmail: null,
    });
    const value = (formId: string, id: string) => {
      const found = result.forms
        .get(formId)
        ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    expect(value("form-540", "line.35_total_tax_after_credits")).toBe(5232);
    expect(value("form-3814", "0.part2.6a_credit_claimed")).toBe(4289);
    expect(value("schedule-s", "0.line.2_california_tax_liability")).toBe(943);
  });
});

describe("law audit: 3814-F1 (Schedule P Section A2 line 9)", () => {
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

  it("places code 238 on Schedule P (540) Section A2 line 9 when three Section A2 credits precede it", () => {
    const facts = [
      ...base.facts,
      row("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row("other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
    ];
    const run = evaluate(facts);
    expect(run.value("schedule-p", "2.part3.6_credit_code")).toBe("223");
    expect(run.value("schedule-p", "2.part3.7_credit_code")).toBe("237");
    expect(run.value("schedule-p", "2.part3.8_credit_code")).toBe("244");
    expect(run.value("schedule-p", "2.part3.9_credit_code")).toBe("238");
    expect(run.value("schedule-p", "2.part3.9_credit_amount_col_a")).toBe(5810);
    expect(run.value("schedule-p", "2.part3.9_credit_used_col_b")).toBe(4299);
    expect(run.value("schedule-p", "2.part3.9_credit_carryover_col_d")).toBe(1511);
    expect(run.line("0.part2.6a_credit_claimed")).toBe(4299);
    expect(run.line("0.part2.7_credit_carryover_future_years")).toBe(1511);
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(100 + 200 + 300 + 4299);
  });

  it("reports a continuation-statement gap when four Section A2 credits precede code 238", () => {
    const facts = [
      ...base.facts,
      row("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row("other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 400),
    ];
    const run = evaluate(facts);
    const claimed = run.field("form-3814", "0.part2.6a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("lines 6 to 9");
  });
});

describe("law audit: 3814-F2 (7-year carryover expiration guard)", () => {
  const pre2019With2017 = [
    row("other", CA_FRESH_FRUIT_KEYS.carryoverPre2019, true),
    row("other", CA_FRESH_FRUIT_KEYS.carryoverIncludes2017, true),
  ];

  it("asks whether a carryover before 2019 includes 2017 credit, and line 4 waits", () => {
    const run = evaluate([...base.facts, row("other", CA_FRESH_FRUIT_KEYS.carryoverPre2019, true)]);
    expect(run.missing).toEqual([CA_FRESH_FRUIT_KEYS.carryoverIncludes2017]);
    expect(run.line("0.part2.4_credit_carryover_prior_year")).toBeUndefined();
    expect(isGap(run.field("form-3814", "0.part2.4_credit_carryover_prior_year"))).toBe(false);
  });

  it("takes a carryover of 2018 credit in full: its seven years run through 2025", () => {
    const run = evaluate([
      ...base.facts,
      row("other", CA_FRESH_FRUIT_KEYS.carryoverPre2019, true),
      row("other", CA_FRESH_FRUIT_KEYS.carryoverIncludes2017, false),
    ]);
    expect(run.missing).toEqual([]);
    expect(run.line("0.part2.4_credit_carryover_prior_year")).toBe(1450);
    expect(run.line("0.part2.5_total_available_credit")).toBe(5810);
  });

  it("asks the 2017 part and the limitation answer; line 4 leaves out the expired part", () => {
    const waits = evaluate([...base.facts, ...pre2019With2017]);
    expect(waits.missing).toEqual([
      CA_FRESH_FRUIT_KEYS.carryover2017Part,
      CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn,
    ]);
    expect(waits.line("0.part2.2_credit_at_15_percent")).toBe(3748);
    expect(waits.value("schedule-ca", "0.line.b6_additions")).toBe(3748);
    expect(waits.line("0.part2.4_credit_carryover_prior_year")).toBeUndefined();
    expect(isGap(waits.field("form-3814", "0.part2.4_credit_carryover_prior_year"))).toBe(false);

    // $450 of the $1,450 is 2017 credit, and no limitation denied credit: it ended in 2024.
    const expired = evaluate([
      ...base.facts,
      ...pre2019With2017,
      row("other", CA_FRESH_FRUIT_KEYS.carryover2017Part, 450),
      row("other", CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn, false),
    ]);
    expect(expired.missing).toEqual([]);
    expect(expired.line("0.part2.4_credit_carryover_prior_year")).toBe(1000);
    expect(expired.line("0.part2.5_total_available_credit")).toBe(5360);
  });

  it("keeps the 2017 credit a limitation denied: its period runs into 2025", () => {
    const asks = evaluate([
      ...base.facts,
      ...pre2019With2017,
      row("other", CA_FRESH_FRUIT_KEYS.carryover2017Part, 450),
      row("other", CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn, true),
    ]);
    expect(asks.missing).toEqual([CA_FRESH_FRUIT_KEYS.carryover2017Extended]);
    const run = evaluate([
      ...base.facts,
      ...pre2019With2017,
      row("other", CA_FRESH_FRUIT_KEYS.carryover2017Part, 450),
      row("other", CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn, true),
      row("other", CA_FRESH_FRUIT_KEYS.carryover2017Extended, 200),
    ]);
    expect(run.line("0.part2.4_credit_carryover_prior_year")).toBe(1200);
    expect(run.line("0.part2.5_total_available_credit")).toBe(5560);
  });

  it("a carryover that is all expired 2017 credit: line 4 is 0 and Schedule S line 2 computes (haviar)", () => {
    const facts = [
      ...haviarScenario.facts.filter((each) => each.key !== CA_FRESH_FRUIT_KEYS.carryover),
      row("other", CA_FRESH_FRUIT_KEYS.carryover, 1000),
      ...pre2019With2017,
      row("other", CA_FRESH_FRUIT_KEYS.carryover2017Part, 1000),
      row("other", CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn, false),
    ];
    const run = evaluate(facts, haviarScenario.decisions, haviarScenario);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(4289);
    expect(run.line("0.part2.4_credit_carryover_prior_year")).toBe(0);
    expect(isGap(run.field("schedule-s", "0.line.2_california_tax_liability"))).toBe(false);
  });

  it("allows carryover when carryoverPre2019 is false and ignores the flag when carryover is 0", () => {
    const allowed = evaluate([
      ...base.facts,
      row("other", CA_FRESH_FRUIT_KEYS.carryoverPre2019, false),
    ]);
    expect(allowed.missing).toEqual([]);
    expect(allowed.line("0.part2.4_credit_carryover_prior_year")).toBe(1450);

    const zero = evaluate([
      ...replaced(CA_FRESH_FRUIT_KEYS.carryover, 0),
      row("other", CA_FRESH_FRUIT_KEYS.carryoverPre2019, true),
    ]);
    expect(zero.line("0.part2.4_credit_carryover_prior_year")).toBe(0);
    expect(zero.line("0.part2.5_total_available_credit")).toBe(4360);
  });
});

describe("law audit: 3814-F3 (California header name on RDP joint return)", () => {
  it("prints both partners' names on a joint California RDP return filed Single federally", () => {
    const facts = [
      ...base.facts,
      row("filing_status", CA_FILING_STATUS_KEY, "married_filing_jointly"),
      row("identity", SPOUSE_KEYS.firstName, "Aiel"),
      row("identity", SPOUSE_KEYS.lastName, "Sorvane"),
    ];
    const run = evaluate(facts);
    expect(run.value("form-3814", "0.header.name_on_return")).toBe(
      "Graendal Sorvane & Aiel Sorvane",
    );
    expect(isGap(run.field("form-3814", "0.part2.1_qualified_donation_value"))).toBe(true);
  });
});

describe("law audit: 3814-F4 (Schedule CA deduction reduction capped at deductedCost)", () => {
  it("caps Schedule CA line 6 col C at actual deductedCost when provided", () => {
    const run = evaluate(
      replaced(CA_FRESH_FRUIT_KEYS.deduction, {
        deductedOn: "schedule_f",
        deductedCost: 2000,
      }),
    );
    expect(run.line("0.part2.2_credit_at_15_percent")).toBe(3748);
    expect(run.value("schedule-ca", "0.line.b6_additions")).toBe(2000);
  });

  it("caps Schedule CA line 3 col C at actual deductedCost on a Schedule C return (haviar)", () => {
    const facts = haviarScenario.facts.map((each) =>
      each.key === CA_FRESH_FRUIT_KEYS.deduction
        ? { ...each, value: { deductedOn: "schedule_c", deductedCost: 1200 } }
        : each,
    );
    const run = evaluate(facts, haviarScenario.decisions, haviarScenario);
    expect(run.line("0.part2.2_credit_at_15_percent")).toBe(4289);
    expect(run.value("schedule-ca", "0.line.b3_additions")).toBe(1200);
  });
});

describe("law audit: 3814-F9 (no Schedule CA line 5 double-count for pass-through K-1 credit)", () => {
  it("does not double-count line 3 on Schedule CA line 5 col C when California K-1 col (c) is stated", () => {
    const k1: PartnershipK1FactValue = {
      form: "1065",
      entityName: "Kings Canyon Packers LP",
      entityEin: "94-7654321",
      partnerType: "general",
      boxes: [{ box: "1", amount: 20000 }],
    };
    const holding: K1HoldingFactValue = {
      materiallyParticipated: true,
      californiaScheduleEAdjustment: 612,
    };
    const facts = [
      ...withoutFreshFruit(base.facts),
      row("state_local_tax", makeCaFreshFruitPassThroughFactKey("kings-canyon-packers"), {
        entityName: "Kings Canyon Packers LP",
        entityId: "202310449126",
        credit: 612.35,
      }),
      row("other", CA_FRESH_FRUIT_KEYS.carryover, 0),
      row("k1", makePartnershipK1FactKey("kings-canyon-packers"), k1),
      row("k1", makeK1HoldingFactKey("kings-canyon-packers"), holding),
    ];
    const run = evaluate(facts);
    expect(run.line("0.part2.3_pass_through_credit")).toBe(612);
    expect(run.value("schedule-ca", "0.line.b5_additions")).toBe(612);
  });

  it("does not block Schedule CA line 5 on an FTB 3801 return with a pass-through K-1 credit (kiruna)", () => {
    const facts = [
      ...kirunaScenario.facts,
      row("state_local_tax", makeCaFreshFruitPassThroughFactKey("passive-packers"), {
        entityName: "Passive Packers LP",
        entityId: "202310449127",
        credit: 500,
      }),
      row("other", CA_FRESH_FRUIT_KEYS.carryover, 0),
    ];
    const run = evaluate(facts, kirunaScenario.decisions, kirunaScenario);
    expect(run.files("form-3801")).toBe(true);
    expect(run.files("form-3814")).toBe(true);
    expect(isGap(run.field("schedule-ca", "0.line.b5_additions"))).toBe(false);
  });
});
