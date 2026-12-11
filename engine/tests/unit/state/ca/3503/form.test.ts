/*
 * FTB 3503 on a whole return: who files, what it asks, line 7a with and
 * without Schedule P (540), the gaps, Form 540 line 43, Schedule CA (540)
 * line 12 column B, and "no facts, nothing changes". The synthetic kari
 * scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_CREDIT_LIMITATION_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  CA_NATURAL_HERITAGE_KEYS,
  isCaNaturalHeritageContributionFactKey,
  isCaNaturalHeritagePassThroughFactKey,
  makeCaNaturalHeritageContributionFactKey,
  makeCaNaturalHeritagePassThroughFactKey,
  makeNoncashGiftFactKey,
  type CaNaturalHeritageContributionFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { isGap } from "../../../../../src/federal/3800/cells.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { LINE_12_SUBTRACTIONS_GAP } from "../../../../../src/state/ca/schedule-ca/naturalHeritage.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { annouraScenario } from "../../../../scenarios/synthetic/annoura/index.js";
import { kariScenario as base } from "../../../../scenarios/synthetic/kari/index.js";

const GIFT_KEY = makeNoncashGiftFactKey("deer-creek-parcel");
const CONTRIBUTION_KEY = makeCaNaturalHeritageContributionFactKey("deer-creek");
const PASS_THROUGH_KEY = makeCaNaturalHeritagePassThroughFactKey("bear-river");

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withDecisions = (changes: Record<string, unknown>, decisions = base.decisions) => [
  ...decisions.filter((each) => !(each.decisionKey in changes)),
  ...Object.entries(changes)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => decision(key, value)),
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

const isHeritageKey = (key: string) =>
  key === CA_NATURAL_HERITAGE_KEYS.carryover ||
  isCaNaturalHeritageContributionFactKey(key) ||
  isCaNaturalHeritagePassThroughFactKey(key);

const baseFact = (key: string) => base.facts.find((fact) => fact.key === key) as TaxFactRow;
const contributionValue = baseFact(CONTRIBUTION_KEY)
  .value as CaNaturalHeritageContributionFactValue;

/* The base facts with some keys dropped and some rows added or replaced. */
function facts(opts: { drop?: (key: string) => boolean; add?: TaxFactRow[] }): TaxFactRow[] {
  const added = new Set((opts.add ?? []).map((fact) => fact.key));
  const kept = base.facts.filter(
    (fact) => !(opts.drop?.(fact.key) ?? false) && !added.has(fact.key),
  );
  return [...kept, ...(opts.add ?? [])];
}

const contribution = (
  changes: Partial<CaNaturalHeritageContributionFactValue>,
  slug = "deer-creek",
) =>
  row("charitable", makeCaNaturalHeritageContributionFactKey(slug), {
    ...contributionValue,
    ...changes,
  });

function evaluate(factRows: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3503-test", taxYear: base.taxYear },
    facts: factRows,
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
  const line = (id: string) => value("form-3503", `0.line.${id}`);
  const form540 = (id: string) => value("form-540", `line.${id}`);
  const missing = result.forms.get("form-3503")?.missingInputs ?? [];
  return { files, field, value, line, form540, missing };
}

const reasonOf = (result: unknown) =>
  (result as { unsupported?: boolean; reason?: string } | undefined)?.unsupported === true
    ? ((result as { reason: string }).reason ?? "")
    : "";

