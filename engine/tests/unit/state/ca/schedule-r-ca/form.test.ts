/*
 * Schedule R (California) on a whole return: who files, the parts an
 * individual leaves blank, what is asked, Part B, and the check of Schedule
 * CA (540NR) line 3 column E (decision schedule-r-ca-3). The synthetic
 * paedrig scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  caCaliforniaAmountKey,
  makeCaApportioningBusinessKey,
  type CaApportioningBusinessFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { paedrigScenario as base } from "../../../../scenarios/synthetic/paedrig/index.js";

const BUSINESS = makeCaApportioningBusinessKey("corvane-survey");
const COLUMN_E_LINE_3 = caCaliforniaAmountKey("b3");
const FORM = "schedule-r-ca";

const business = () =>
  base.facts.find((fact) => fact.key === BUSINESS)!.value as CaApportioningBusinessFactValue;

function factsWith(replace: Record<string, unknown> = {}, drop: string[] = []): TaxFactRow[] {
  return base.facts
    .filter((fact) => !drop.includes(fact.key))
    .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact));
}

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function decisionsWith(replace: Record<string, unknown>): AIDecisionRow[] {
  const kept = base.decisions.filter((row) => !(row.decisionKey in replace));
  return [...kept, ...Object.entries(replace).map(([key, value]) => decision(key, value))];
}

function run(facts = base.facts, decisions = base.decisions) {
  return evaluateScenario({
    filing: { id: base.name, taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
}

type Evaluated = ReturnType<typeof run>;
const files = (scenario: Evaluated, formId = FORM) => {
  const form = scenario.forms.get(formId);
  return form?.mustFile.ok === true ? form.mustFile.value : undefined;
};
const field = (scenario: Evaluated, fieldId: string) => {
  const formId = fieldId.slice(0, fieldId.indexOf("."));
  return scenario.forms.get(formId)?.fields.find((entry) => entry.fieldId === fieldId)?.result;
};
const valueOf = (scenario: Evaluated, fieldId: string) => {
  const result = field(scenario, fieldId);
  return result?.ok ? result.value : undefined;
};

describe("who files", () => {
  it("files with a stated apportioning business and Form 540NR", () => {
    expect(files(run())).toBe(true);
  });

  it("does not file with no apportioning business, and Schedule CA (540NR) is unchanged", () => {
    const scenario = run(factsWith({}, [BUSINESS]));
    expect(files(scenario)).toBe(false);
    expect(valueOf(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts")).toBe(52_800);
  });

  it("does not file without a California return", () => {
    const scenario = run(base.facts, decisionsWith({ "decisions.scope.must_file_540nr": false }));
    expect(files(scenario)).toBe(false);
  });

  it("files for a resident on Form 540 (the other state tax credit), with no column E check", () => {
    const scenario = run(
      factsWith({}, [COLUMN_E_LINE_3, caCaliforniaAmountKey("c15")]),
      decisionsWith({
        "decisions.scope.ca_residency": "full_year",
        "decisions.scope.must_file_540nr": false,
        "decisions.scope.must_file_ca_540": true,
      }),
    );
    expect(files(scenario)).toBe(true);
    expect(valueOf(scenario, "schedule-r-ca.0.line.18b_business_income_apportioned_ca")).toBe(
      52_800,
    );
  });

  it("the explicit decision wins", () => {
    const scenario = run(
      base.facts,
      decisionsWith({ "decisions.scope.must_file_schedule_r_ca": false }),
    );
    expect(files(scenario)).toBe(false);
  });
});

describe("the lines an individual completes", () => {
  it("lines 17, 18a and 18b", () => {
    const scenario = run();
    expect(valueOf(scenario, "schedule-r-ca.0.line.17_business_income_for_apportionment")).toBe(
      150_000,
    );
    expect(valueOf(scenario, "schedule-r-ca.0.line.18a_apportionment_percentage_whole")).toBe(
      "035",
    );
    expect(valueOf(scenario, "schedule-r-ca.0.line.18a_apportionment_percentage_decimal")).toBe(
      "2000",
    );
    expect(valueOf(scenario, "schedule-r-ca.0.line.18b_business_income_apportioned_ca")).toBe(
      52_800,
    );
  });

  it("leaves a corporation's lines blank", () => {
    const scenario = run();
    for (const id of [
      "schedule-r-ca.0.line.1a_net_income_after_state_adjustments",
      "schedule-r-ca.0.line.27_net_ca_nonbusiness_income",
      "schedule-r-ca.1.line.35_net_income_california_purposes",
      "schedule-r-ca.4.r6.15_contributions_adjustment",
      "schedule-r-ca.5.r7.total_group_self_assessed_tax",
    ]) {
      expect(valueOf(scenario, id)).toBeUndefined();
      expect(field(scenario, id)?.ok).toBe(false);
      expect(JSON.stringify(field(scenario, id))).not.toContain("unsupported");
    }
  });

  it("leaves Part B blank on a single-sales factor schedule", () => {
    expect(valueOf(run(), "schedule-r-ca.2.r1.part_b_5_apportionment_percentage_col_c_whole")).toBe(
      undefined,
    );
  });
});

describe("Part B for a business with qualified business activities", () => {
  const threeFactor: CaApportioningBusinessFactValue = {
    ...business(),
    qualifiedBusinessActivity: true,
    sales: { tangibleEverywhere: 500_000, shippedFromWithinToCalifornia: 200_000 },
    property: {
      buildings: {
        everywhere: { beginning: 300_000, end: 300_000 },
        california: { beginning: 150_000, end: 150_000 },
      },
    },
    payroll: { everywhere: 230_000, california: 46_000 },
  };

  it("fills Part B and leaves Part A blank", () => {
    const scenario = run(factsWith({ [BUSINESS]: threeFactor }));
    // Property 50%, payroll 20%, sales 40%: line 4 is 110%, line 5 36.6667%.
    expect(valueOf(scenario, "schedule-r-ca.2.r1.part_b_4_total_percent_col_c_whole")).toBe("110");
    expect(
      valueOf(scenario, "schedule-r-ca.2.r1.part_b_5_apportionment_percentage_col_c_decimal"),
    ).toBe("6667");
    expect(valueOf(scenario, "schedule-r-ca.2.r1.part_a_1_total_sales_col_a")).toBeUndefined();
    // 150,000 × 36.6667% = 55,000.05.
    expect(valueOf(scenario, "schedule-r-ca.0.line.18b_business_income_apportioned_ca")).toBe(
      55_000,
    );
  });

  it("asks for payroll when it is missing", () => {
    const { payroll: _, ...withoutPayroll } = threeFactor;
    const scenario = run(factsWith({ [BUSINESS]: withoutPayroll }));
    expect(pendingInputs(scenario).pendingFacts).toContain(BUSINESS);
  });
});

describe("what is asked", () => {
  it("nothing on the base return", () => {
    expect(pendingInputs(run()).pendingFacts).not.toContain(BUSINESS);
  });

  it("an explanation the form asks for", () => {
    const questionnaire = { ...business().questionnaire!, itemsTreatedConsistently: false };
    const scenario = run(factsWith({ [BUSINESS]: { ...business(), questionnaire } }));
    expect(pendingInputs(scenario).pendingFacts).toContain(BUSINESS);
  });

  it("a Schedule C that is not on the return", () => {
    const scenario = run(factsWith({ [BUSINESS]: { ...business(), businessId: "unknown" } }));
    expect(pendingInputs(scenario).pendingFacts).toContain(BUSINESS);
  });
});

describe("Schedule CA (540NR) line 3 column E (decision schedule-r-ca-3)", () => {
  it("a stated amount other than line 18b is a gap that names both", () => {
    const scenario = run(factsWith({ [COLUMN_E_LINE_3]: 60_000 }));
    const result = field(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts");
    expect(result?.ok).toBe(false);
    expect(JSON.stringify(result)).toContain("60000");
    expect(JSON.stringify(result)).toContain("52800");
  });

  it("a part-year resident's column E is not checked", () => {
    const scenario = run(
      factsWith({ [COLUMN_E_LINE_3]: 60_000 }),
      decisionsWith({ "decisions.scope.ca_residency": "part_year" }),
    );
    expect(valueOf(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts")).toBe(60_000);
  });

  it("a Schedule R on line 5 does not check line 3", () => {
    const { businessId: _, ...lineFive } = business();
    const scenario = run(factsWith({ [BUSINESS]: lineFive, [COLUMN_E_LINE_3]: 60_000 }));
    expect(valueOf(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts")).toBe(60_000);
  });
});
