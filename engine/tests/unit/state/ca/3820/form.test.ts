/*
 * FTB 3820 on a whole return: who files, what it asks, the gaps, line 10a
 * from Schedule P (540) Section A2, the Schedule CA (540) amounts, FTB 4197's
 * CBIS row, and "no facts, nothing changes". The synthetic liah scenario is
 * the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISABLED_ACCESS_KEYS,
  CA_FILING_STATUS_KEY,
  CA_FRESH_FRUIT_KEYS,
  CA_HIGH_ROAD_CANNABIS_KEYS,
  CA_HOMELESS_HIRING_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  CA_PRISON_INMATE_LABOR_KEYS,
  CA_RESEARCH_CREDIT_KEYS,
  DISABLED_ACCESS_KEYS,
  SPOUSE_KEYS,
  isCaHighRoadCannabisCompensationFactKey,
  isCaHighRoadCannabisPassThroughFactKey,
  makeBusinessFactKey,
  makeCaFilmCreditFactKey,
  makeCaHighRoadCannabisCompensationFactKey,
  makeCaHighRoadCannabisPassThroughFactKey,
  makeDisabledAccessFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type CaFilmCreditFactValue,
  type CaHighRoadCannabisBusinessFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { form3820CopyCount } from "../../../../../src/state/ca/3820/copies.js";
import { capitalizedSafetyCredit } from "../../../../../src/state/ca/3820/deductionReduction.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { kirunaScenario } from "../../../../scenarios/synthetic/kiruna/index.js";
import { STORE_ID } from "../../../../scenarios/synthetic/liah/facts.js";
import { liahScenario as base } from "../../../../scenarios/synthetic/liah/index.js";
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

const isHighRoadKey = (key: string) =>
  key === CA_HIGH_ROAD_CANNABIS_KEYS.business ||
  key === CA_HIGH_ROAD_CANNABIS_KEYS.carryover ||
  isCaHighRoadCannabisCompensationFactKey(key) ||
  isCaHighRoadCannabisPassThroughFactKey(key);
const withoutHighRoad = base.facts.filter((each) => !isHighRoadKey(each.key));
const without = (test: (key: string) => boolean) => base.facts.filter((each) => !test(each.key));
const BUSINESS = base.facts.find((each) => each.key === CA_HIGH_ROAD_CANNABIS_KEYS.business)
  ?.value as CaHighRoadCannabisBusinessFactValue;
const withBusiness = (change: Partial<CaHighRoadCannabisBusinessFactValue>) =>
  base.facts.map((each) =>
    each.key === CA_HIGH_ROAD_CANNABIS_KEYS.business
      ? { ...each, value: { ...BUSINESS, ...change } }
      : each,
  );

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  scenario: Scenario = base,
) {
  const result = evaluateScenario({
    filing: { id: "form-3820-test", taxYear: scenario.taxYear },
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
  const line = (id: string) => value("form-3820", id);
  const missing = result.forms.get("form-3820")?.missingInputs ?? [];
  const all = new Map<string, unknown>();
  for (const [formId, form] of result.forms) {
    for (const each of form.fields) all.set(each.fieldId, JSON.stringify(each.result));
    all.set(`${formId}.mustFile`, JSON.stringify(form.mustFile));
  }
  return { files, field, value, line, missing, all };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3820 who files", () => {
  it("files with a California return and a credit input", () => {
    expect(evaluate(base.facts).files("form-3820")).toBe(true);
  });

  it("does not file with no high-road cannabis facts", () => {
    expect(evaluate(withoutHighRoad).files("form-3820")).toBe(false);
  });

  it("does not file without a California return", () => {
    const decisions = withDecision("decisions.scope.must_file_ca_540", false);
    expect(evaluate(base.facts, decisions).files("form-3820")).toBe(false);
  });

  it("the explicit decision wins", () => {
    const decisions = withDecision("decisions.scope.must_file_3820", false);
    expect(evaluate(base.facts, decisions).files("form-3820")).toBe(false);
  });

  it("a business with no TCR and no carryover does not qualify and does not file", () => {
    const facts = without(
      (key) =>
        key === CA_HIGH_ROAD_CANNABIS_KEYS.carryover || isCaHighRoadCannabisPassThroughFactKey(key),
    ).map((each) =>
      each.key === CA_HIGH_ROAD_CANNABIS_KEYS.business
        ? { ...each, value: { ...BUSINESS, obtainedTcr: false } }
        : each,
    );
    expect(
      evaluate([...facts, row("other", CA_HIGH_ROAD_CANNABIS_KEYS.carryover, 0)]).files(
        "form-3820",
      ),
    ).toBe(false);
  });

  it("a business without health and retirement benefits keeps only its carryover", () => {
    const result = evaluate(withBusiness({ providesHealthAndRetirement: false }));
    expect(result.files("form-3820")).toBe(true);
    expect(result.line("0.line.1_qualified_employment_compensation_expenditures")).toBe(0);
    expect(result.line("0.line.6_credit_amount")).toBe(0);
    expect(result.line("0.line.9_total_available_credit")).toBe(4200);
  });
});

describe("FTB 3820 asks", () => {
  it("asks for nothing with every answer given", () => {
    expect(evaluate(base.facts).missing).toEqual([]);
  });

  it("asks for last year's carryover", () => {
    const result = evaluate(without((key) => key === CA_HIGH_ROAD_CANNABIS_KEYS.carryover));
    expect(result.missing).toContain(CA_HIGH_ROAD_CANNABIS_KEYS.carryover);
    expect(result.line("0.line.8_prior_year_carryover")).toBeUndefined();
  });

  it("asks for the business while its TCR number or FTB 4197 activity is missing", () => {
    expect(evaluate(withBusiness({ tcrConfirmationNumber: undefined })).missing).toContain(
      CA_HIGH_ROAD_CANNABIS_KEYS.business,
    );
    expect(evaluate(withBusiness({ activityKey: "ca_cannabis_activity.none" })).missing).toContain(
      CA_HIGH_ROAD_CANNABIS_KEYS.business,
    );
  });

  it("asks for a Worksheet I row with no hours, and line 1 waits", () => {
    const key = makeCaHighRoadCannabisCompensationFactKey("new-hire");
    const result = evaluate([
      ...base.facts,
      row("self_employment", key, {
        employeeName: "New Hire",
        periodStart: "2025-11-01",
        periodEnd: "2025-12-31",
      }),
    ]);
    expect(result.missing).toContain(key);
    expect(result.line("0.line.1_qualified_employment_compensation_expenditures")).toBeUndefined();
  });
});

describe("FTB 3820 lines on the return", () => {
  it("line 10a is Schedule P (540) Section A2 line 6 column (b), and line 11 carries the rest", () => {
    const result = evaluate(base.facts);
    expect(result.value("schedule-p", "2.part3.6_credit_code")).toBe("246");
    expect(result.value("schedule-p", "2.part3.6_credit_amount_col_a")).toBe(81734);
    const used = result.value("schedule-p", "2.part3.6_credit_used_col_b");
    expect(result.line("0.line.10a_credit_claimed")).toBe(used);
    expect(result.line("0.line.11_carryover_to_future_years")).toBe(78321 - (used as number));
    expect(result.value("form-540", "line.43_credit_code")).toBe("246");
    expect(result.value("form-540", "line.43_credit_amount")).toBe(used);
  });

  it("one copy for the business and one for each K-1", () => {
    const own = { highRoadOwn: { rows: [], throughSmllc: false } };
    expect(form3820CopyCount(undefined)).toBe(1);
    expect(form3820CopyCount(own)).toBe(1);
    const k1 = { factKey: "k", passive: false };
    expect(form3820CopyCount({ ...own, highRoadPassThrough: [k1, k1] })).toBe(3);
  });

  it("Schedule CA (540) takes line 6 off the Schedule C deductions and leaves K-1 line 7 off line 5", () => {
    const result = evaluate(base.facts);
    expect(result.value("schedule-ca", "0.line.b3_additions")).toBe(74121);
    expect(result.value("schedule-ca", "0.line.b5_additions")).toBeUndefined();
  });

  it("FTB 4197's CBIS row reads line 6 and line 10a", () => {
    const result = evaluate(base.facts);
    // Column (b), California amounts: Schedule C lines 28 + 30 (662,622) less line 6.
    expect(result.value("form-4197", "0.part1.1_deductions_claimed_col_b")).toBe(662622 - 74121);
    expect(result.value("form-4197", "0.part1.1_credits_generated_col_c")).toBe(74121);
    expect(result.value("form-4197", "0.part1.1_credits_claimed_used_col_d")).toBe(
      result.line("0.line.10a_credit_claimed"),
    );
  });

  it("FTB 3548's credit (205) takes the Section A2 line after code 246", () => {
    const facts = [...base.facts, row("other", CA_DISABLED_ACCESS_KEYS.carryover, 500)];
    const result = evaluate(facts);
    expect(result.files("form-3548")).toBe(true);
    expect(result.value("schedule-p", "2.part3.6_credit_code")).toBe("246");
    expect(result.value("schedule-p", "2.part3.7_credit_code")).toBe("205");
    // The tax over TMT is used up on line 6, so code 205 carries over whole.
    expect(result.value("schedule-p", "2.part3.7_credit_used_col_b")).toBe(0);
  });
});

describe("FTB 3820 gaps", () => {
  it("a Worksheet I period outside 2025 is a named gap", () => {
    const key = makeCaHighRoadCannabisCompensationFactKey("next-year");
    const result = evaluate([
      ...base.facts,
      row("self_employment", key, {
        employeeName: "Next Year",
        periodStart: "2026-01-01",
        periodEnd: "2026-03-31",
        hours: 500,
        wages: 15000,
      }),
    ]);
    const line1 = result.field(
      "form-3820",
      "0.line.1_qualified_employment_compensation_expenditures",
    );
    expect(isGap(line1)).toBe(true);
    expect(reasonOf(line1)).toContain("calendar year 2025");
  });

  it("a disregarded single member LLC is a named gap on line 10a", () => {
    const line = evaluate(withBusiness({ throughDisregardedSmllc: true })).field(
      "form-3820",
      "0.line.10a_credit_claimed",
    );
    expect(isGap(line)).toBe(true);
    expect(reasonOf(line)).toContain("single member LLC");
  });

  it("a passive K-1 HRCTC credit is allowed normally (not limited by FTB 3801-CR under R&TC § 17561(b))", () => {
    const facts = base.facts.map((each) =>
      isCaHighRoadCannabisPassThroughFactKey(each.key)
        ? { ...each, value: { ...(each.value as object), passiveActivity: true } }
        : each,
    );
    const result = evaluate(facts);
    expect(isGap(result.field("form-3820", "0.line.10a_credit_claimed"))).toBe(false);
    expect(result.value("schedule-p", "2.part3.6_credit_amount_col_a")).toBe(81734);
    expect(typeof result.line("0.line.10a_credit_claimed")).toBe("number");

    // K-1-only passive HRCTC return claims its full credit with no FTB 3801-CR block.
    const k1OnlyFacts = [
      ...without(
        (key) =>
          key === CA_HIGH_ROAD_CANNABIS_KEYS.business ||
          isCaHighRoadCannabisCompensationFactKey(key) ||
          key === CA_HIGH_ROAD_CANNABIS_KEYS.carryover,
      ).map((each) =>
        isCaHighRoadCannabisPassThroughFactKey(each.key)
          ? { ...each, value: { ...(each.value as object), passiveActivity: true } }
          : each,
      ),
      row("other", CA_HIGH_ROAD_CANNABIS_KEYS.carryover, 0),
    ];
    const k1Only = evaluate(k1OnlyFacts);
    expect(isGap(k1Only.field("form-3820", "0.line.10a_credit_claimed"))).toBe(false);
    expect(k1Only.line("0.line.7_pass_through_credit")).toBe(3413);
    expect(k1Only.line("0.line.10a_credit_claimed")).toBe(3413);
  });
});

describe("FTB 3820: no facts, nothing changes", () => {
  it("without the facts the credit leaves no trace, and the federal return is the same", () => {
    const withCredit = evaluate(base.facts);
    // The store sells cannabis with or without the credit: IRC 280E is stated here, as the credit fact derives it (decision facts-4).
    const store = makeBusinessFactKey(STORE_ID);
    const none = evaluate(
      withoutHighRoad.map((each) =>
        each.key === store
          ? { ...each, value: { ...(each.value as object), subjectToSection280E: true } }
          : each,
      ),
    );
    expect(none.files("form-3820")).toBe(false);
    expect(none.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(none.value("schedule-ca", "0.line.b5_additions")).toBeUndefined();
    expect(none.value("form-4197", "0.part1.1_deductions_claimed_col_b")).toBe(662622);
    expect(none.value("form-4197", "0.part1.1_credits_generated_col_c")).toBe(0);
    expect(none.value("form-4197", "0.part1.1_credits_claimed_used_col_d")).toBe(0);
    expect(none.value("form-540", "line.43_credit_code")).toBe("187");
    // California AGI moves by own-business line 6 only (K-1 line 7 is reduced at the entity level).
    const agi = (result: typeof none) => result.value("form-540", "line.17_ca_agi") as number;
    expect(agi(withCredit) - agi(none)).toBe(74121);
    const federal = [...withCredit.all.entries()].filter(([id]) => id.startsWith("form-1040."));
    for (const [id, result] of federal) expect(none.all.get(id)).toBe(result);
  });
});

describe("law audit: 3820-F1 (zero qualifying employment compensation disqualifies lines 2-6)", () => {
  it("zeros lines 2-6 when there are no Worksheet I rows, preserving prior-year carryover", () => {
    const facts = without(isCaHighRoadCannabisCompensationFactKey);
    const result = evaluate(facts);
    expect(result.line("0.line.1_qualified_employment_compensation_expenditures")).toBe(0);
    expect(result.line("0.line.2_safety_related_expenditures")).toBe(0);
    expect(result.line("0.line.3_workforce_development_training_expenditures")).toBe(0);
    expect(result.line("0.line.4_total_qualified_expenditures")).toBe(0);
    expect(result.line("0.line.5_line_4_times_25_percent")).toBe(0);
    expect(result.line("0.line.6_credit_amount")).toBe(0);
    expect(result.line("0.line.8_prior_year_carryover")).toBe(4200);
    expect(result.line("0.line.9_total_available_credit")).toBe(4200);
    expect(result.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
  });

  it("zeros lines 2-6 when every Worksheet I row fails the 150%-350% wage band", () => {
    const facts = [
      ...without(isCaHighRoadCannabisCompensationFactKey),
      row("self_employment", makeCaHighRoadCannabisCompensationFactKey("over-cap"), {
        employeeName: "High Earner",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        hours: 2080,
        wages: 130000,
      }),
    ];
    const result = evaluate(facts);
    expect(result.line("0.line.1_qualified_employment_compensation_expenditures")).toBe(0);
    expect(result.line("0.line.2_safety_related_expenditures")).toBe(0);
    expect(result.line("0.line.3_workforce_development_training_expenditures")).toBe(0);
    expect(result.line("0.line.6_credit_amount")).toBe(0);
  });
});

describe("law audit: 3820-F2 (full-time 35 hr/wk, salaried Labor Code § 515, and CA withholding on return)", () => {
  it("excludes part-time (< 35 hr/wk) and non-withheld rows, while allowing 1,820 hr/365d and salaried full-time", () => {
    const baseWithoutRows = without(isCaHighRoadCannabisCompensationFactKey);
    const facts = [
      ...baseWithoutRows,
      row("self_employment", makeCaHighRoadCannabisCompensationFactKey("part-time"), {
        employeeName: "Part Timer",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        hours: 1040,
        wages: 31200,
      }),
      row("self_employment", makeCaHighRoadCannabisCompensationFactKey("no-withholding"), {
        employeeName: "Contractor",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        hours: 2080,
        wages: 62400,
        subjectToCaliforniaWithholding: false,
      }),
      row("self_employment", makeCaHighRoadCannabisCompensationFactKey("exact-35"), {
        employeeName: "Exact Thirty Five",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        hours: 1820,
        wages: 60000,
        healthInsurance: 6000,
        retirement: 3000,
      }),
      row("self_employment", makeCaHighRoadCannabisCompensationFactKey("salaried-ft"), {
        employeeName: "Salaried Manager",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        hours: 1560,
        wages: 62400,
        salariedFullTime: true,
      }),
    ];
    const result = evaluate(facts);
    // Only exact-35 ($69,000) and salaried-ft ($62,400) qualify.
    expect(result.line("0.line.1_qualified_employment_compensation_expenditures")).toBe(
      69000 + 62400,
    );
  });
});

describe("law audit: 3820-F3 (same-expenditure credit overlap across 3554, 3831, 3523, 3507, 3548)", () => {
  it("reports a same-expenditure gap when own HRCTC wages overlap FTB 3554 own business", () => {
    const facts = [
      ...base.facts,
      row("self_employment", CA_NEW_EMPLOYMENT_KEYS.business, {
        owner: "taxpayer",
        tentativeCreditReservationForAll: true,
        sealIndustry: false,
        principalBusinessActivityCode: "453990",
        baseYear: "2024",
        firstCommencedInCaliforniaThisYear: false,
        baseYearHeadCount: {
          fullYearEmployees: 2,
          partYearHourlyHours: [],
          partYearSalariedWeeks: [],
        },
        currentYearHeadCount: {
          fullYearEmployees: 3,
          partYearHourlyHours: [],
          partYearSalariedWeeks: [],
        },
        qualifiedEmployees: [
          { name: "Alex", hireDate: "2025-01-15", wagePeriods: [{ hourlyWage: 30, hours: 2000 }] },
        ],
      }),
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 0),
    ];
    const claimed = evaluate(facts).field("form-3820", "0.line.10a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("FTB 3554");
  });

  it("reports a same-expenditure gap when own HRCTC wages overlap FTB 3831 own business", () => {
    const facts = [
      ...base.facts,
      row("self_employment", CA_HOMELESS_HIRING_KEYS.business, {
        owner: "taxpayer",
        wagesDeductedOn: "schedule_c",
        eligibleIndividuals: [{ name: "Sam", hoursWorked: 600, tentativeCreditReservation: true }],
      }),
      row("other", CA_HOMELESS_HIRING_KEYS.carryover, 0),
    ];
    const claimed = evaluate(facts).field("form-3820", "0.line.10a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("FTB 3831");
  });

  it("reports a same-expenditure gap when own HRCTC wages overlap FTB 3523 own research", () => {
    const facts = [
      ...base.facts,
      row("self_employment", CA_RESEARCH_CREDIT_KEYS.ownResearch, {
        method: "regular",
        wages: 20000,
        supplies: 0,
        computerRental: 0,
        contractResearch: 0,
        fixedBasePercentage: 0.03,
        averageGrossReceipts: 100000,
      }),
      row("other", CA_RESEARCH_CREDIT_KEYS.carryover, 0),
    ];
    const claimed = evaluate(facts).field("form-3820", "0.line.10a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("FTB 3523");
  });

  it("reports a same-expenditure gap when own HRCTC wages overlap FTB 3507 own wages", () => {
    const facts = [
      ...base.facts,
      row("self_employment", CA_PRISON_INMATE_LABOR_KEYS.qualifyingWages, { wages: 10000 }),
      row("other", CA_PRISON_INMATE_LABOR_KEYS.carryover, 0),
    ];
    const claimed = evaluate(facts).field("form-3820", "0.line.10a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("FTB 3507");
  });

  it("reports a same-expenditure gap when own HRCTC safety > 0 overlaps FTB 3548 own expenditures", () => {
    const facts = [
      ...base.facts,
      row("self_employment", makeDisabledAccessFactKey("ramp"), {
        businessKey: makeBusinessFactKey(STORE_ID),
        expenditures: 500,
        deductedOn: "supplies",
      }),
      row("other", DISABLED_ACCESS_KEYS.priorYearGrossReceipts, 800000),
      row("other", CA_DISABLED_ACCESS_KEYS.carryover, 0),
    ];
    const claimed = evaluate(facts).field("form-3820", "0.line.10a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("FTB 3548");
  });

  it("allows FTB 3548 own expenditures when own HRCTC safetyExpenditures is 0", () => {
    const facts = [
      ...withBusiness({ safetyExpenditures: 0 }),
      row("self_employment", makeDisabledAccessFactKey("ramp"), {
        businessKey: makeBusinessFactKey(STORE_ID),
        expenditures: 500,
        deductedOn: "supplies",
      }),
      row("other", DISABLED_ACCESS_KEYS.priorYearGrossReceipts, 800000),
      row("other", CA_DISABLED_ACCESS_KEYS.carryover, 0),
    ];
    const result = evaluate(facts);
    expect(isGap(result.field("form-3820", "0.line.10a_credit_claimed"))).toBe(false);
    expect(typeof result.line("0.line.10a_credit_claimed")).toBe("number");
  });

  it("allows carryover-only 3554, 3831, 3523, 3507, and 3548 alongside own HRCTC", () => {
    const facts = [
      ...base.facts,
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 200),
      row("other", CA_HOMELESS_HIRING_KEYS.carryover, 200),
      row("other", CA_RESEARCH_CREDIT_KEYS.carryover, 200),
      row("other", CA_PRISON_INMATE_LABOR_KEYS.carryover, 200),
      row("other", CA_DISABLED_ACCESS_KEYS.carryover, 200),
    ];
    const result = evaluate(facts);
    expect(isGap(result.field("form-3820", "0.line.10a_credit_claimed"))).toBe(false);
    expect(typeof result.line("0.line.10a_credit_claimed")).toBe("number");
  });
});

describe("law audit: 3820-F4 (no Schedule CA line 5 double-count for pass-through K-1 credit)", () => {
  it("does not double-count line 7 on Schedule CA line 5 col C when California K-1 col (c) is stated", () => {
    const k1: PartnershipK1FactValue = {
      form: "1065",
      entityName: "Harbor Light Dispensary LP",
      entityEin: "94-7654321",
      partnerType: "general",
      boxes: [{ box: "1", amount: 50000 }],
    };
    const holding: K1HoldingFactValue = {
      materiallyParticipated: true,
      californiaScheduleEAdjustment: 3413,
    };
    const facts = [
      ...base.facts,
      row("k1", makePartnershipK1FactKey("harbor-light"), k1),
      row("k1", makeK1HoldingFactKey("harbor-light"), holding),
    ];
    const result = evaluate(facts);
    expect(result.value("schedule-ca", "0.line.b5_additions")).toBe(3413);
  });

  it("does not block Schedule CA line 5 on an FTB 3801 return with a pass-through K-1 HRCTC credit (kiruna)", () => {
    const facts = [
      ...kirunaScenario.facts,
      row("state_local_tax", makeCaHighRoadCannabisPassThroughFactKey("harbor-light"), {
        entityName: "Harbor Light Dispensary LP",
        entityId: "202210738820",
        licenseNumber: "C10-0007310-LIC",
        tcrConfirmationNumber: "38207310",
        credit: 3412.6,
        carryover: 0,
      }),
      row("other", CA_HIGH_ROAD_CANNABIS_KEYS.carryover, 0),
    ];
    const result = evaluate(facts, kirunaScenario.decisions, kirunaScenario);
    expect(result.files("form-3801")).toBe(true);
    expect(result.files("form-3820")).toBe(true);
    expect(isGap(result.field("schedule-ca", "0.line.b5_additions"))).toBe(false);
  });
});

describe("law audit: 3820-F5 (capitalized safety equipment lowers its basis, not this year's deductions)", () => {
  it("asks the capitalized part of line 2, and Schedule CA line 3 waits for it", () => {
    const result = evaluate(withBusiness({ safetyIncludesCapitalized: true }));
    expect(result.missing).toEqual([CA_HIGH_ROAD_CANNABIS_KEYS.business]);
    expect(result.value("schedule-ca", "0.line.b3_additions")).toBeUndefined();
    expect(isGap(result.field("schedule-ca", "0.line.b3_additions"))).toBe(false);
  });

  it("$40,000 of equipment: its $10,000 credit stays off Schedule CA line 3 and FTB 4197 column (b)", () => {
    const plain = evaluate(base.facts);
    const result = evaluate(
      withBusiness({ safetyIncludesCapitalized: true, capitalizedSafetyExpenditures: 40_000 }),
    );
    expect(result.missing).toEqual([]);
    // The credit itself does not change: 25% of line 4, $74,121.
    expect(result.line("0.line.6_credit_amount")).toBe(74121);
    // Below the $250,000 limit the equipment's credit is 25% of its cost.
    expect(result.value("schedule-ca", "0.line.b3_additions")).toBe(74121 - 10_000);
    const colB = (run: typeof plain) =>
      run.value("form-4197", "0.part1.1_deductions_claimed_col_b") as number;
    expect(colB(result) - colB(plain)).toBe(10_000);
  });

  it("above the $250,000 limit the equipment takes its share of line 6 (decision 3820-3)", () => {
    // $1,200,000 of expenditures: line 5 $300,000, line 6 $250,000; $40,000 of it is equipment.
    expect(capitalizedSafetyCredit({ line4: 1_200_000, line6: 250_000 }, 40_000)).toBe(8333);
    expect(capitalizedSafetyCredit({ line4: 200_000, line6: 50_000 }, 40_000)).toBe(10_000);
  });

  it("the expensed case is unchanged when line 2 is 0", () => {
    const result = evaluate(
      withBusiness({ safetyExpenditures: 0, safetyIncludesCapitalized: true }),
    );
    expect(isGap(result.field("schedule-ca", "0.line.b3_additions"))).toBe(false);
    expect(isGap(result.field("form-4197", "0.part1.1_deductions_claimed_col_b"))).toBe(false);
  });
});

describe("law audit: 3820-F6 (Schedule P Section A2 line 9 locking test)", () => {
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

  it("places code 246 on Schedule P (540) Section A2 line 9 when three Section A2 credits precede it", () => {
    const facts = [
      ...base.facts,
      row("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row("other", CA_FRESH_FRUIT_KEYS.carryover, 300),
    ];
    const result = evaluate(facts);
    expect(result.value("schedule-p", "2.part3.6_credit_code")).toBe("223");
    expect(result.value("schedule-p", "2.part3.7_credit_code")).toBe("237");
    expect(result.value("schedule-p", "2.part3.8_credit_code")).toBe("238");
    expect(result.value("schedule-p", "2.part3.9_credit_code")).toBe("246");
    const used = result.value("schedule-p", "2.part3.9_credit_used_col_b");
    expect(typeof used).toBe("number");
    expect(result.line("0.line.10a_credit_claimed")).toBe(used);
    expect(isGap(result.field("form-3820", "0.line.10a_credit_claimed"))).toBe(false);
  });

  it("reports a continuation-statement gap when four Section A2 credits precede code 246", () => {
    const facts = [
      ...base.facts,
      row("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      row("other", CA_HOMELESS_HIRING_KEYS.carryover, 300),
      row("other", CA_FRESH_FRUIT_KEYS.carryover, 400),
    ];
    const claimed = evaluate(facts).field("form-3820", "0.line.10a_credit_claimed");
    expect(isGap(claimed)).toBe(true);
    expect(reasonOf(claimed)).toContain("lines 6 to 9");
  });
});

describe("law audit: 3820-F8 (California header name on RDP joint return locking test)", () => {
  it("prints both partners' names on a joint California RDP return filed Single federally", () => {
    const facts = [
      ...base.facts,
      row("filing_status", CA_FILING_STATUS_KEY, "married_filing_jointly"),
      row("identity", SPOUSE_KEYS.firstName, "Maren"),
      row("identity", SPOUSE_KEYS.lastName, "Varrow"),
    ];
    const result = evaluate(facts);
    expect(result.value("form-3820", "0.header.name_on_return")).toBe("Liah Varrow & Maren Varrow");
    expect(
      isGap(result.field("form-3820", "0.line.1_qualified_employment_compensation_expenditures")),
    ).toBe(true);
  });
});
