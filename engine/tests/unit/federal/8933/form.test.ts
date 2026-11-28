/*
 * Form 8933 on a whole return: who files, the facility copy, its gaps and
 * answers that wait, the elections the taxpayer makes, and Form 3800 Part
 * III line 1x. The synthetic talene scenario is the base; byar (no carbon
 * oxide facts) shows that nothing changes without them.
 */

import { describe, expect, it } from "vitest";
import {
  makeGeneralBusinessCreditFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type CarbonOxideFacilityFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve3800Info } from "../../../../src/federal/3800/resolveInfo.js";
import { resolve8933ScheduleEInfo } from "../../../../src/federal/8933-schedule-e/resolveInfo.js";
import { PASS_THROUGH_COPY } from "../../../../src/federal/8933/copies.js";
import { carbonOxideSourcesOf } from "../../../../src/federal/8933/form3800.js";
import { resolve8933Info } from "../../../../src/federal/8933/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { byarScenario } from "../../../scenarios/synthetic/byar/index.js";
import {
  ALGAE_ELECTION_KEY,
  dacFacility,
  FACILITY_KEY,
  SALINE_ELECTION_KEY,
  SITE_OPERATOR_KEY,
  STORAGE_OWNER_KEY,
} from "../../../scenarios/synthetic/talene/facts.js";
import { taleneScenario as base } from "../../../scenarios/synthetic/talene/index.js";

const P3 = "2.part3.";
const P4 = "3.part3.";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const isGap = (value: unknown) =>
  (value as { unsupported?: boolean } | undefined)?.unsupported === true;

