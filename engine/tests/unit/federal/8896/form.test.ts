/*
 * Form 8896 on a whole return: who files, each line, the gaps, the Schedule C
 * deduction that line 6 lowers, and Form 3800 line 1m. The synthetic aludra
 * scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeGeneralBusinessCreditFactKey,
  makeLowSulfurDieselFactKey,
  makePartnershipK1FactKey,
  makeWorkOpportunityEmployeeFactKey,
  type BusinessFactValue,
  type LowSulfurDieselFactValue,
  type PartnershipK1FactValue,
  type WorkOpportunityEmployeeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import {
  FACILITY_KEY,
  PARTNERSHIP_ID,
  REFINERY_KEY,
  caprockK1,
  hydrotreater,
  refinery,
} from "../../../scenarios/synthetic/aludra/facts.js";
import { aludraScenario as base } from "../../../scenarios/synthetic/aludra/index.js";

const K1_KEY = makePartnershipK1FactKey(PARTNERSHIP_ID);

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

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const facility = (value: Partial<LowSulfurDieselFactValue>) => ({
  [FACILITY_KEY]: { ...hydrotreater, ...value },
});
const business = (value: Partial<BusinessFactValue>) => ({
  [REFINERY_KEY]: { ...refinery, ...value },
});
/* The K-1 without its box 15 code AI. */
const noK1Credit: PartnershipK1FactValue = {
  ...caprockK1,
  boxes: caprockK1.boxes.filter((box) => box.code !== "AI"),
};

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8896-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-8896", id);
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

const L1 = "0.line.1_low_sulfur_diesel_gallons";
const L2 = "0.line.2_gallons_times_rate";
const L3 = "0.line.3_qualified_costs_limitation";
const L4 = "0.line.4_prior_year_credits_allowed";
const L5 = "0.line.5_remaining_costs_limitation";
const L6 = "0.line.6_smaller_of_line_5_or_2";
const L7 = "0.line.7_pass_through_credit";
const L8 = "0.line.8_total_credit";
const L9 = "0.line.9_allocated_to_patrons";
const L10 = "0.line.10_cooperative_net_credit";
const COL_E = "2.part3.1m_form_8896_col_e";
const SUPPLIES = "0.line.22";
const STATED_SUPPLIES = 620_000;

describe("the aludra return", () => {
  const out = evaluate(base.facts);

  it("fills lines 1 to 8, and lines 9 and 10 stay blank (cooperatives only)", () => {
    expect(out.files("form-8896")).toBe(true);
    expect(out.line(L1)).toBe(1_000_000);
    expect(out.line(L2)).toBe(50_000);
    expect(out.line(L3)).toBe(8_000_000);
    expect(out.line(L4)).toBe(7_960_000);
    expect(out.line(L5)).toBe(40_000);
    expect(out.line(L6)).toBe(40_000);
    expect(out.line(L7)).toBe(3_000);
    expect(out.line(L8)).toBe(43_000);
    expect(out.line(L9)).toBeUndefined();
    expect(out.line(L10)).toBeUndefined();
    expect(out.missing("form-8896")).toEqual([]);
  });

  it("Schedule C line 22 is the stated supplies less line 6 (section 280C(d))", () => {
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES - 40_000);
  });

  it("Form 3800 line 1m equals line 8", () => {
    expect(out.value("form-3800", COL_E)).toBe(43_000);
  });
});

describe("no facts, nothing changes", () => {
  it("no facility and no code AI: no Form 8896, no Form 3800, Schedule C keeps its supplies", () => {
    const out = evaluate(factsWith({ [FACILITY_KEY]: undefined, [K1_KEY]: noK1Credit }));
    expect(out.files("form-8896")).toBe(false);
    expect(out.files("form-3800")).toBe(false);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
  });
});