describe("FTB 3503 who files", () => {
  it("files with the kari contribution and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3503")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("files with a carryover alone, or a pass-through credit alone", () => {
    const carryover = evaluate(
      facts({ drop: (key) => isHeritageKey(key) && key !== CA_NATURAL_HERITAGE_KEYS.carryover }),
    );
    expect(carryover.files("form-3503")).toBe(true);
    expect(carryover.line("1_fair_market_value")).toBeUndefined();
    expect(carryover.line("6_total_available_credit")).toBe(6250);
    const passThrough = evaluate(
      facts({ drop: (key) => isHeritageKey(key) && key !== PASS_THROUGH_KEY }),
    );
    expect(passThrough.files("form-3503")).toBe(true);
    expect(passThrough.missing).toEqual([CA_NATURAL_HERITAGE_KEYS.carryover]);
  });

  it("does not file with no inputs, with a carryover of 0, or when the decision says no", () => {
    expect(evaluate(facts({ drop: isHeritageKey })).files("form-3503")).toBe(false);
    const zero = facts({
      drop: isHeritageKey,
      add: [row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 0)],
    });
    expect(evaluate(zero).files("form-3503")).toBe(false);
    const declined = withDecisions({ "decisions.scope.must_file_3503": false });
    expect(evaluate(base.facts, declined).files("form-3503")).toBe(false);
  });

  it("does not file without a California return", () => {
    const run = evaluate(base.facts, withDecisions({ "decisions.scope.must_file_ca_540": false }));
    expect(run.files("form-3503")).toBe(false);
  });
});

describe("FTB 3503 asks", () => {
  it("asks for the carryover, a contribution's missing entry and the gift it names", () => {
    const run = evaluate(
      facts({
        drop: (key) => key === CA_NATURAL_HERITAGE_KEYS.carryover || key === GIFT_KEY,
        add: [contribution({ wcbId: "" })],
      }),
    );
    expect(run.missing).toEqual([CONTRIBUTION_KEY, GIFT_KEY, CA_NATURAL_HERITAGE_KEYS.carryover]);
    expect(run.line("6_total_available_credit")).toBeUndefined();
  });

  it("asks for the gift again while it does not state the credit it brings back", () => {
    const gift = baseFact(GIFT_KEY);
    const { stateTaxCredit: _credit, ...withoutCredit } = gift.value as Record<string, unknown>;
    const run = evaluate(facts({ add: [{ ...gift, value: withoutCredit }] }));
    expect(run.missing).toEqual([GIFT_KEY]);
    expect(run.value("schedule-ca", "5.page2.charity_12_subtractions")).toBeUndefined();
  });

  it("asks for the gift again while its credit is not line 2: the part line 7a uses, or 0", () => {
    const gift = baseFact(GIFT_KEY);
    const stating = (stateTaxCredit: number) =>
      evaluate(facts({ add: [{ ...gift, value: { ...(gift.value as object), stateTaxCredit } }] }));
    for (const wrong of [23936, 0]) {
      const run = stating(wrong);
      expect(run.missing).toEqual([GIFT_KEY]);
      expect(run.value("schedule-ca", "5.page2.charity_12_subtractions")).toBeUndefined();
    }
    // Within $1 of line 2 (82,500) is rounding: the deduction is taken out.
    const close = stating(82500.4);
    expect(close.missing).toEqual([]);
    expect(close.value("schedule-ca", "5.page2.charity_12_subtractions")).toBe(67500);
  });

  it("asks nothing about a gift when the property is not deducted federally", () => {
    const run = evaluate(
      facts({ drop: (key) => key === GIFT_KEY, add: [contribution({ federalGiftFactKey: null })] }),
    );
    expect(run.missing).toEqual([]);
  });
});