/* The talene facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const inputsOf = (facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) =>
  makeResolverInputs({ facts, decisions });

const facilityWith = (change: Partial<CarbonOxideFacilityFactValue>) => ({
  ...dacFacility,
  ...change,
});

const firstCopy = (facts: TaxFactRow[]) => resolve8933Info(inputsOf(facts)).form8933Copies![0]!;

const noCarbonOxide = () =>
  factsWith({
    [FACILITY_KEY]: undefined,
    [SALINE_ELECTION_KEY]: undefined,
    [ALGAE_ELECTION_KEY]: undefined,
    [STORAGE_OWNER_KEY]: undefined,
    [SITE_OPERATOR_KEY]: undefined,
  });

const bighorn = row("k1", makePartnershipK1FactKey("bighorn"), {
  form: "1065",
  entityName: "Bighorn Carbon Partners LP",
  entityEin: "00-0089342",
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 1,
  lossPercent: 1,
  capitalPercent: 1,
  boxes: [{ box: "15", code: "AW", amount: 4000 }],
});
const bighornHolding = row("k1", makeK1HoldingFactKey("bighorn"), {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 25000,
});

describe("Form 8933: who files (reporting-based-on-csa-ansi-iso-27916-19::b01, b02)", () => {
  it("files with a facility: one copy, nothing waits", () => {
    const info = resolve8933Info(inputsOf(base.facts));
    expect(info.mustFile?.["form-8933"]?.value).toBe(true);
    expect(info.form8933Copies?.map((copy) => copy.key)).toEqual([FACILITY_KEY]);
    expect(info.missingInputs?.["form-8933"]).toEqual([]);
  });

  it("a DAC facility answers No to line 9 and Yes to line 10, then skips to line 16", () => {
    const cells = firstCopy(base.facts).cells;
    expect(cells["0.line.9_electricity_generating_facility_no"]).toBe(true);
    expect(cells["0.line.10_direct_air_capture_facility_yes"]).toBe(true);
    expect(cells["0.line.11_nature_of_facility"]).toBeUndefined();
  });

  it("a K-1 credit alone files no Form 8933, and Form 3800 line 1x still takes it (general-instructions::b02)", () => {
    const facts = [...noCarbonOxide(), bighorn, bighornHolding];
    expect(resolve8933Info(inputsOf(facts)).mustFile?.["form-8933"]?.value).toBe(false);
    const lines = (resolve3800Info(inputsOf(facts)).form3800Sources?.current ?? []).map(
      (source) => [source.credit.line, source.credit.amount],
    );
    expect(lines).toEqual([["1x", 4000]]);
  });

  it("a K-1 next to a facility files a separate pass-through copy (line-8-2::b01)", () => {
    const copies = resolve8933Info(
      inputsOf([...base.facts, bighorn, bighornHolding]),
    ).form8933Copies!;
    expect(copies.map((copy) => copy.key)).toEqual([FACILITY_KEY, PASS_THROUGH_COPY]);
    expect(copies[1]!.cells[`${P4}8_credit_from_partnerships_s_corporations`]).toBe(4000);
    expect(copies[1]!.cells[`${P4}9_add_lines_6_7f_8`]).toBe(4000);
    expect(copies[1]!.cells["0.line.3_facility_type_entry1"]).toBeUndefined();
  });

  it("the decision false takes the form off and claims nothing on Form 3800", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_8933", false)];
    expect(resolve8933Info(inputsOf(base.facts, decisions)).form8933Copies).toBeUndefined();
    expect(carbonOxideSourcesOf(inputsOf(base.facts, decisions)).sources).toEqual([]);
  });

  it("no carbon oxide facts: the form does not file and Form 3800's sources do not change", () => {
    const inputs = makeResolverInputs(byarScenario);
    expect(resolve8933Info(inputs).mustFile?.["form-8933"]?.value).toBe(false);
    expect(carbonOxideSourcesOf(inputs)).toEqual({ sources: [], missing: [] });
    const lines = (resolve3800Info(inputs).form3800Sources?.current ?? []).map(
      (source) => source.credit.line,
    );
    expect(lines).toEqual(["4b", "4b"]);
  });
});

describe("Form 8933: the increased amount (increased-credit-amount-for-facilities::b02)", () => {
  it("construction from January 29, 2023, with no PWA answer: line 33 waits, lines 1i to 9 are blank", () => {
    const facts = factsWith({
      [FACILITY_KEY]: facilityWith({ prevailingWageAndApprenticeship: undefined }),
    });
    const info = resolve8933Info(inputsOf(facts));
    expect(info.missingInputs?.["form-8933"]).toEqual([FACILITY_KEY]);
    const copy = info.form8933Copies![0]!;
    expect(copy.cells[`${P3}1h_tons_times_rate`]).toBe(39600);
    expect(copy.cells[`${P3}1i_increased_credit_amount`]).toBeUndefined();
    expect(copy.cells[`${P4}9_add_lines_6_7f_8`]).toBeUndefined();
    expect(carbonOxideSourcesOf(inputsOf(facts)).missing).toEqual([FACILITY_KEY]);
  });

  it("construction before January 29, 2023 gets five times with no PWA answer; PWA not met gets one times", () => {
    const early = firstCopy(
      factsWith({
        [FACILITY_KEY]: facilityWith({
          constructionBegan: "2023-01-28",
          prevailingWageAndApprenticeship: undefined,
        }),
      }),
    );
    expect(early.cells["1.line.33_prevailing_wage_apprenticeship_requirement_yes"]).toBe(true);
    expect(early.cells[`${P3}1i_increased_credit_amount`]).toBe(198000);
    const unmet = firstCopy(
      factsWith({ [FACILITY_KEY]: facilityWith({ prevailingWageAndApprenticeship: false }) }),
    );
    expect(unmet.cells[`${P3}1i_increased_credit_amount`]).toBe(39600);
  });

  it("a facility placed in service before 2023 answers No to line 33 and takes the 2018 rates", () => {
    const copy = firstCopy(
      factsWith({
        [FACILITY_KEY]: facilityWith({
          placedInService: "2021-06-01",
          constructionBegan: "2020-03-01",
        }),
      }),
    );
    expect(copy.cells["1.line.33_prevailing_wage_apprenticeship_requirement_no"]).toBe(true);
    expect(copy.cells["1.line.18_equipment_placed_2018_to_2022_yes"]).toBe(true);
    expect(copy.cells[`${P3}1g_credit_rate`]).toBe(46.96);
    expect(copy.cells[`${P3}1i_increased_credit_amount`]).toBe(
      copy.cells[`${P3}1h_tons_times_rate`],
    );
  });
});

describe("Form 8933: gaps", () => {
  it("equipment placed in service before February 9, 2018 has no 2025 rate: the rate lines and line 9 are gaps", () => {
    const copy = firstCopy(
      factsWith({ [FACILITY_KEY]: facilityWith({ placedInService: "2016-06-01" }) }),
    );
    expect(isGap(copy.cells[`${P3}1g_credit_rate`])).toBe(true);
    expect(isGap(copy.cells[`${P4}3k_increased_credit_amount`])).toBe(true);
    expect(isGap(copy.cells[`${P4}9_add_lines_6_7f_8`])).toBe(true);
    expect(copy.cells[`${P3}1f_net_tons_stored`]).toBe("1,100");
  });

  it("bonds on a facility placed in service before 2023 are a gap from line 5a: the section 142 rule has no line", () => {
    const copy = firstCopy(
      factsWith({
        [FACILITY_KEY]: facilityWith({
          placedInService: "2022-06-01",
          constructionBegan: "2021-01-04",
        }),
      }),
    );
    expect(typeof copy.cells[`${P4}4_credit_before_reduction`]).toBe("number");
    expect(isGap(copy.cells[`${P4}5a_tax_exempt_bond_ratio`])).toBe(true);
    expect(isGap(copy.cells[`${P4}6_subtract_5d_from_4`])).toBe(true);
  });

  it("a facility that captures fewer tons than its minimum gets no credit: the credit lines are gaps (how-to-figure-the-credit::b13)", () => {
    const industrial = {
      electricityGenerating: false,
      nature: "ethanol production",
      emissions: { total: 6000, carbonDioxide: 6000, carbonMonoxide: 0 },
      aggregated: false,
    };
    const small = facilityWith({
      directAirCapture: false,
      industrial,
      captured: { total: 5000, carbonDioxide: 5000, carbonMonoxide: 0 },
    });
    const copy = firstCopy(factsWith({ [FACILITY_KEY]: small }));
    expect(copy.cells[`${P3}1f_net_tons_stored`]).toBe("1,100");
    expect(isGap(copy.cells[`${P3}1h_tons_times_rate`])).toBe(true);
    expect(isGap(copy.cells[`${P4}9_add_lines_6_7f_8`])).toBe(true);
    expect(
      isGap(
        carbonOxideSourcesOf(inputsOf(factsWith({ [FACILITY_KEY]: small }))).sources[0]?.credit
          .amount,
      ),
    ).toBe(true);
    const aggregated = facilityWith({ ...small, industrial: { ...industrial, aggregated: true } });
    expect(firstCopy(factsWith({ [FACILITY_KEY]: aggregated })).cells[`${P3}1g_credit_rate`]).toBe(
      17,
    );
    const annualized = facilityWith({ ...small, annualizedCapture: 13000 });
    expect(firstCopy(factsWith({ [FACILITY_KEY]: annualized })).cells[`${P3}1g_credit_rate`]).toBe(
      17,
    );
    const dacBelow = facilityWith({
      captured: { total: 999, carbonDioxide: 999, carbonMonoxide: 0 },
    });
    expect(
      isGap(firstCopy(factsWith({ [FACILITY_KEY]: dacBelow })).cells[`${P3}1g_credit_rate`]),
    ).toBe(true);
  });

  it("no bonds: line 6 is line 4 and lines 5a to 5d are blank", () => {
    const copy = firstCopy(factsWith({ [FACILITY_KEY]: facilityWith({ financing: undefined }) }));
    expect(copy.cells[`${P4}6_subtract_5d_from_4`]).toBe(235050);
    expect(copy.cells[`${P4}5b_multiply_4_by_5a`]).toBeUndefined();
  });

  it("an elective payment election needs equipment placed in service after 2022; then Form 3800 column (h) takes it", () => {
    const electivePayment = { amount: 211545, registrationNumber: "E25-8933-0001" };
    const allowed = factsWith({
      [FACILITY_KEY]: facilityWith({ transfer: undefined, electivePayment }),
    });
    expect(firstCopy(allowed).cells["0.line.1_irs_registration_number"]).toBe("E25-8933-0001");
    const source = carbonOxideSourcesOf(inputsOf(allowed)).sources[0]!;
    expect(source.credit.electivePayment).toEqual(electivePayment);
    const early = factsWith({
      [FACILITY_KEY]: facilityWith({
        transfer: undefined,
        electivePayment,
        placedInService: "2022-06-01",
      }),
    });
    expect(isGap(firstCopy(early).cells[`${P4}9_add_lines_6_7f_8`])).toBe(true);
  });

  it("a stated line 1x credit that is not purchased is a gap: Form 8933 figures line 1x", () => {
    const stated = row("other", makeGeneralBusinessCreditFactKey("carbon"), {
      line: "1x",
      sourceForm: "8933",
      amount: 5000,
      passive: false,
    });
    const sources = resolve3800Info(inputsOf(factsWith({}, [stated]))).form3800Sources!.current;
    const gaps = sources.filter((each) => each.credit.line === "1x" && isGap(each.credit.amount));
    expect(gaps).toHaveLength(1);
  });

  it("a stated line 1x credit from a pass-through entity goes straight to line 1x (general-instructions::b02)", () => {
    const stated = row("other", makeGeneralBusinessCreditFactKey("carbon"), {
      line: "1x",
      sourceForm: "8933",
      amount: 4000,
      passThroughEin: "00-0000001",
      passive: false,
    });
    const sources = resolve3800Info(inputsOf([...noCarbonOxide(), stated])).form3800Sources!
      .current;
    const lines = sources
      .filter((each) => each.credit.line === "1x")
      .map((each) => each.credit.amount);
    expect(lines).toEqual([4000]);
  });
});

describe("Form 8933: the elections the taxpayer makes (Schedule E, line 27, lines 1e to 3e)", () => {
  it("each made election takes its tons off its path; line 27 and Part II line 4 are Yes", () => {
    const copy = firstCopy(base.facts);
    expect(copy.cells[`${P3}1e_tons_credit_allowed_to_another`]).toBe("100");
    expect(copy.cells[`${P3}2e_tons_credit_allowed_to_another`]).toBeUndefined();
    expect(copy.cells[`${P4}3e_tons_credit_allowed_to_another`]).toBe("50");
    expect(copy.cells["1.line.27_elect_parties_claim_credit_yes"]).toBe(true);
    expect(copy.cells["2.part2.4_elected_allow_another_taxpayer"]).toBe(true);
  });

  it("an election whose claimant may be a subcontractor allows nothing: its tons stay on line 1f", () => {
    const salineFact = base.facts.find((fact) => fact.key === SALINE_ELECTION_KEY)!;
    const facts = factsWith({
      [SALINE_ELECTION_KEY]: { ...(salineFact.value as object), claimantNotSubcontractor: false },
    });
    expect(firstCopy(facts).cells[`${P3}1e_tons_credit_allowed_to_another`]).toBeUndefined();
    const copy = resolve8933ScheduleEInfo(inputsOf(facts)).form8933ScheduleECopies![0]!;
    expect(isGap(copy.cells["1.part2.6_credit_allowed_to_claimant"])).toBe(true);
  });

  it("Schedule E: box 15d and the DAC rate 17g, line 6 is line 4 times line 5", () => {
    const [saline, algae] = resolve8933ScheduleEInfo(inputsOf(base.facts)).form8933ScheduleECopies!;
    expect(saline!.cells["0.part1.15d_post2022_equipment_geological_not_eor"]).toBe(true);
    expect(saline!.cells["1.part1.17g_rate_dac_no_eor"]).toBe(true);
    expect(saline!.cells["1.part2.6_credit_allowed_to_claimant"]).toBe(3600);
    expect(saline!.cells["1.part2.8_credit_retained_by_electing_taxpayer"]).toBe(7200);
    expect(algae!.cells["0.part1.15f_post2022_equipment_utilized"]).toBe(true);
    expect(algae!.cells["1.part1.17h_rate_dac_eor"]).toBe(true);
    expect(algae!.cells["1.part2.6_credit_allowed_to_claimant"]).toBe(1300);
  });
});

describe("Form 8933 → Form 3800 Part III line 1x", () => {
  it("the facility is one source: line 9 with its transfer", () => {
    const { sources, missing } = carbonOxideSourcesOf(inputsOf(base.facts));
    expect(missing).toEqual([]);
    expect(sources.map((each) => [each.credit.line, each.credit.key, each.credit.amount])).toEqual([
      ["1x", FACILITY_KEY, 211545],
    ]);
    expect(sources[0]!.credit.transfer).toEqual({
      direction: "sold",
      amount: 100000,
      registrationNumber: "T25-8933-0001",
    });
  });
});
