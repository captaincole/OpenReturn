/*
 * Law audit of Schedule P (540NR): findings F1, F4, F5, F6, F16, F17 and
 * F19 (docs/law-audit/forms/schedule-p-540nr.md), and the copies of
 * Schedule P (540)'s fixed errors on this schedule. The returns start from
 * the made-up pevin (a part-year resident who exercised ISOs and itemizes).
 */

import { describe, expect, it } from "vitest";
import {
  AMT_KEYS,
  CA_AMT_CALIFORNIA_KEYS,
  CA_AMT_KEYS,
  CA_MILITARY_PAY_KEY,
  CA_MISC_DEDUCTION_KEYS,
  CA_NOL_KEYS,
  CA_RESIDENCY_FACT_KEYS,
  MORTGAGE_KEYS,
  caCaliforniaAmountKey,
  makeBusinessFactKey,
  makeRentalFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { CALIFORNIA_PART_BINDINGS } from "../../../../../src/state/ca/schedule-p-540nr/californiaParts.js";
import type { ScheduleP540NRFilingInfo } from "../../../../../src/state/ca/schedule-p-540nr/filingInfo.js";
import type { Bind } from "../../../../../src/state/ca/schedule-p-540nr/fromScheduleP.js";
import { PART_I_BINDINGS } from "../../../../../src/state/ca/schedule-p-540nr/partI.js";
import { exemptionAt } from "../../../../../src/state/ca/schedule-p/lines.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { mayamScenario } from "../../../../scenarios/synthetic/mayam/index.js";
import { pevinScenario as base } from "../../../../scenarios/synthetic/pevin/index.js";
import { evaluateReturn } from "./evaluateReturn.js";

const SP = (line: string) => `schedule-p-540nr.${line}`;
const NR = (line: string) => `form-540nr.${line}`;

/* The root a line is blank behind (gapsOnRead.ts), or undefined. */
const behindOf = (result: unknown) =>
  (result as { ok: boolean; behindGap?: { fieldId: string } } | undefined)?.behindGap?.fieldId;

/* A fact: [value] keeps the scenario's category, [value, category] sets it; undefined drops the key. */
type FactChange = unknown;

function evaluate(
  facts: Record<string, FactChange> = {},
  decisions: Record<string, unknown> = {},
  categories: Record<string, string> = {},
) {
  const template = base.facts[0]!;
  const kept = base.facts.filter((fact) => !(fact.key in facts));
  const added: TaxFactRow[] = Object.entries(facts)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      ...template,
      id: `f-${key}`,
      key,
      category: categories[key] ?? base.facts.find((fact) => fact.key === key)?.category ?? "other",
      value,
    }));
  const decided: AIDecisionRow[] = [
    ...base.decisions.filter((row) => !(row.decisionKey in decisions)),
    ...Object.entries(decisions)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) =>
        decisionRow({
          userId: base.userId,
          taxYear: base.taxYear,
          key,
          decision: value,
          rationale: "test",
        }),
      ),
  ];
  const result = evaluateScenario({
    filing: { id: "schedule-p-540nr-law-audit", taxYear: base.taxYear },
    facts: [...kept, ...added],
    decisions: decided,
    authEmail: null,
  });
  const field = (id: string) => {
    const [formId] = id.split(".");
    return result.forms.get(formId!)?.fields.find((each) => each.fieldId === id)?.result;
  };
  const value = (id: string) => {
    const each = field(id);
    return each?.ok ? each.value : undefined;
  };
  // A gap's reason; a blank line (ok false, no unsupported) has none.
  const reason = (id: string) => {
    const each = field(id) as { ok: boolean; reason?: string; unsupported?: boolean } | undefined;
    return each && !each.ok && each.unsupported === true ? each.reason : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const { pendingFacts } = pendingInputs(result);
  return {
    files,
    value,
    reason,
    behind: (id: string) => behindOf(field(id)),
    pending: pendingFacts,
  };
}

const STANDARD = {
  "medical.expenses_total": 0,
  "state_local_tax.real_estate": 0,
  "charitable.cash": 0,
  [CA_MISC_DEDUCTION_KEYS.investmentFees]: 0,
  [MORTGAGE_KEYS.interestForm1098]: undefined,
  [MORTGAGE_KEYS.outstandingPrincipalForm1098]: undefined,
  [MORTGAGE_KEYS.originationDateForm1098]: undefined,
};
const STANDARD_DECISIONS = {
  "decisions.itemize_vs_standard": "standard",
  "decisions.scope.must_file_schedule_a": false,
};
const ISO_KEY = base.facts.find((fact) => fact.key.includes(".iso_exercise."))!.key;
const NO_ISO = { [ISO_KEY]: undefined, [AMT_KEYS.isoSharesHeldAtYearEnd]: undefined };