describe("FTB 3503 lines", () => {
  it("kari: every line, the credit limited by the tax, the rest carried", () => {
    const run = evaluate(base.facts);
    const tax = run.form540("35_total_tax_after_credits") as number;
    expect(run.line("1_fair_market_value")).toBe(150000);
    expect(run.line("2_current_year_credit")).toBe(82500);
    expect(run.line("3_pass_through_credit_k1")).toBe(4401);
    expect(run.line("4_total_current_year_credit")).toBe(86901);
    expect(run.line("5_credit_carryover_prior_year")).toBe(6250);
    expect(run.line("6_total_available_credit")).toBe(93151);
    expect(run.line("7a_credit_claimed")).toBe(tax);
    expect(run.line("7b_total_credit_assigned")).toBe(0);
    expect(run.line("7c_credit_elected_refundable")).toBe(0);
    expect(run.line("8_credit_carryover_future_years")).toBe(93151 - tax);
    // One credit, no AMT: Schedule P (540) does not file (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).
    expect(run.files("schedule-p")).toBe(false);
    expect(run.form540("43_credit_code")).toBe("213");
    expect(run.form540("43_credit_amount")).toBe(tax);
    expect(run.form540("48_tax_after_credits")).toBe(0);
  });

  it("a credit smaller than the tax is used whole and carries nothing", () => {
    const run = evaluate(
      facts({ drop: (key) => isHeritageKey(key) && key !== CA_NATURAL_HERITAGE_KEYS.carryover }),
    );
    const tax = run.form540("35_total_tax_after_credits") as number;
    expect(run.line("7a_credit_claimed")).toBe(6250);
    expect(run.line("8_credit_carryover_future_years")).toBe(0);
    expect(run.form540("48_tax_after_credits")).toBe(tax - 6250);
  });

  it("without Schedule P (540) line 7a takes the tax left", () => {
    const decisions = withDecisions({
      "decisions.itemize_vs_standard": "standard",
      "decisions.scope.must_file_schedule_a": null,
    });
    const run = evaluate(
      facts({ drop: (key) => key === GIFT_KEY, add: [contribution({ federalGiftFactKey: null })] }),
      decisions,
    );
    expect(run.files("schedule-p")).toBe(false);
    const tax = run.form540("35_total_tax_after_credits") as number;
    expect(run.line("7a_credit_claimed")).toBe(tax);
    expect(run.form540("43_credit_amount")).toBe(tax);
  });
});

describe("FTB 3503 gaps", () => {
  it("a second contribution needs a second form", () => {
    const run = evaluate(
      facts({ add: [contribution({ wcbId: "WCB-2", fairMarketValue: 1000 }, "second")] }),
    );
    expect(reasonOf(run.field("form-3503", "0.line.1_fair_market_value"))).toMatch(/separate form/);
    expect(reasonOf(run.field("form-3503", "0.line.6_total_available_credit"))).toMatch(
      /separate form/,
    );
  });

  it("a contribution accepted in another year is a gap", () => {
    const run = evaluate(facts({ add: [contribution({ acceptedDate: "12/02/2024" })] }));
    expect(reasonOf(run.field("form-3503", "0.line.2_current_year_credit"))).toMatch(
      /not accepted in 2025/,
    );
  });

  it("tax above $5,000,000 makes lines 7a and 7c gaps: the business credit limit can bind", () => {
    const w2 = base.facts.find((fact) => fact.category === "wages") as TaxFactRow;
    const value = w2.value as Record<string, unknown>;
    const rich = { ...w2, value: { ...value, box1: 60_000_000, box16: 60_000_000 } };
    const run = evaluate(facts({ add: [rich] }));
    expect(run.form540("35_total_tax_after_credits") as number).toBeGreaterThan(5_000_000);
    expect(reasonOf(run.field("form-3503", "0.line.7a_credit_claimed"))).toMatch(/\$5,000,000/);
    expect(reasonOf(run.field("form-3503", "0.line.7c_credit_elected_refundable"))).toMatch(
      /\$5,000,000/,
    );
  });

  it("gifts over 50% of federal AGI make Schedule CA line 12 column B a gap", () => {
    // Cash of $180,000 to 50% limit organizations: the federal 60% limit allows all of it, over half of AGI.
    const run = evaluate(facts({ add: [row("charitable", "charitable.cash", 180000)] }));
    expect(reasonOf(run.field("schedule-ca", "5.page2.charity_12_subtractions"))).toMatch(
      /50% of federal AGI/,
    );
  });

  it("a pre-2015 carryover: line 5 leaves out the expired part, except what a limitation extended (3503-F3)", () => {
    const carryover = [
      ...facts({ drop: isHeritageKey }),
      row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 5_000),
      row("other", CA_NATURAL_HERITAGE_KEYS.carryoverPre2015, true),
    ];
    const waits = evaluate(carryover);
    expect(waits.missing).toEqual([
      CA_NATURAL_HERITAGE_KEYS.carryoverPre2015Part,
      CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn,
    ]);
    expect(waits.line("5_credit_carryover_prior_year")).toBeUndefined();
    expect(isGap(waits.field("form-3503", "0.line.5_credit_carryover_prior_year"))).toBe(false);

    // $2,000 of the $5,000 is from 2014; no limitation denied credit, so its eight years ended in 2022.
    const expired = evaluate([
      ...carryover,
      row("other", CA_NATURAL_HERITAGE_KEYS.carryoverPre2015Part, 2_000),
      row("other", CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn, false),
    ]);
    expect(expired.missing).toEqual([]);
    expect(expired.line("5_credit_carryover_prior_year")).toBe(3_000);
    expect(expired.line("7a_credit_claimed")).toBe(3_000);

    // A limitation denied it in 2020, 2021 and 2024: $500 of it runs into 2025.
    const denied = [
      ...carryover,
      row("other", CA_NATURAL_HERITAGE_KEYS.carryoverPre2015Part, 2_000),
      row("other", CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn, true),
    ];
    expect(evaluate(denied).missing).toEqual([CA_NATURAL_HERITAGE_KEYS.carryoverPre2015Extended]);
    const extended = evaluate([
      ...denied,
      row("other", CA_NATURAL_HERITAGE_KEYS.carryoverPre2015Extended, 500),
    ]);
    expect(extended.line("5_credit_carryover_prior_year")).toBe(3_500);

    const post2015Run = evaluate([
      ...facts({ drop: isHeritageKey }),
      row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 5_000),
      row("other", CA_NATURAL_HERITAGE_KEYS.carryoverPre2015, false),
    ]);
    expect(post2015Run.missing).toEqual([]);
    expect(post2015Run.line("5_credit_carryover_prior_year")).toBe(5_000);
    expect(post2015Run.line("7a_credit_claimed")).toBe(5_000);

    const zeroCarryover = evaluate(
      facts({
        add: [
          row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 0),
          row("other", CA_NATURAL_HERITAGE_KEYS.carryoverPre2015, true),
        ],
      }),
    );
    expect(zeroCarryover.line("5_credit_carryover_prior_year")).toBe(0);
  });
});