describe("who files", () => {
  it("a K-1 alone does not file it; Form 3800 takes the K-1", () => {
    const out = evaluate(factsWith({ [FACILITY_KEY]: undefined }));
    expect(out.files("form-8896")).toBe(false);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
    expect(out.value("form-3800", COL_E)).toBe(3_000);
  });

  it("a K-1 alone files with the decision: lines 1 to 6 blank, line 8 is line 7", () => {
    const out = evaluate(factsWith({ [FACILITY_KEY]: undefined }), [
      ...base.decisions,
      decision("decisions.scope.must_file_8896", true),
    ]);
    expect(out.files("form-8896")).toBe(true);
    expect(out.line(L1)).toBeUndefined();
    expect(out.line(L6)).toBeUndefined();
    expect(out.line(L7)).toBe(3_000);
    expect(out.line(L8)).toBe(3_000);
    expect(out.value("form-3800", COL_E)).toBe(3_000);
  });

  it("the facility alone: line 7 blank, line 8 is line 6", () => {
    const out = evaluate(factsWith({ [K1_KEY]: noK1Credit }));
    expect(out.line(L7)).toBeUndefined();
    expect(out.line(L8)).toBe(40_000);
    expect(out.value("form-3800", COL_E)).toBe(40_000);
  });

  it("the election not to take the credit: no form, no reduction, no own credit on Form 3800", () => {
    const out = evaluate(factsWith(facility({ electNotToClaim: true })));
    expect(out.files("form-8896")).toBe(false);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
    expect(out.value("form-3800", COL_E)).toBe(3_000);
  });

  it("the decision false with a claimed facility: line 1m is a gap, never the deduction and the credit both lost", () => {
    const out = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8896", false),
    ]);
    expect(out.files("form-8896")).toBe(false);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
  });

  it("a spouse's separate-return electNotToClaim does not mix with the taxpayer's claimed credit (8896-F1)", () => {
    const spouseId = "spouse-unit";
    const spouseBizKey = makeBusinessFactKey(spouseId);
    const spouseBiz: BusinessFactValue = {
      ...refinery,
      owner: "spouse",
      name: "Spouse Refinery",
    };
    const spouseFacility: LowSulfurDieselFactValue = {
      ...hydrotreater,
      businessKey: spouseBizKey,
      electNotToClaim: true,
    };
    const mfsDecisions = base.decisions.map((entry) =>
      entry.decisionKey === "decisions.scope.filing_status"
        ? { ...entry, decision: "married_filing_separately" }
        : entry,
    );
    const out = evaluate(
      factsWith({}, [
        row("self_employment", spouseBizKey, spouseBiz),
        row("self_employment", makeLowSulfurDieselFactKey(spouseId), spouseFacility),
      ]),
      mfsDecisions,
    );
    expect(out.files("form-8896")).toBe(true);
    expect(out.line(L6)).toBe(40_000);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES - 40_000);
    expect(out.value("form-3800", COL_E)).toBe(43_000);
  });

  it("no IRS certification: no credit, no form, no reduction", () => {
    const out = evaluate(factsWith(facility({ certifiedByIrs: false })));
    expect(out.files("form-8896")).toBe(false);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
    expect(out.value("form-3800", COL_E)).toBe(3_000);
  });

  it("more than 1,500 refinery employees: not a small business refiner", () => {
    const out = evaluate(factsWith(facility({ moreThan1500RefineryEmployees: true })));
    expect(out.files("form-8896")).toBe(false);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
  });

  it("2002 runs above 205,000 barrels: not a small business refiner; at 205,000 the form files with 0", () => {
    const above = evaluate(factsWith(facility({ averageDailyRefineryRuns2002: 205_001 })));
    expect(above.files("form-8896")).toBe(false);
    expect(above.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
    const at = evaluate(factsWith(facility({ averageDailyRefineryRuns2002: 205_000 })));
    expect(at.files("form-8896")).toBe(true);
    expect(at.line(L3)).toBe(0);
    expect(at.line(L6)).toBe(0);
    expect(at.line(L8)).toBe(3_000);
    expect(at.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
  });

  it("a malformed facility fact files the form and waits on the fact", () => {
    const out = evaluate(factsWith({ [FACILITY_KEY]: { ...hydrotreater, gallonsProduced: -1 } }));
    expect(out.files("form-8896")).toBe(true);
    expect(out.missing("form-8896")).toContain(FACILITY_KEY);
    expect(out.line(L6)).toBeUndefined();
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
  });
});