/* A servicemember domiciled in Texas, stationed in California (Schedule CA (540NR) Part I line 2). */
const SERVICEMEMBER = {
  residency: "part_year_resident",
  domicileState: "TX",
  militaryStationState: "CA",
  daysInCalifornia: 273,
  ownedCaliforniaProperty: false,
};
const RESIDENCY_CATEGORY = { [CA_RESIDENCY_FACT_KEYS.taxpayer]: "identity" };

describe("schedule-p-540nr-F1: military pay of a servicemember domiciled outside California", () => {
  // Medical of $40,000: Schedule A line 4 is 40,000 − 7.5% × 281,000 = 18,925.
  const facts = {
    "medical.expenses_total": 40000,
    [CA_RESIDENCY_FACT_KEYS.taxpayer]: SERVICEMEMBER,
  };

  it("Part I line 2 takes 2.5% of federal AGI less the military pay", () => {
    const run = evaluate({ ...facts, [CA_MILITARY_PAY_KEY]: 80000 }, {}, RESIDENCY_CATEGORY);
    // 2.5% × (281,000 − 80,000) = 5,025, not 2.5% × 281,000 = 7,025.
    expect(run.value(SP("0.line.2_medical_dental_expenses"))).toBe(5025);
  });

  it("asks the military pay, and line 2 waits for it", () => {
    const run = evaluate(facts, {}, RESIDENCY_CATEGORY);
    expect(run.pending).toContain(CA_MILITARY_PAY_KEY);
    expect(run.value(SP("0.line.2_medical_dental_expenses"))).toBeUndefined();
  });

  it("line 15 takes Form 540NR line 19, which Schedule CA (540NR) line 1a column B takes the military pay out of", () => {
    const run = evaluate({ ...facts, [CA_MILITARY_PAY_KEY]: 80000 }, {}, RESIDENCY_CATEGORY);
    expect(run.value("schedule-ca-540nr.0.line.1a_subtractions")).toBe(80000);
    expect(run.reason(SP("0.line.15_taxable_income"))).toBeUndefined();
    expect(run.value(SP("0.line.15_taxable_income"))).toBe(
      run.value(NR("1.line.19_total_taxable_income")),
    );
  });

  it("a stated pay of 0 changes nothing", () => {
    const plain = evaluate({ "medical.expenses_total": 40000 });
    const run = evaluate({ ...facts, [CA_MILITARY_PAY_KEY]: 0 }, {}, RESIDENCY_CATEGORY);
    expect(run.value(SP("0.line.2_medical_dental_expenses"))).toBe(7025);
    expect(run.value(SP("0.line.15_taxable_income"))).toBe(
      plain.value(SP("0.line.15_taxable_income")),
    );
  });
});

describe("schedule-p-540nr-F4: investment interest on federal Schedule E", () => {
  const royalty = {
    propertyType: "royalties",
    royaltiesReceived: 12000,
    royaltyActivity: "portfolio",
    expenses: { otherInterest: 4000 },
  };
  const ROYALTY = makeRentalFactKey("north-ridge-royalty");

  it("a non-itemizer's line 7 is a gap, not blank, and line 14 reads it", () => {
    const run = evaluate({ ...STANDARD, [ROYALTY]: royalty }, STANDARD_DECISIONS, {
      [ROYALTY]: "rental",
    });
    expect(run.reason(SP("0.line.7_investment_interest_adjustment"))).toContain("Schedule E");
    expect(run.value(SP("0.line.14_total_adjustments_preferences"))).toBeUndefined();
  });

  it("a royalty with no interest leaves line 7 blank", () => {
    const run = evaluate(
      { ...STANDARD, [ROYALTY]: { ...royalty, expenses: {} } },
      STANDARD_DECISIONS,
      { [ROYALTY]: "rental" },
    );
    expect(run.reason(SP("0.line.7_investment_interest_adjustment"))).toBeUndefined();
    expect(run.value(SP("0.line.7_investment_interest_adjustment"))).toBeUndefined();
  });
});

