/*
 * Schedule G-1 law audit findings (docs/law-audit/fixes/schedule-g-1.md).
 * The synthetic tuon scenario is the base for whole-return tests.
 */

import { describe, expect, it } from "vitest";
import {
  CA_LUMP_SUM_OWN_KEY,
  makeOtherStateTaxFactKey,
  type CaLumpSumDistributionFactValue,
  type OtherStateTaxFactValue,
  type RetirementDistributionFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import {
  annuityLines,
  deathBenefitWorksheet,
  line21Ratio,
  minimumDistributionAllowance,
  scheduleG1Lines,
  type ScheduleG1Inputs,
} from "../../../../../src/state/ca/schedule-g-1/lines.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { tuonScenario as base } from "../../../../scenarios/synthetic/tuon/index.js";

const PENSION_KEY = "payer.redwood-valley-pension.distributions.r-1";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "law-audit-test",
  });

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

const lumpSum = base.facts.find((fact) => fact.key === CA_LUMP_SUM_OWN_KEY)!
  .value as CaLumpSumDistributionFactValue;
const pension = base.facts.find((fact) => fact.key === PENSION_KEY)!
  .value as RetirementDistributionFactValue;

function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const withLumpSum = (value: Partial<CaLumpSumDistributionFactValue>) =>
  factsWith({ [CA_LUMP_SUM_OWN_KEY]: { ...lumpSum, ...value } });