/*
 * The limit on a credit through a disregarded entity
 * (ca-3503-form-2025::sec::d-limitations::b02, ::b03; ca-rtc-2025::sec::s17039::g-2):
 * the stated tax on the LLC's income caps line 7a, and the rest carries over
 * on line 8 (::g-3). 3503-F2.
 */
describe("FTB 3503 credit through a disregarded entity", () => {
  const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
  const llcTax = (...taxes: number[]) =>
    row(
      "state_local_tax",
      LLC_KEY,
      taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
    );
  const carryoverRun = (throughLlc: boolean, ...extra: TaxFactRow[]) =>
    evaluate([
      ...facts({ drop: isHeritageKey }),
      row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 10_000),
      row("other", CA_NATURAL_HERITAGE_KEYS.carryoverDisregardedEntity, throughLlc),
      ...extra,
    ]);

  it("waits for the tax on the LLC's income and asks for it", () => {
    const run = carryoverRun(true);
    expect(run.missing).toEqual([LLC_KEY]);
    expect(run.line("6_total_available_credit")).toBe(10_000);
    expect(isGap(run.field("form-3503", "0.line.7a_credit_claimed"))).toBe(false);
    expect(run.line("7a_credit_claimed")).toBeUndefined();
    expect(run.form540("43_credit_amount")).toBeUndefined();
  });

  it("takes only the tax on the LLC's income when it is below the credit", () => {
    const run = carryoverRun(true, llcTax(4_000));
    expect(run.missing).toEqual([]);
    expect(run.line("7a_credit_claimed")).toBe(4_000);
    expect(run.line("8_credit_carryover_future_years")).toBe(6_000);
    expect(run.form540("43_credit_amount")).toBe(4_000);
  });

  it("takes the whole credit when the tax on the LLC's income is above it", () => {
    const run = carryoverRun(true, llcTax(15_000));
    expect(run.line("7a_credit_claimed")).toBe(10_000);
    expect(run.line("8_credit_carryover_future_years")).toBe(0);
  });

  it("a contribution through the LLC: only line 2 is limited, lines 3 and 5 are not", () => {
    const run = evaluate(
      facts({ add: [contribution({ throughDisregardedEntity: true }), llcTax(5_000)] }),
    );
    const tax = run.form540("35_total_tax_after_credits") as number;
    // Line 6 is $93,151, of which line 2's $82,500 is the LLC's: at most $93,151 - $77,500.
    expect(tax).toBeGreaterThan(15_651);
    expect(run.line("7a_credit_claimed")).toBe(15_651);
    expect(run.line("8_credit_carryover_future_years")).toBe(77_500);
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = carryoverRun(true, llcTax(4_000, 2_000));
    expect(reasonOf(run.field("form-3503", "0.line.7a_credit_claimed"))).toContain(
      "more than one disregarded single member LLC",
    );
  });

  it("asks nothing and changes nothing with no LLC", () => {
    const run = carryoverRun(false, llcTax(4_000));
    expect(run.missing).toEqual([]);
    expect(run.line("7a_credit_claimed")).toBe(10_000);
  });
});