describe("schedule-p-540nr-F5: shares sold in the year of exercise", () => {
  // The gap is named once, at line 10; every line that reads it is blank behind it.
  it("line 10 is the gap, and lines 14, 29d, 29 and 45 and Form 540NR lines 71 and 74 are blank behind it", () => {
    const run = evaluate({ [AMT_KEYS.isoSharesHeldAtYearEnd]: false });
    const root = SP("0.line.10_iso_cqso");
    expect(run.reason(root)).toContain("sold in the year");
    const behind = [
      SP("0.line.14_total_adjustments_preferences"),
      SP("1.line.29d_iso_cqso"),
      SP("1.line.29_adjustments_preferences_total"),
      SP("1.line.45_alternative_minimum_tax"),
      NR("2.line.71_alternative_minimum_tax"),
      NR("2.line.74_total_tax"),
    ];
    for (const id of behind) {
      expect(run.value(id)).toBeUndefined();
      expect(run.behind(id)).toBe(root);
    }
  });
});

describe("schedule-p-540nr-F6: an itemizer with nothing on Part I lines 1 to 13", () => {
  // Gifts and mortgage interest only: no medical, property tax or fees.
  const facts = {
    ...NO_ISO,
    "medical.expenses_total": 0,
    "state_local_tax.real_estate": 0,
    [CA_MISC_DEDUCTION_KEYS.investmentFees]: 0,
  };
  const filesP = { "decisions.scope.must_file_schedule_p_540nr": true };

  it("line 19 combines lines 15 to 18 and the schedule reaches line 45", () => {
    const run = evaluate(facts, filesP);
    expect(run.value(SP("0.line.14_total_adjustments_preferences"))).toBeUndefined();
    const line15 = run.value(SP("0.line.15_taxable_income")) as number;
    const line18 = (run.value(SP("0.line.18_itemized_deductions_limitation")) as number) ?? 0;
    expect(run.value(SP("0.line.19_combine_lines_14_through_18"))).toBe(line15 - line18);
    expect(run.value(SP("1.line.45_alternative_minimum_tax"))).toBe(0);
    expect(run.value(NR("2.line.74_total_tax"))).toBeDefined();
  });

  it("with no AMT and no adjustment, the schedule does not file", () => {
    const run = evaluate(facts);
    expect(run.files("schedule-p-540nr")).toBe(false);
    expect(run.value(NR("2.line.74_total_tax"))).toBeDefined();
  });
});

describe("schedule-p-540nr-F16: an NOL that FTB 3805V figures", () => {
  it("line 16 carries Schedule CA (540NR)'s gap, and so do lines 21 and 45 and Form 540NR line 71", () => {
    const run = evaluate(
      {
        [CA_NOL_KEYS.priorYearCarryovers]: [
          { yearOfLoss: 2022, type: "GEN", initialLoss: 150000, carryoverFrom2024: 100000 },
        ],
        [CA_AMT_KEYS.nolCarryover]: 100000,
      },
      {},
      { [CA_NOL_KEYS.priorYearCarryovers]: "other" },
    );
    const root = "schedule-ca-540nr.2.line.b9b1_subtractions";
    expect(run.reason(root)).toContain("FTB 3805V");
    for (const line of [
      "0.line.16_nol_deductions",
      "0.line.19_combine_lines_14_through_18",
      "0.line.21_alternative_minimum_taxable_income",
      "1.line.45_alternative_minimum_tax",
    ]) {
      expect(run.value(SP(line))).toBeUndefined();
      expect(run.behind(SP(line))).toBe(root);
    }
    expect(run.behind(NR("2.line.71_alternative_minimum_tax"))).toBe(root);
    expect(run.value(NR("2.line.71_alternative_minimum_tax"))).toBeUndefined();
  });
});

/* A hand-made Schedule P (540NR): the fields given, everything else blank. */
const runLine = (
  field: string,
  values: Record<string, unknown>,
  info: Partial<ScheduleP540NRFilingInfo>,
) =>
  (CALIFORNIA_PART_BINDINGS[field] as Bind)(
    values as Parameters<Bind>[0],
    info as ScheduleP540NRFilingInfo,
  );

