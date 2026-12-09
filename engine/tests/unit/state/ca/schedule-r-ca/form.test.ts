/*
 * Schedule R (California) on a whole return: who files, the parts an
 * individual leaves blank, what is asked, Part B, and the check of Schedule
 * CA (540NR) line 3 column E (decision schedule-r-ca-3). The synthetic
 * paedrig scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_FILING_STATUS_KEY,
  caCaliforniaAmountKey,
  makeBusinessFactKey,
  makeCaApportioningBusinessKey,
  makeOtherStateTaxFactKey,
  SPOUSE_KEYS,
  type BusinessFactValue,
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

  it("files for a resident on Form 540 when eligible for the other state tax credit, with no column E check", () => {
    const nyTax: TaxFactRow = {
      id: "f-other-state-ny",
      userId: base.userId,
      taxYear: base.taxYear,
      category: "state_local_tax",
      key: makeOtherStateTaxFactKey("ny"),
      value: {
        state: "NY",
        taxPaid: 3_000,
        otherStateAdjustedGrossIncome: 50_000,
        items: [{ description: "Business", californiaAmount: 50_000, otherStateAmount: 50_000 }],
      },
      sourceNote: "test",
      createdAt: "2026-12-07T00:00:00Z",
    };
    const scenario = run(
      [...factsWith({}, [COLUMN_E_LINE_3, caCaliforniaAmountKey("c15")]), nyTax],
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

  it("files for a resident on Form 540 when Schedule S files by explicit decision", () => {
    const scenario = run(
      factsWith({}, [COLUMN_E_LINE_3, caCaliforniaAmountKey("c15")]),
      decisionsWith({
        "decisions.scope.ca_residency": "full_year",
        "decisions.scope.must_file_540nr": false,
        "decisions.scope.must_file_ca_540": true,
        "decisions.scope.must_file_schedule_s": true,
      }),
    );
    expect(files(scenario)).toBe(true);
  });

  it("does not file for a Form 540 resident ineligible for the other state tax credit", () => {
    const baseResident = decisionsWith({
      "decisions.scope.ca_residency": "full_year",
      "decisions.scope.must_file_540nr": false,
      "decisions.scope.must_file_ca_540": true,
    });
    // No other-state tax fact (e.g. multistate business only in no-income-tax states).
    expect(
      files(run(factsWith({}, [COLUMN_E_LINE_3, caCaliforniaAmountKey("c15")]), baseResident)),
    ).toBe(false);
    // Reverse-credit state (Oregon): California resident is not eligible for the credit on Schedule S.
    const oregonTax: TaxFactRow = {
      id: "f-other-state-or",
      userId: base.userId,
      taxYear: base.taxYear,
      category: "state_local_tax",
      key: makeOtherStateTaxFactKey("or"),
      value: { state: "OR", taxPaid: 2_500 },
      sourceNote: "test",
      createdAt: "2026-12-07T00:00:00Z",
    };
    expect(
      files(
        run(
          [...factsWith({}, [COLUMN_E_LINE_3, caCaliforniaAmountKey("c15")]), oregonTax],
          baseResident,
        ),
      ),
    ).toBe(false);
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

describe("header names follow California filing status (schedule-r-ca-F9)", () => {
  const spouseFacts: TaxFactRow[] = [
    {
      id: "f-spouse-first",
      userId: base.userId,
      taxYear: base.taxYear,
      category: "identity",
      key: SPOUSE_KEYS.firstName,
      value: "Maren",
      sourceNote: "test",
      createdAt: "2026-12-07T00:00:00Z",
    },
    {
      id: "f-spouse-last",
      userId: base.userId,
      taxYear: base.taxYear,
      category: "identity",
      key: SPOUSE_KEYS.lastName,
      value: "Corvane",
      sourceNote: "test",
      createdAt: "2026-12-07T00:00:00Z",
    },
  ];
  const HEADER_NAME_FIELDS = [
    "schedule-r-ca.0.header.name",
    "schedule-r-ca.1.header.name",
    "schedule-r-ca.2.header.taxpayer_name",
  ];

  const caStatusFact = (value: string): TaxFactRow => ({
    id: `f-ca-status-${value}`,
    userId: base.userId,
    taxYear: base.taxYear,
    category: "state_local_tax",
    key: CA_FILING_STATUS_KEY,
    value,
    sourceNote: "test",
    createdAt: "2026-12-07T00:00:00Z",
  });

  it("prints only the primary taxpayer on a federal MFJ / California MFS return", () => {
    const scenario = run(
      [...base.facts, ...spouseFacts, caStatusFact("married_filing_separately")],
      decisionsWith({
        "decisions.scope.filing_status": "married_filing_jointly",
      }),
    );
    for (const id of HEADER_NAME_FIELDS) {
      expect(valueOf(scenario, id), id).toBe("Paedrig Corvane");
    }
  });

  it("prints both names on a federal single / California MFJ (RDP) return", () => {
    const scenario = run(
      [...base.facts, ...spouseFacts, caStatusFact("married_filing_jointly")],
      decisionsWith({
        "decisions.scope.filing_status": "single",
      }),
    );
    for (const id of HEADER_NAME_FIELDS) {
      expect(valueOf(scenario, id), id).toBe("Paedrig Corvane & Maren Corvane");
    }
  });
});

describe("Schedule R-2 line 5b when line 5a is No (schedule-r-ca-F10)", () => {
  it("prints 'no' on line 5b and leaves the description blank when line 5a is false and line 5b is false", () => {
    const questionnaire = {
      ...business().questionnaire!,
      reasonableApproximationUsed: false,
      approximationDescription: undefined,
      approximationMethodChanged: false,
      newMethodDescription: undefined,
    };
    const scenario = run(factsWith({ [BUSINESS]: { ...business(), questionnaire } }));
    expect(valueOf(scenario, "schedule-r-ca.3.r2.5a_reasonable_approximation_used")).toBe("no");
    expect(valueOf(scenario, "schedule-r-ca.3.r2.5b_approximation_method_changed")).toBe("no");
    expect(valueOf(scenario, "schedule-r-ca.3.r2.5b_new_method_description")).toBeUndefined();
    expect(pendingInputs(scenario).pendingFacts).not.toContain(BUSINESS);
  });

  it("prints 'yes' and the new method description on line 5b when line 5a is false and line 5b is true", () => {
    const questionnaire = {
      ...business().questionnaire!,
      reasonableApproximationUsed: false,
      approximationDescription: undefined,
      approximationMethodChanged: true,
      newMethodDescription: "Switched from approximation to actual customer addresses",
    };
    const scenario = run(factsWith({ [BUSINESS]: { ...business(), questionnaire } }));
    expect(valueOf(scenario, "schedule-r-ca.3.r2.5a_reasonable_approximation_used")).toBe("no");
    expect(valueOf(scenario, "schedule-r-ca.3.r2.5b_approximation_method_changed")).toBe("yes");
    expect(valueOf(scenario, "schedule-r-ca.3.r2.5b_new_method_description")).toBe(
      "Switched from approximation to actual customer addresses",
    );
    expect(pendingInputs(scenario).pendingFacts).not.toContain(BUSINESS);
  });

  it("asks for line 5b (and its description when yes) even when line 5a is false", () => {
    const { approximationMethodChanged: _, ...without5b } = business().questionnaire!;
    const missing5b = run(
      factsWith({
        [BUSINESS]: {
          ...business(),
          questionnaire: { ...without5b, reasonableApproximationUsed: false },
        },
      }),
    );
    expect(pendingInputs(missing5b).pendingFacts).toContain(BUSINESS);

    const missingDescription = run(
      factsWith({
        [BUSINESS]: {
          ...business(),
          questionnaire: {
            ...business().questionnaire!,
            reasonableApproximationUsed: false,
            approximationMethodChanged: true,
            newMethodDescription: undefined,
          },
        },
      }),
    );
    expect(pendingInputs(missingDescription).pendingFacts).toContain(BUSINESS);
  });
});

describe("Schedule CA (540NR) lines 3 and 5 column E (decision schedule-r-ca-3)", () => {
  it("transfers line 18b onto line 3 column E when unstated for a nonresident whose Schedule C businesses all apportion", () => {
    const scenario = run(factsWith({}, [COLUMN_E_LINE_3]));
    expect(valueOf(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts")).toBe(52_800);
    expect(pendingInputs(scenario).pendingFacts).not.toContain(COLUMN_E_LINE_3);
  });

  it("a stated amount other than line 18b is a gap that names both", () => {
    const scenario = run(factsWith({ [COLUMN_E_LINE_3]: 60_000 }));
    const result = field(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts");
    expect(result?.ok).toBe(false);
    expect(JSON.stringify(result)).toContain("60000");
    expect(JSON.stringify(result)).toContain("52800");
  });

  it("propagates a Schedule R line 18b gap onto line 3 column E and Form 540NR even when line 3 is stated as $0", () => {
    const noSales: CaApportioningBusinessFactValue = { ...business(), sales: {} };
    const scenario = run(factsWith({ [BUSINESS]: noSales, [COLUMN_E_LINE_3]: 0 }));
    const b3 = field(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts");
    const c27 = field(scenario, "schedule-ca-540nr.3.line.c27_ca_amounts");
    const tax = field(scenario, "form-540nr.1.line.37_ca_tax_before_exemption_credits");
    expect(b3?.ok).toBe(false);
    expect(JSON.stringify(b3)).toContain("unsupported");
    expect(c27?.ok).toBe(false);
    expect(tax?.ok).toBe(false);
  });

  it("waits on line 3 column E when Schedule R amounts are incomplete even when line 3 is stated as $0", () => {
    const incomplete = { ...business(), qualifiedBusinessActivity: true };
    const scenario = run(factsWith({ [BUSINESS]: incomplete, [COLUMN_E_LINE_3]: 0 }));
    expect(valueOf(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts")).toBeUndefined();
    expect(valueOf(scenario, "schedule-ca-540nr.3.line.c27_ca_amounts")).toBeUndefined();
    expect(
      valueOf(scenario, "form-540nr.1.line.37_ca_tax_before_exemption_credits"),
    ).toBeUndefined();
    expect(pendingInputs(scenario).pendingFacts).toContain(BUSINESS);
  });

  it("a part-year resident's line 3 column E emits a named gap naming line 18b", () => {
    const scenario = run(
      factsWith({ [COLUMN_E_LINE_3]: 60_000 }),
      decisionsWith({ "decisions.scope.ca_residency": "part_year" }),
    );
    const result = field(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts");
    expect(result?.ok).toBe(false);
    expect(JSON.stringify(result)).toContain("unsupported");
    expect(JSON.stringify(result)).toContain("52800");
  });

  it("a mixed Schedule C return (another Schedule C without Schedule R) emits a named gap on line 3", () => {
    const secondBusiness: BusinessFactValue = {
      owner: "taxpayer",
      activity: "Nevada consulting",
      code: "541611",
      name: "Sierra Consulting",
      address: { street: "100 Center St", city: "Reno", state: "NV", zip: "89501" },
      accountingMethod: "cash",
      materiallyParticipated: true,
      startedThisYear: false,
      paymentsRequire1099: false,
      sellsGoods: false,
      grossReceipts: 40_000,
      expenses: {},
      specifiedService: false,
    };
    const extra: TaxFactRow = {
      id: "f-second-business",
      userId: base.userId,
      taxYear: base.taxYear,
      category: "self_employment",
      key: makeBusinessFactKey("sierra-consulting"),
      value: secondBusiness,
      sourceNote: "test",
      createdAt: "2026-12-07T00:00:00Z",
    };
    const scenario = run([...factsWith({ [COLUMN_E_LINE_3]: 0 }), extra]);
    const result = field(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts");
    expect(result?.ok).toBe(false);
    expect(JSON.stringify(result)).toContain("unsupported");
    expect(JSON.stringify(result)).toContain("52800");
  });

  it("a Schedule R on line 5 (businessId omitted) does not check line 3, and guards line 5 column E", () => {
    const { businessId: _, ...lineFive } = business();
    const scenario = run(factsWith({ [BUSINESS]: lineFive, [COLUMN_E_LINE_3]: 60_000 }));
    expect(valueOf(scenario, "schedule-ca-540nr.1.line.b3_ca_amounts")).toBe(60_000);
    const b5 = field(scenario, "schedule-ca-540nr.1.line.b5_ca_amounts");
    expect(b5?.ok).toBe(false);
    expect(JSON.stringify(b5)).toContain("unsupported");
    expect(JSON.stringify(b5)).toContain("52800");

    // Propagates a line 18b gap onto line 5 column E even when b5 is stated as $0.
    const noSalesLineFive = { ...lineFive, sales: {} };
    const b5Fact: TaxFactRow = {
      id: "f-b5",
      userId: base.userId,
      taxYear: base.taxYear,
      category: "state_local_tax",
      key: caCaliforniaAmountKey("b5"),
      value: 0,
      sourceNote: "test",
      createdAt: "2026-12-07T00:00:00Z",
    };
    const gapped = run([...factsWith({ [BUSINESS]: noSalesLineFive }), b5Fact]);
    const b5Gap = field(gapped, "schedule-ca-540nr.1.line.b5_ca_amounts");
    expect(b5Gap?.ok).toBe(false);
    expect(JSON.stringify(b5Gap)).toContain("no sales");
  });
});