describe("lines 1 to 6", () => {
  it("with the limit left larger than line 2, line 6 is line 2", () => {
    const out = evaluate(factsWith(facility({ priorYearCredits: 0 })));
    expect(out.line(L5)).toBe(8_000_000);
    expect(out.line(L6)).toBe(50_000);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES - 50_000);
  });

  it("with the limit used up, line 6 is 0 and nothing is lowered", () => {
    const out = evaluate(factsWith(facility({ priorYearCredits: 8_000_000 })));
    expect(out.line(L5)).toBe(0);
    expect(out.line(L6)).toBe(0);
    expect(out.line(L8)).toBe(3_000);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
    expect(out.value("form-3800", COL_E)).toBe(3_000);
  });

  it("a Part V entry takes the reduction when the fact names it", () => {
    const out = evaluate(
      factsWith({
        ...facility({ deductionReducedOn: "otherExpenses", otherExpense: "Catalyst" }),
        ...business({ otherExpenses: [{ description: "Catalyst", amount: 90_000 }] }),
      }),
    );
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
    expect(out.value("schedule-c", "1.line.48_amount_1")).toBe(50_000);
  });
});

describe("gaps", () => {
  it("two facilities: lines 1 to 8 and line 1m are gaps", () => {
    const second = row("self_employment", makeLowSulfurDieselFactKey("second-unit"), hydrotreater);
    const out = evaluate(factsWith({}, [second]));
    expect(isGap(out.field("form-8896", L1))).toBe(true);
    expect(isGap(out.field("form-8896", L8))).toBe(true);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
  });

  it("mixing electNotToClaim across non-spouse facilities is a gap under section 45H(g) (8896-F1)", () => {
    const second = row("self_employment", makeLowSulfurDieselFactKey("second-unit"), {
      ...hydrotreater,
      electNotToClaim: true,
    });
    const out = evaluate(factsWith({}, [second]));
    expect(out.files("form-8896")).toBe(true);
    expect(isGap(out.field("form-8896", L1))).toBe(true);
    expect(isGap(out.field("form-8896", L6))).toBe(true);
    expect(isGap(out.field("form-8896", L8))).toBe(true);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
  });

  it("line 6 exceeding remaining deduction after an earlier business credit is a gap, never silently floored (8896-F2)", () => {
    /*
     * $15,000 wages, Form 5884 LTFA second-year credit $6,000 ($12,000 qualified wages <= $15,000)
     * leaving $9,000 of wages; Form 8896 line 6 is $10,000 (200,000 gallons * $0.05) <= $15,000 stated
     * but > $9,000 remaining.
     */
    const wotc = [
      row("self_employment", makeWorkOpportunityEmployeeFactKey("emp-1"), {
        name: "A",
        activityKey: REFINERY_KEY,
        targetedGroup: "long_term_family_assistance",
        hoursWorked: 500,
        secondYearWages: 6_000,
      } satisfies WorkOpportunityEmployeeFactValue),
      row("self_employment", makeWorkOpportunityEmployeeFactKey("emp-2"), {
        name: "B",
        activityKey: REFINERY_KEY,
        targetedGroup: "long_term_family_assistance",
        hoursWorked: 500,
        secondYearWages: 6_000,
      } satisfies WorkOpportunityEmployeeFactValue),
    ];
    const gapped = evaluate(
      factsWith(
        {
          ...business({ expenses: { ...refinery.expenses, wages: 15_000 } }),
          ...facility({ gallonsProduced: 200_000, deductionReducedOn: "wages" }),
        },
        wotc,
      ),
    );
    expect(isGap(gapped.field("form-8896", L6))).toBe(true);
    expect(isGap(gapped.field("form-8896", L8))).toBe(true);
    expect(isGap(gapped.field("form-3800", COL_E))).toBe(true);
    expect(gapped.value("schedule-c", "0.line.26")).toBe(9_000);

    // With $16,000 wages ($16,000 - $6,000 = $10,000 left >= $10,000), both credits apply cleanly.
    const ok = evaluate(
      factsWith(
        {
          ...business({ expenses: { ...refinery.expenses, wages: 16_000 } }),
          ...facility({ gallonsProduced: 200_000, deductionReducedOn: "wages" }),
        },
        wotc,
      ),
    );
    expect(ok.line(L6)).toBe(10_000);
    expect(ok.value("schedule-c", "0.line.26")).toBe(0);
    expect(ok.value("form-3800", COL_E)).toBe(13_000);
  });

  it("a facility that names no business on the return", () => {
    const out = evaluate(factsWith(facility({ businessKey: makeBusinessFactKey("elsewhere") })));
    expect(isGap(out.field("form-8896", L6))).toBe(true);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
  });

  it("a credit larger than the named deduction", () => {
    const out = evaluate(
      factsWith(business({ expenses: { ...refinery.expenses, supplies: 30_000 } })),
    );
    expect(isGap(out.field("form-8896", L6))).toBe(true);
    expect(out.value("schedule-c", SUPPLIES)).toBe(30_000);
  });

  it("a business the owner did not materially participate in: line 1m is a gap", () => {
    const out = evaluate(factsWith(business({ materiallyParticipated: false })));
    expect(out.line(L6)).toBe(40_000);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
  });
});