describe("schedule-p-540nr-F17: a California NOL added back on line 26", () => {
  const LINE_31 = "1.line.31_california_amt_nol_deduction";

  it("line 31 takes the California AMT NOL when line 26 holds the add-back", () => {
    const values = {
      "1.line.26_nol_adjustment": 50000,
      "1.line.30_combine_lines_28_and_29": 350000,
    };
    expect(runLine(LINE_31, values, { caAmtNolCaliforniaCarryover: 50000 })).toBe(50000);
    expect(runLine(LINE_31, values, {})).toBeUndefined();
  });

  it("a stated column E NOL asks the California AMT NOL, and line 32 waits for it", () => {
    const run = evaluate(
      {
        [caCaliforniaAmountKey("b9b2")]: -50000,
        [CA_AMT_CALIFORNIA_KEYS.nolCarryover]: undefined,
      },
      {},
      { [caCaliforniaAmountKey("b9b2")]: "state_local_tax" },
    );
    expect(run.value(SP("1.line.26_nol_adjustment"))).toBe(50000);
    expect(run.pending).toContain(CA_AMT_CALIFORNIA_KEYS.nolCarryover);
    expect(run.value(SP("1.line.32_california_amt_agi"))).toBeUndefined();
  });
});

describe("schedule-p-540nr-F19: the AMTI exclusion of a business owner", () => {
  const BUSINESS = makeBusinessFactKey("pevin-consulting");

  it("asks the exclusion of a return with a Schedule C, and line 19 waits for it", () => {
    const run = evaluate(
      {
        [BUSINESS]: {
          name: "Pevin Consulting",
          activity: "Management consulting",
          code: "541600",
          accountingMethod: "cash",
          materiallyParticipated: true,
          grossReceipts: 300000,
          expenses: {},
        },
      },
      {},
      { [BUSINESS]: "self_employment" },
    );
    expect(run.pending).toContain(CA_AMT_KEYS.amtiExclusion);
    expect(run.value(SP("0.line.19_combine_lines_14_through_18"))).toBeUndefined();
    expect(run.value(SP("1.line.28_combine_lines_25_through_27"))).toBeUndefined();
  });

  it("with the exclusion stated, line 17 takes the business income off AMTI", () => {
    const run = evaluate({
      [CA_AMT_KEYS.amtiExclusion]: { aggregateGrossReceipts: 300000, businessTaxableIncome: 50000 },
      [CA_AMT_CALIFORNIA_KEYS.amtiExclusionBusinessIncome]: 50000,
    });
    expect(run.value(SP("0.line.17_amti_exclusion"))).toBe(50000);
    expect(run.value(SP("0.line.19_combine_lines_14_through_18"))).toBe(466500 - 50000);
    expect(run.value(SP("1.line.27_amti_exclusion"))).toBe(50000);
  });
});

describe("who files: Schedule P (540NR)'s own lines", () => {
  it("files when line 45 shows AMT (pevin)", () => {
    const run = evaluate();
    expect(run.files("schedule-p-540nr")).toBe(true);
    expect(run.value(SP("1.line.45_alternative_minimum_tax"))).toBe(7829);
  });

  it("an itemizer with adjustments under the exemption and no AMT does not file", () => {
    const run = evaluate(NO_ISO);
    expect(run.files("schedule-p-540nr")).toBe(false);
    expect(run.value(NR("2.line.71_alternative_minimum_tax"))).toBeUndefined();
  });
});

describe("Schedule P (540)'s fixes, copied to this schedule", () => {
  it("line 22 takes the exemption of the California filing status", () => {
    const line22 = PART_I_BINDINGS["1.line.22_exemption_amount"]!;
    const values = { "0.line.21_alternative_minimum_taxable_income": 300000 };
    const info = { filingStatus: "single", californiaFilingStatus: "married_filing_jointly" };
    expect(line22(values as Parameters<Bind>[0], info as unknown as ScheduleP540NRFilingInfo)).toBe(
      exemptionAt(300000, "married_filing_jointly"),
    );
  });

  it("a Section B1 line with a credit is blank behind the gap Part III line 11 reads (mayam)", () => {
    // Shares sold in the year of exercise: line 10 is the gap, and line 11 is blank behind it.
    const run = evaluateReturn({ [AMT_KEYS.isoSharesHeldAtYearEnd]: false }, {}, mayamScenario);
    const root = SP("0.line.10_iso_cqso");
    for (const line of [
      "2.part3.11_tax_balance_col_c",
      "2.part3.12_joint_custody_hoh_credit_used_col_b",
      "2.part3.15_renters_credit_used_col_b",
    ]) {
      expect(run.value(SP(line))).toBeUndefined();
      expect(behindOf(run.field(SP(line)))).toBe(root);
    }
    // Line 13 takes no credit: plain blank, not behind the gap.
    expect(
      behindOf(run.field(SP("2.part3.13_dependent_parent_credit_used_col_b"))),
    ).toBeUndefined();
  });
});