describe("FTB 3503 header", () => {
  it("names both partners on a joint California return of registered domestic partners (3503-F4)", () => {
    const run = evaluate(
      [
        ...annouraScenario.facts,
        {
          ...row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 1000),
          userId: annouraScenario.userId,
          taxYear: annouraScenario.taxYear,
        },
      ],
      annouraScenario.decisions,
    );
    expect(run.files("form-3503")).toBe(true);
    expect(run.value("form-3503", "0.header.name_on_return")).toBe(
      "Annoura Selwyn & Alliandre Tremaine",
    );
  });
});

/*
 * schedule-ca-F44: "California law limits the amount of qualified conservation
 * contribution deductions to no more than 30% of federal AGI"
 * (ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01).
 * kari's $67,500 land is capital gain property at 30%; a conservation easement
 * joins it there for California.
 */
describe("schedule-ca-F44: a conservation easement next to the FTB 3503 land", () => {
  const easement = (fairMarketValue: number) =>
    row("charitable", makeNoncashGiftFactKey("ridge-easement"), {
      ...(baseFact(GIFT_KEY).value as Record<string, unknown>),
      propertyType: "conservation",
      description: "Conservation easement on 20 acres of ridge land",
      costBasis: 5000,
      fairMarketValue,
      stateTaxCredit: undefined,
    });

  it("$20,000: $87,500 is under 30% of the $320,000 AGI, so column B stays the land's $67,500", () => {
    const run = evaluate(facts({ add: [easement(20000)] }));
    expect(run.value("schedule-a", "0.line.12_gifts_other_than_cash")).toBe(87500);
    expect(run.value("schedule-ca", "5.page2.charity_12_subtractions")).toBe(67500);
  });

  it("$40,000: $107,500 is over $96,000, but the land leaves California's worksheet: the $40,000 easement fits under 30%, so column B stays $67,500", () => {
    const run = evaluate(facts({ add: [easement(40000)] }));
    expect(run.value("schedule-a", "0.line.12_gifts_other_than_cash")).toBe(107500);
    expect(run.value("schedule-ca", "5.page2.charity_12_subtractions")).toBe(67500);
  });

  it("$120,000: federal allows $157,000, California $96,000 (30%): column B is $61,000", () => {
    const run = evaluate(facts({ add: [easement(120000)] }));
    // Federal: the land $67,500 at 30%, the easement up to 50% less the $3,000 cash and the land, $89,500.
    expect(run.value("schedule-a", "0.line.12_gifts_other_than_cash")).toBe(157000);
    // California: the land is out (the credit), the easement at 30% of $320,000.
    expect(run.value("schedule-ca", "5.page2.charity_12_subtractions")).toBe(61000);
    expect(run.value("schedule-ca", "5.page2.charity_14_subtractions")).toBe(61000);
  });
});