function evaluate(
  facts: TaxFactRow[] = base.facts,
  decisions: AIDecisionRow[] = base.decisions,
  id = "schedule-g-1-law-audit",
) {
  const result = evaluateScenario({
    filing: { id, taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, key: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${key}`)?.result;
  const value = (formId: string, key: string) => {
    const found = field(formId, key);
    return found?.ok ? found.value : undefined;
  };
  const line = (key: string) => value("schedule-g-1", key);
  return { files, field, value, line };
}

const LINE_6 = "0.line.6_capital_gain_1099r_box_3";
const LINE_7 = "0.line.7_capital_gain_election_tax";
const LINE_9 = "0.line.9_death_benefit_exclusion";
const LINE_10 = "0.line.10_total_taxable_amount";
const LINE_12 = "0.line.12_adjusted_total_taxable_amount";
const LINE_21 = "0.line.21_annuity_ratio";
const LINE_27 = "0.line.27_ten_year_averaging_tax";
const LINE_28 = "0.line.28_tax_on_lump_sum_distribution";
const LINE_34 = "line.34_tax_amount";
const LINE_35 = "line.35_total_tax_after_credits";
const CA_5B = "0.line.5b_subtractions";

const explicitFile = [...base.decisions, decision("decisions.scope.must_file_schedule_g_1", true)];

describe("schedule-g-1-F1: explicit filing decision cannot bypass Part I qualification or elections", () => {
  it.each([
    ["line 1 is No (not entire balance)", { entireBalance: false }],
    ["line 2 is Yes (rolled over)", { rolledOver: true }],
    ["lines 3 and 4 are both No", { participantBornBefore1936FiveYears: false }],
    ["line 5 is Yes (used after 1986)", { usedScheduleG1After1986: true }],
    ["neither election is made", { capitalGainElection: false, tenYearAveraging: false }],
  ])(
    "returns unsupported on Schedule G-1, Schedule CA line 5b, and blocks Form 540 when %s",
    (_, change) => {
      const run = evaluate(withLumpSum(change), explicitFile);
      expect(run.files("schedule-g-1")).toBe(true);
      expect(isGap(run.field("schedule-g-1", LINE_6))).toBe(true);
      expect(isGap(run.field("schedule-g-1", LINE_28))).toBe(true);
      expect(isGap(run.field("schedule-ca", CA_5B))).toBe(true);
      expect(run.value("form-540", LINE_34)).toBeUndefined();
      expect(run.value("form-540", LINE_35)).toBeUndefined();
    },
  );
});

describe("schedule-g-1-F2: disqualifying Form 1099-R box 7 codes are rejected", () => {
  it.each([
    ["D (nonqualified annuity)", "D"],
    ["E (EPCRS corrective)", "E"],
    ["F (charitable gift annuity)", "F"],
    ["G (direct rollover)", "G"],
    ["H (designated Roth direct rollover)", "H"],
    ["L (deemed loan)", "L"],
    ["N (recharacterized IRA 2025)", "N"],
    ["R (recharacterized IRA 2024)", "R"],
    ["Y (QCD)", "Y"],
    ["C (section 6050Y death benefit)", "C"],
    ["9 (PS 58 life insurance cost)", "9"],
    ["S (SIMPLE IRA early)", "S"],
    ["U (ESOP section 404(k) dividend)", "U"],
    ["W (LTC insurance charges)", "W"],
    ["5 (prohibited transaction)", "5"],
    ["6 (section 1035 exchange)", "6"],
    ["K (traditional IRA without FMV)", "K"],
    ["4G (combined death + rollover)", "4G"],
  ])(
    "rejects box 7 code %s with unsupported on Schedule G-1 and Schedule CA line 5b",
    (_, box7) => {
      const run = evaluate(factsWith({ [PENSION_KEY]: { ...pension, box7 } }));
      expect(isGap(run.field("schedule-g-1", LINE_6))).toBe(true);
      expect(isGap(run.field("schedule-g-1", LINE_28))).toBe(true);
      expect(isGap(run.field("schedule-ca", CA_5B))).toBe(true);
      expect(run.value("form-540", LINE_34)).toBeUndefined();
      expect(run.value("form-540", LINE_35)).toBeUndefined();
    },
  );

  it.each(["7", "7A", "4", "4A"])("still allows qualified plan box 7 code %s", (box7) => {
    const run = evaluate(factsWith({ [PENSION_KEY]: { ...pension, box7 } }));
    expect(run.line(LINE_28)).toBe(970);
  });
});

describe("schedule-g-1-F3: death benefit exclusion requires beneficiary status and proportional cap", () => {
  it("disallows death benefit exclusion for a living participant (line 3 = No, line 4 = Yes)", () => {
    const ordinaryPension: RetirementDistributionFactValue = {
      ...pension,
      box1: 100000,
      box2a: 100000,
      box3: 0,
      box8: undefined,
    };
    const run = evaluate(
      factsWith({
        [PENSION_KEY]: ordinaryPension,
        [CA_LUMP_SUM_OWN_KEY]: {
          ...lumpSum,
          beneficiaryOfParticipantBornBefore1936: false,
          participantBornBefore1936FiveYears: true,
          capitalGainElection: false,
          tenYearAveraging: true,
          deathBenefitExclusion: 5000,
        },
      }),
    );
    expect(run.line(LINE_9)).toBeUndefined();
    // $100,000 ordinary income: line 18 = $10,000, tax = $165.30 + 4%*(10,000-8,710) = $216.90 -> $217 * 10 = $2,170.
    expect(run.line(LINE_28)).toBe(2170);
  });

  it("does not trigger BASIS_WITH_WORKSHEETS when a non-beneficiary states a death benefit exclusion", () => {
    const run = evaluate(
      withLumpSum({
        beneficiaryOfParticipantBornBefore1936: false,
        participantBornBefore1936FiveYears: true,
        californiaTaxableAmount: 50000,
        deathBenefitExclusion: 5000,
      }),
    );
    expect(run.line(LINE_6)).toBe(5769);
    expect(run.line(LINE_9)).toBeUndefined();
  });

  it("caps a 40% multiple recipient's death benefit exclusion at $2,000 (40% of $5,000)", () => {
    const sharedPension: RetirementDistributionFactValue = {
      ...pension,
      box1: 40000,
      box2a: 40000,
      box3: 40000,
      box8: undefined,
      box9a: 40,
    };
    const run = evaluate(
      factsWith({
        [PENSION_KEY]: sharedPension,
        [CA_LUMP_SUM_OWN_KEY]: {
          ...lumpSum,
          beneficiaryOfParticipantBornBefore1936: true,
          participantBornBefore1936FiveYears: false,
          capitalGainElection: true,
          tenYearAveraging: false,
          deathBenefitExclusion: 5000,
        },
      }),
    );
    // Max exclusion = 40% of $5,000 = $2,000. Line 6 = $40,000 - $2,000 = $38,000; Line 7 = 5.5% = $2,090.
    expect(run.line(LINE_6)).toBe(38000);
    expect(run.line(LINE_7)).toBe(2090);
    expect(run.value("form-540", LINE_34)).toBe(2090);
  });
});

describe("schedule-g-1-F4: cap line 9 at line 8, floor lines at 0, and guard line 21 division by zero", () => {
  const beneficiaryBase = (box8: number) =>
    factsWith({
      [PENSION_KEY]: {
        ...pension,
        box1: 3000,
        box2a: 3000,
        box3: 0,
        box8,
      },
      [CA_LUMP_SUM_OWN_KEY]: {
        ...lumpSum,
        beneficiaryOfParticipantBornBefore1936: true,
        participantBornBefore1936FiveYears: false,
        capitalGainElection: false,
        tenYearAveraging: true,
        deathBenefitExclusion: 5000,
      },
    });

  it("caps line 9 at line 8 and prevents negative tax with box 2a = $3,000, exclusion = $5,000, box 8 = $10,000", () => {
    const run = evaluate(beneficiaryBase(10000));
    expect(run.line(LINE_9)).toBe(3000);
    expect(run.line(LINE_10)).toBe(0);
    expect(run.line(LINE_12)).toBe(10000);
    expect(run.line(LINE_21)).toBe("1.000");
    expect(run.line(LINE_27)).toBe(0);
    expect(run.line(LINE_28)).toBe(0);
    expect(run.value("form-540", LINE_34)).toBe(0);
    expect(run.value("form-540", LINE_35)).toBe(
      run.value("form-540", "line.33_tax_after_exemption_credits"),
    );
  });

  it("prevents Infinity/NaN on lines 21-28 with box 2a = $3,000, exclusion = $5,000, box 8 = $2,000", () => {
    const run = evaluate(beneficiaryBase(2000));
    expect(run.line(LINE_9)).toBe(3000);
    expect(run.line(LINE_10)).toBe(0);
    expect(run.line(LINE_12)).toBe(2000);
    expect(run.line(LINE_21)).toBe("1.000");
    expect(run.line("0.line.23_annuity_after_allowance")).toBe(1000);
    expect(run.line(LINE_27)).toBe(0);
    expect(run.line(LINE_28)).toBe(0);
    expect(run.value("form-540", LINE_34)).toBe(0);
    expect(run.value("form-540", LINE_35)).toBe(
      run.value("form-540", "line.33_tax_after_exemption_credits"),
    );
  });

  it("guards line21Ratio, deathBenefitWorksheet.lineF, minimumDistributionAllowance, and annuityLines directly", () => {
    expect(line21Ratio(2000, 0)).toBe(0);
    expect(line21Ratio(2000, -100)).toBe(0);
    const smallCapGain: ScheduleG1Inputs = {
      capitalGainElection: true,
      tenYearAveraging: false,
      includeNua: false,
      taxableAmount: 3000,
      capitalGain: 3000,
      nua: 0,
      annuityPercent: 100,
      distributionPercent: 100,
      deathBenefitExclusion: 5000,
    };
    expect(deathBenefitWorksheet(smallCapGain).lineF).toBe(0);
    const lines = scheduleG1Lines(smallCapGain);
    expect(lines.line6).toBe(0);
    expect(lines.line7).toBe(0);
    expect(minimumDistributionAllowance(-1000)).toEqual({
      line13: 0,
      line14: 0,
      line15: 0,
      line16: 0,
    });
    expect(annuityLines(2000, 0, 5000)).toMatchObject({ line21: 0, line22: 0, line23: 2000 });
    expect(annuityLines(1000, 1000, 5000)).toMatchObject({ line21: 1, line22: 5000, line23: 0 });
  });
});

describe("schedule-g-1-F5: Schedule S line 4 proceeds when Schedule G-1 elects Part II only", () => {
  const otherStateFact: TaxFactRow = {
    id: "f-other-state-ma",
    userId: base.userId,
    taxYear: base.taxYear,
    category: "state_local_tax",
    key: makeOtherStateTaxFactKey("ma"),
    value: {
      state: "MA",
      taxPaid: 1000,
      otherStateAdjustedGrossIncome: 20000,
      items: [{ description: "MA rental", californiaAmount: 20000, otherStateAmount: 20000 }],
    } satisfies OtherStateTaxFactValue,
    sourceNote: "test",
    createdAt: "2026-12-07T00:00:00Z",
  };

  it("includes Schedule G-1 line 6 in Schedule S line 4 and computes the Other State Tax Credit", () => {
    const run = evaluate(
      factsWith(
        {
          [CA_LUMP_SUM_OWN_KEY]: { ...lumpSum, capitalGainElection: true, tenYearAveraging: false },
        },
        [otherStateFact],
      ),
    );
    expect(run.files("schedule-g-1")).toBe(true);
    expect(run.files("schedule-s")).toBe(true);
    expect(run.line(LINE_6)).toBe(6000);
    expect(run.line(LINE_7)).toBe(330);
    expect(run.line(LINE_28)).toBeUndefined();
    const caAgi = run.value("form-540", "line.17_ca_agi") as number;
    expect(run.value("schedule-s", "0.line.4_california_adjusted_gross_income")).toBe(caAgi + 6000);
    expect(run.value("schedule-s", "0.line.12_other_state_tax_credit")).toBeGreaterThan(0);
    expect(run.value("form-540", "line.43_credit_amount")).toBe(
      run.value("schedule-s", "0.line.12_other_state_tax_credit"),
    );
  });

  it("still waits on Schedule S when Schedule G-1 files with missing inputs", () => {
    const run = evaluate(
      factsWith({ [CA_LUMP_SUM_OWN_KEY]: undefined }, [otherStateFact]),
      explicitFile,
    );
    expect(run.files("schedule-g-1")).toBe(true);
    expect(run.files("schedule-s")).toBe(true);
    expect(run.value("schedule-s", "0.line.4_california_adjusted_gross_income")).toBeUndefined();
    expect(run.value("schedule-s", "0.line.12_other_state_tax_credit")).toBeUndefined();
  });
});