describe("stated Form 3800 line 1m credits", () => {
  const stated = (value: Record<string, unknown>) =>
    row("other", makeGeneralBusinessCreditFactKey("coop-notice"), {
      sourceForm: "8896",
      line: "1m",
      amount: 1_500.4,
      passive: false,
      ...value,
    });

  it("a cooperative's notice with its EIN is a gap on line 7 and Form 3800 under sections 45H(f)(2)(B) and 280C(d) (8896-F3)", () => {
    const out = evaluate(factsWith({}, [stated({ passThroughEin: "00-0000896" })]));
    expect(isGap(out.field("form-8896", L7))).toBe(true);
    expect(isGap(out.field("form-8896", L8))).toBe(true);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);

    const standalone = evaluate(
      factsWith({ [FACILITY_KEY]: undefined, [K1_KEY]: noK1Credit }, [
        stated({ passThroughEin: "00-0000896" }),
      ]),
    );
    expect(standalone.files("form-8896")).toBe(false);
    expect(isGap(standalone.field("form-3800", COL_E))).toBe(true);
  });

  it("a cooperative's notice with its EIN is a gap under section 45H(g) when a non-spouse facility elects out (8896-F1)", () => {
    const out = evaluate(
      factsWith(facility({ electNotToClaim: true }), [stated({ passThroughEin: "00-0000896" })]),
    );
    expect(out.files("form-8896")).toBe(false);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
    const msg = (out.field("form-3800", COL_E) as { reason?: string } | undefined)?.reason;
    expect(msg).toMatch(/45H\(g\)/);

    const filed = evaluate(
      factsWith(facility({ electNotToClaim: true }), [stated({ passThroughEin: "00-0000896" })]),
      [...base.decisions, decision("decisions.scope.must_file_8896", true)],
    );
    expect(filed.files("form-8896")).toBe(true);
    expect(isGap(filed.field("form-8896", L7))).toBe(true);
    expect(isGap(filed.field("form-8896", L8))).toBe(true);
    expect(isGap(filed.field("form-3800", COL_E))).toBe(true);
  });

  it("a stated credit with no entity is a gap on line 7 and on Form 3800", () => {
    const out = evaluate(factsWith({}, [stated({})]));
    expect(isGap(out.field("form-8896", L7))).toBe(true);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
  });
});

describe("California", () => {
  const caDecisions = [
    ...base.decisions.filter(
      (entry) =>
        entry.decisionKey !== "decisions.scope.must_file_ca_540" &&
        entry.decisionKey !== "decisions.scope.ca_residency",
    ),
    decision("decisions.scope.must_file_ca_540", true),
    decision("decisions.scope.ca_residency", "full_year"),
  ];

  it("Schedule CA (540) line 3 column B gives back the Schedule C section 280C(d) reduction (8896-F4)", () => {
    const out = evaluate(factsWith({ "identity.address.state": "CA" }), caDecisions);
    expect(out.line(L6)).toBe(40_000);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES - 40_000);
    expect(out.value("schedule-ca", "0.line.b3_subtractions")).toBe(40_000);
  });

  it("with electNotToClaim, Schedule CA (540) line 3 column B is blank (8896-F4)", () => {
    const out = evaluate(
      factsWith({ "identity.address.state": "CA", ...facility({ electNotToClaim: true }) }),
      caDecisions,
    );
    expect(out.files("form-8896")).toBe(false);
    expect(out.value("schedule-c", SUPPLIES)).toBe(STATED_SUPPLIES);
    expect(out.value("schedule-ca", "0.line.b3_subtractions")).toBeUndefined();
  });
});