describe("Schedule CA (540) and the federal deduction", () => {
  it("line 12 column B takes out the land's federal deduction, which the credit reduced", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-a", "0.line.12_gifts_other_than_cash")).toBe(67500);
    expect(run.value("schedule-ca", "5.page2.charity_12_subtractions")).toBe(67500);
    expect(run.value("schedule-ca", "5.page2.charity_14_subtractions")).toBe(67500);
  });

  it("federal 30% limit capping Schedule A line 12 with other noncash gifts: California allows the stock, so column B is only $10,000 (3503-F1)", () => {
    const w2 = base.facts.find((fact) => fact.category === "wages") as TaxFactRow;
    const w2100k = {
      ...w2,
      value: { ...(w2.value as Record<string, unknown>), box1: 100_000, box16: 100_000 },
    };
    const gift = baseFact(GIFT_KEY);
    const wcbLand100k = {
      ...gift,
      value: {
        ...(gift.value as Record<string, unknown>),
        costBasis: 20_000,
        fairMarketValue: 100_000,
        stateTaxCredit: 55_000,
      },
    };
    const stock20k = row("charitable", makeNoncashGiftFactKey("public-stock"), {
      ...(gift.value as Record<string, unknown>),
      propertyType: "publicly_traded_security",
      description: "Appreciated public stock",
      costBasis: 5_000,
      fairMarketValue: 20_000,
      dateAcquired: "01/15/2020",
      fiftyPercentOrganization: true,
      stateTaxCredit: undefined,
    });
    const run = evaluate(
      facts({
        add: [
          w2100k,
          wcbLand100k,
          stock20k,
          contribution({ fairMarketValue: 100_000 }),
          row("charitable", "charitable.cash", 0),
        ],
      }),
    );
    expect(run.value("schedule-a", "0.line.12_gifts_other_than_cash")).toBe(30_000);
    expect(run.value("schedule-a", "0.line.14_total_gifts")).toBe(30_000);
    // California: the land is out, the $20,000 stock fits under 30% of $100,000: $30,000 less $20,000.
    expect(run.value("schedule-ca", "5.page2.charity_12_subtractions")).toBe(10_000);
    expect(run.value("schedule-ca", "5.page2.charity_14_subtractions")).toBe(10_000);

    // With no other noncash gifts, capping Schedule A line 12 at $30,000 still leaves $0 for CA.
    const wcbOnly = evaluate(
      facts({
        add: [
          w2100k,
          wcbLand100k,
          contribution({ fairMarketValue: 100_000 }),
          row("charitable", "charitable.cash", 0),
        ],
      }),
    );
    expect(wcbOnly.value("schedule-a", "0.line.12_gifts_other_than_cash")).toBe(30_000);
    expect(wcbOnly.value("schedule-ca", "5.page2.charity_12_subtractions")).toBe(30_000);
  });

  it("no FTB 3503 facts, nothing changes: main's reasons and the full deduction", () => {
    const gift = baseFact(GIFT_KEY);
    const { stateTaxCredit: _credit, ...withoutCredit } = gift.value as Record<string, unknown>;
    const run = evaluate(facts({ drop: isHeritageKey, add: [{ ...gift, value: withoutCredit }] }));
    // The land at its full $150,000 is capital gain property: 30% of $320,000 AGI (Pub. 526 Worksheet 2).
    expect(run.value("schedule-a", "0.line.12_gifts_other_than_cash")).toBe(96000);
    expect(reasonOf(run.field("schedule-ca", "5.page2.charity_12_subtractions"))).toBe(
      LINE_12_SUBTRACTIONS_GAP,
    );
    expect(reasonOf(run.field("schedule-ca", "5.page2.charity_14_subtractions"))).toBe(
      "Line 14 col B totals lines 11–13 col B; every upstream row is unsupported.",
    );
    expect(reasonOf(run.field("form-540", "line.43_credit_amount"))).toMatch(/No ingestion path/);
  });
});
