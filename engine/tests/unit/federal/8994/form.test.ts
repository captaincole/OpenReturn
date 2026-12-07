/*
 * Form 8994 on a whole return: who files, each line, the gaps, Form 3800 Part
 * III line 4j, and the wage deduction it lowers (Schedule C line 26, Schedule
 * F line 22). The synthetic dav (a business and a K-1) and eldrin (a farm)
 * scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  PAID_LEAVE_POLICY_KEY,
  RESEARCH_CREDIT_KEY,
  businessCreditAddBack,
  makeBusinessFactKey,
  makeGeneralBusinessCreditFactKey,
  makeK1HoldingFactKey,
  makePaidLeaveEmployeeFactKey,
  makeWorkOpportunityEmployeeFactKey,
  type PaidLeaveEmployeeFactValue,
  type ResearchCreditFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve3800Info } from "../../../../src/federal/3800/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { BUSINESS_KEY, EMPLOYEES, POLICY } from "../../../scenarios/synthetic/dav/facts.js";
import { davScenario as base } from "../../../scenarios/synthetic/dav/index.js";
import { eldrinScenario as farmBase } from "../../../scenarios/synthetic/eldrin/index.js";
import type { Scenario } from "../../../types.js";

const MARA = makePaidLeaveEmployeeFactKey("mara-holloway");

/*
 * A California return asks each K-1 with a Schedule E item for its California
 * adjustment (Schedule CA line 5): the K-1 shows none.
 */
const withCaliforniaK1 = (fact: TaxFactRow): TaxFactRow =>
  fact.key.startsWith(makeK1HoldingFactKey(""))
    ? { ...fact, value: { ...(fact.value as object), californiaScheduleEAdjustment: 0 } }
    : fact;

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

/* The scenario's facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(
  scenario: Scenario,
  changes: Record<string, unknown>,
  extra: TaxFactRow[] = [],
): TaxFactRow[] {
  const kept = scenario.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const withoutLeave = (scenario: Scenario) =>
  scenario.facts.filter(
    (fact) => !fact.key.startsWith("paid_leave_employee.") && fact.key !== PAID_LEAVE_POLICY_KEY,
  );

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8994-test", taxYear: base.taxYear },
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
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, missing, line: (id: string) => value("form-8994", id) };
}

const LINE_1 = "0.line.1_paid_leave_credit_figured";
const LINE_2 = "0.line.2_credit_from_partnerships_s_corps";
const LINE_3 = "0.line.3_add_lines_1_and_2";
const PART_III_4J_E = "3.part3.4j_form_8994_col_e";
const WAGES = "0.line.26";

describe("Form 8994 who files (general-instructions::b01)", () => {
  it("files for the leave paid to the taxpayer's own employees, with Form 3800", () => {
    const run = evaluate(base.facts);
    expect([run.files("form-8994"), run.files("form-3800")]).toEqual([true, true]);
  });

  it("does not file for a K-1 credit alone: Form 3800 line 4j takes it directly", () => {
    const run = evaluate(withoutLeave(base));
    expect(run.files("form-8994")).toBe(false);
    expect(run.value("form-3800", PART_III_4J_E)).toBe(650);
    expect(run.value("schedule-c", WAGES)).toBe(210000);
  });

  it.each([
    ["A", { providesTwoWeeks: false }],
    ["B", { paysHalfOfNormalWages: false }],
    ["D", { nonInterferenceMet: false }],
  ])("a No to question %s stops the form: no credit and the whole wages deduction", (_, change) => {
    const run = evaluate(factsWith(base, { [PAID_LEAVE_POLICY_KEY]: { ...POLICY, ...change } }));
    expect(run.files("form-8994")).toBe(false);
    expect(run.value("schedule-c", WAGES)).toBe(210000);
    expect(run.value("form-3800", PART_III_4J_E)).toBe(650);
  });

  it("does not file when no employee is a qualifying employee paid for leave (question C)", () => {
    const changes = Object.fromEntries(
      Object.entries(EMPLOYEES).map(([slug, value]) => [
        makePaidLeaveEmployeeFactKey(slug),
        { ...value, priorYearCompensation: 120000 },
      ]),
    );
    const run = evaluate(factsWith(base, changes));
    expect(run.files("form-8994")).toBe(false);
    expect(run.value("schedule-c", WAGES)).toBe(210000);
  });

  it("asks for the policy while it is missing, and lowers no wages until it is in", () => {
    const run = evaluate(factsWith(base, { [PAID_LEAVE_POLICY_KEY]: undefined }));
    expect(run.files("form-8994")).toBe(true);
    expect(run.missing("form-8994")).toContain(PAID_LEAVE_POLICY_KEY);
    expect(run.line(LINE_1)).toBeUndefined();
    expect(run.value("schedule-c", WAGES)).toBe(210000);
  });

  it("an explicit decision false with the employee facts is a gap on Form 3800 line 4j", () => {
    const run = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8994", false),
    ]);
    expect(run.files("form-8994")).toBe(false);
    expect(isGap(run.field("form-3800", PART_III_4J_E))).toBe(true);
  });
});

describe("Form 8994 lines (dav)", () => {
  it("line 1 is the column (d) total, line 2 the K-1 code BB credit, line 3 their sum", () => {
    const run = evaluate(base.facts);
    expect([run.line(LINE_1), run.line(LINE_2), run.line(LINE_3)]).toEqual([4221, 650, 4871]);
  });

  it("checks Yes on questions A to D", () => {
    const run = evaluate(base.facts);
    const boxes = [
      "a_written_leave_policy",
      "b_policy_pays_50_percent",
      "c_paid_leave_during_year",
      "d_non_interference_language",
    ];
    for (const box of boxes) {
      expect(run.line(`0.header.${box}_yes`)).toBe(true);
      expect(run.line(`0.header.${box}_no`)).toBe(false);
    }
  });

  it("Schedule C line 26 is the wages less line 1, and Form 3800 line 4j is line 3", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-c", WAGES)).toBe(210000 - 4221);
    expect(run.value("form-3800", PART_III_4J_E)).toBe(4871);
  });

  it("California gives the wage reduction back (section 280C(a) does not apply)", () => {
    expect(businessCreditAddBack(base.facts, false)).toBe(4221);
  });

  it("with no paid leave facts, nothing changes: the wages are whole and line 4j is the K-1", () => {
    const facts = withoutLeave(base);
    expect(businessCreditAddBack(facts, false)).toBe(0);
    expect(evaluate(facts).value("schedule-c", WAGES)).toBe(210000);
  });
});

describe("Form 8994 and other credits", () => {
  const statedLeave = (value: Record<string, unknown> = {}) =>
    row("other", makeGeneralBusinessCreditFactKey("stated-8994"), {
      sourceForm: "8994",
      line: "4j",
      amount: 1000,
      passive: false,
      businessKey: BUSINESS_KEY,
      ...value,
    });

  it("a stated own Form 8994 credit next to the figured one is a gap, and the wages go down once", () => {
    const run = evaluate([...base.facts, statedLeave()]);
    expect(isGap(run.field("form-3800", PART_III_4J_E))).toBe(true);
    expect(run.value("schedule-c", WAGES)).toBe(210000 - 4221);
  });

  it("a stated credit that names its pass-through entity is line 2, next to the K-1", () => {
    const run = evaluate([
      ...base.facts,
      statedLeave({ passThroughEin: "00-0000777", businessKey: undefined }),
    ]);
    expect([run.line(LINE_2), run.line(LINE_3)]).toEqual([1650, 5871]);
  });

  it("a stated own Form 8994 credit next to a policy that stops the form lowers the wages alone", () => {
    const stopped = factsWith(base, {
      [PAID_LEAVE_POLICY_KEY]: { ...POLICY, providesTwoWeeks: false },
    });
    const run = evaluate([...stopped, statedLeave()]);
    expect(run.value("schedule-c", WAGES)).toBe(209000);
    expect(run.value("form-3800", PART_III_4J_E)).toBe(1650);
  });

  it("a stated own Form 8994 credit alone still lowers the wages, as before", () => {
    const run = evaluate([...withoutLeave(base), statedLeave()]);
    expect(run.value("schedule-c", WAGES)).toBe(209000);
    expect(run.value("form-3800", PART_III_4J_E)).toBe(1650);
  });

  it("an MFS excluded spouse employee does not suppress the Schedule C reduction for a stated own Form 8994 credit (8994-F1)", () => {
    const spouseBizKey = makeBusinessFactKey("spouse-shop");
    const ownShop = base.facts.find((fact) => fact.key === BUSINESS_KEY)!;
    const spouseShop = row("self_employment", spouseBizKey, {
      ...(ownShop.value as object),
      owner: "spouse",
      name: "Spouse Shop",
    });
    const spouseEmployee = row("self_employment", makePaidLeaveEmployeeFactKey("spouse-worker"), {
      ...EMPLOYEES["mara-holloway"]!,
      employerKey: spouseBizKey,
    });
    const run = evaluate(
      [...withoutLeave(base), spouseShop, spouseEmployee, statedLeave({ amount: 2000 })],
      [
        decision("decisions.scope.filing_status", "married_filing_separately"),
        ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
      ],
    );
    expect(run.files("form-8994")).toBe(false);
    expect(run.value("form-3800", PART_III_4J_E)).toBe(2650);
    expect(run.value("schedule-c", WAGES)).toBe(210000 - 2000);
  });

  it("a $0-credit employee fact does not suppress the Schedule C reduction for a stated own Form 8994 credit (8994-F1)", () => {
    const zeroCreditEmployee = row(
      "self_employment",
      makePaidLeaveEmployeeFactKey("garrick-dunmore"),
      EMPLOYEES["garrick-dunmore"]!,
    );
    const run = evaluate([
      ...withoutLeave(base),
      row("self_employment", PAID_LEAVE_POLICY_KEY, POLICY),
      zeroCreditEmployee,
      statedLeave({ amount: 2000 }),
    ]);
    expect(run.files("form-8994")).toBe(false);
    expect(run.value("form-3800", PART_III_4J_E)).toBe(2650);
    expect(run.value("schedule-c", WAGES)).toBe(210000 - 2000);
  });

  it("waits for each counted employee's other credit wages when the business uses Form 6765 Section G (8994-F12)", () => {
    const researchSectionG = row("self_employment", RESEARCH_CREDIT_KEY, {
      businessKey: BUSINESS_KEY,
      reducedCreditElection: true,
      controlledGroup: false,
      method: "alternative_simplified",
      businessComponents: [
        {
          name: "Press automation",
          type: "process",
          directResearchWages: 12000,
          directSupervisionWages: 4000,
          directSupportWages: 2000,
        },
      ],
      businessComponentCount: 1,
      grossReceiptsPriorYears: [300000, 320000, 350000],
      priorThreeYearsQres: [10000, 12000, 14000],
      acquiredOrDisposed: false,
      newExpenseCategories: false,
    } satisfies ResearchCreditFactValue);
    const waiting = evaluate([...base.facts, researchSectionG]);
    expect(waiting.missing("form-8994")).toContain(MARA);
    expect(waiting.line(LINE_1)).toBeUndefined();
    expect(waiting.value("schedule-c", WAGES)).toBe(210000);

    const stated = Object.fromEntries(
      Object.entries(EMPLOYEES).map(([slug, value]) => [
        makePaidLeaveEmployeeFactKey(slug),
        {
          ...value,
          leave: value.leave.map((each) => ({
            ...each,
            otherCreditWages: slug === "mara-holloway" ? 2000 : 0,
          })),
        } satisfies PaidLeaveEmployeeFactValue,
      ]),
    );
    const resolved = evaluate([...factsWith(base, stated), researchSectionG]);
    expect(resolved.line(LINE_1)).toBe(4221 - 500);
  });

  it("waits for each counted employee's other credit wages when the business has a Form 8932 credit", () => {
    const differential = row("other", makeGeneralBusinessCreditFactKey("form-8932"), {
      sourceForm: "8932",
      line: "1w",
      amount: 500,
      passive: false,
      businessKey: BUSINESS_KEY,
    });
    const run = evaluate([...base.facts, differential]);
    expect(run.missing("form-8994")).toContain(MARA);
    // Garrick Dunmore is not a qualifying employee: his answer is not asked.
    expect(run.missing("form-8994")).not.toContain(makePaidLeaveEmployeeFactKey("garrick-dunmore"));
    expect(run.line(LINE_1)).toBeUndefined();
  });

  it("waits the same way for a work opportunity employee of the business", () => {
    const targeted = row("self_employment", makeWorkOpportunityEmployeeFactKey("tess"), {
      name: "Tess",
      activityKey: BUSINESS_KEY,
      targetedGroup: "snap",
      hoursWorked: 600,
      firstYearWages: 6000,
    });
    const run = evaluate([...base.facts, targeted]);
    expect(run.missing("form-8994")).toContain(MARA);
  });

  it("takes the other credit's wages out once stated", () => {
    const mara = EMPLOYEES["mara-holloway"]!;
    const stated = Object.fromEntries(
      Object.entries(EMPLOYEES).map(([slug, value]) => [
        makePaidLeaveEmployeeFactKey(slug),
        {
          ...value,
          leave: value.leave.map((each) => ({
            ...each,
            otherCreditWages: slug === "mara-holloway" ? 2000 : 0,
          })),
        } satisfies PaidLeaveEmployeeFactValue,
      ]),
    );
    const differential = row("other", makeGeneralBusinessCreditFactKey("form-8932"), {
      sourceForm: "8932",
      line: "1w",
      amount: 500,
      passive: false,
      businessKey: BUSINESS_KEY,
    });
    const run = evaluate([...factsWith(base, stated), differential]);
    // Mara: 25% of ($7,200 − $2,000) = $1,300 instead of $1,800.
    expect(mara.leave[0]!.wagesPaid).toBe(7200);
    expect(run.line(LINE_1)).toBe(4221 - 500);
  });
});

describe("Form 8994 gaps", () => {
  it("an employee whose employer is no business or farm of the return is a gap, and suppresses wage reductions (8994-F14)", () => {
    const stray = row("self_employment", makePaidLeaveEmployeeFactKey("stray"), {
      ...EMPLOYEES["petra-voss"]!,
      employerKey: "business.not-here",
    });
    const run = evaluate([...base.facts, stray]);
    expect(isGap(run.field("form-8994", LINE_1))).toBe(true);
    expect(isGap(run.field("form-8994", LINE_3))).toBe(true);
    expect(isGap(run.field("form-3800", PART_III_4J_E))).toBe(true);
    expect(run.value("schedule-c", WAGES)).toBe(210000);
  });

  it("leave wages above the wages the business deducts are a gap, and suppress wage reductions (8994-F14)", () => {
    const shop = base.facts.find((fact) => fact.key === BUSINESS_KEY)!;
    const value = shop.value as { expenses: Record<string, number> };
    const run = evaluate(
      factsWith(base, {
        [BUSINESS_KEY]: { ...value, expenses: { ...value.expenses, wages: 10000 } },
      }),
    );
    expect(isGap(run.field("form-8994", LINE_1))).toBe(true);
    expect(isGap(run.field("form-8994", LINE_3))).toBe(true);
    expect(isGap(run.field("form-3800", PART_III_4J_E))).toBe(true);
    expect(run.value("schedule-c", WAGES)).toBe(10000);
  });

  it("leave wages above farm labor hired are a gap, and suppress Schedule F wage reductions (8994-F14)", () => {
    const farmKey = farmBase.facts.find((fact) => fact.key.startsWith("farm."))!.key;
    const farm = farmBase.facts.find((fact) => fact.key === farmKey)!;
    const value = farm.value as { expenses: Record<string, number> };
    const run = evaluate(
      factsWith(farmBase, {
        [farmKey]: { ...value, expenses: { ...value.expenses, laborHired: 2000 } },
      }),
      farmBase.decisions,
    );
    expect(isGap(run.field("form-8994", LINE_1))).toBe(true);
    expect(isGap(run.field("form-3800", PART_III_4J_E))).toBe(true);
    expect(run.value("schedule-f", "0.line.22_labor_hired")).toBe(2000);
  });

  it("gaps lines 1, 3, and Form 3800 line 4j and suppresses wage reduction when wagesCapitalized is true on positive counted wages (8994-F14)", () => {
    const run = evaluate(
      factsWith(base, {
        [MARA]: { ...EMPLOYEES["mara-holloway"]!, wagesCapitalized: true },
      }),
    );
    expect(isGap(run.field("form-8994", LINE_1))).toBe(true);
    expect(isGap(run.field("form-8994", LINE_3))).toBe(true);
    expect(isGap(run.field("form-3800", PART_III_4J_E))).toBe(true);
    expect(run.value("schedule-c", WAGES)).toBe(210000);
  });

  it("ignores wagesCapitalized on an employee with zero counted wages (8994-F14)", () => {
    const run = evaluate(
      factsWith(base, {
        [makePaidLeaveEmployeeFactKey("garrick-dunmore")]: {
          ...EMPLOYEES["garrick-dunmore"]!,
          wagesCapitalized: true,
        },
      }),
    );
    expect(run.line(LINE_1)).toBe(4221);
    expect(run.value("schedule-c", WAGES)).toBe(210000 - 4221);
  });

  it("treats non-boolean wagesCapitalized as malformed and asks again (8994-F14)", () => {
    const run = evaluate(
      factsWith(base, {
        [MARA]: { ...EMPLOYEES["mara-holloway"]!, wagesCapitalized: "yes" },
      }),
    );
    expect(run.missing("form-8994")).toContain(MARA);
    expect(run.line(LINE_1)).toBeUndefined();
    expect(run.value("schedule-c", WAGES)).toBe(210000);
  });

  it.each([true, false])(
    "multi-employer paid leave employees emit an unsupported gap and suppress wage reductions when policy stops=%s (8994-F4)",
    (providesTwoWeeks) => {
      const spouseBizKey = makeBusinessFactKey("spouse-shop");
      const ownShop = base.facts.find((fact) => fact.key === BUSINESS_KEY)!;
      const spouseShop = row("self_employment", spouseBizKey, {
        ...(ownShop.value as object),
        owner: "spouse",
        name: "Spouse Shop",
      });
      const spouseEmployee = row("self_employment", makePaidLeaveEmployeeFactKey("spouse-worker"), {
        ...EMPLOYEES["petra-voss"]!,
        employerKey: spouseBizKey,
      });
      const run = evaluate(
        factsWith(base, { [PAID_LEAVE_POLICY_KEY]: { ...POLICY, providesTwoWeeks } }, [
          spouseShop,
          spouseEmployee,
        ]),
        [
          decision("decisions.scope.filing_status", "married_filing_jointly"),
          ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
        ],
      );
      expect(run.files("form-8994")).toBe(true);
      expect(isGap(run.field("form-8994", LINE_1))).toBe(true);
      expect(isGap(run.field("form-8994", LINE_3))).toBe(true);
      expect(isGap(run.field("form-3800", PART_III_4J_E))).toBe(true);
      expect(run.value("schedule-c", WAGES)).toBe(210000);
    },
  );

  it("MFS excludes spouse business employees so they do not trigger the multi-employer policy gap (8994-F4)", () => {
    const spouseBizKey = makeBusinessFactKey("spouse-shop");
    const ownShop = base.facts.find((fact) => fact.key === BUSINESS_KEY)!;
    const spouseShop = row("self_employment", spouseBizKey, {
      ...(ownShop.value as object),
      owner: "spouse",
      name: "Spouse Shop",
    });
    const spouseEmployee = row("self_employment", makePaidLeaveEmployeeFactKey("spouse-worker"), {
      ...EMPLOYEES["petra-voss"]!,
      employerKey: spouseBizKey,
    });
    const run = evaluate(
      [...base.facts, spouseShop, spouseEmployee],
      [
        decision("decisions.scope.filing_status", "married_filing_separately"),
        ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
      ],
    );
    expect(run.line(LINE_1)).toBe(4221);
    expect(run.value("schedule-c", WAGES)).toBe(210000 - 4221);
  });

  it("a malformed employee fact is asked again, and line 1 waits", () => {
    const run = evaluate(factsWith(base, { [MARA]: { name: "Mara Holloway" } }));
    expect(run.missing("form-8994")).toContain(MARA);
    expect(run.line(LINE_1)).toBeUndefined();
  });

  it("a business the owner does not materially participate in gives a passive credit, for column (d) and Form 8582-CR", () => {
    const shop = base.facts.find((fact) => fact.key === BUSINESS_KEY)!;
    const facts = factsWith(base, {
      [BUSINESS_KEY]: { ...(shop.value as object), materiallyParticipated: false },
    });
    const sources = resolve3800Info(makeResolverInputs({ facts, decisions: base.decisions }))
      .form3800Sources!.current.filter((source) => source.credit.line === "4j")
      .map(({ credit }) => [credit.key, credit.amount, credit.passive, credit.activity?.name]);
    expect(sources).toEqual([
      ["k1.partnership.galena-creek-outfitters", 650, false, undefined],
      [BUSINESS_KEY, 4221, true, "Orrinsby Print Works"],
    ]);
  });
});

/*
 * California gives the reduction back: section 280C(a) "shall not apply"
 * (ca-rtc-2025::sec::s17270::b), and FTB Pub. 1001 puts the federal wage credit
 * "that reduced the federal deduction for wages" on Schedule CA line 3, 5 or 6,
 * column B (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b07).
 * dav and eldrin as full-year California residents: line 3 for the business,
 * line 6 for the farm, and Form 540 line 14 takes each.
 */
describe("Form 8994 on a California return", () => {
  const CA_KEYS = ["decisions.scope.must_file_ca_540", "decisions.scope.ca_residency"];
  const inCalifornia = (scenario: Scenario, facts: TaxFactRow[]) => ({
    facts: facts
      .map((fact) => (fact.key === "identity.address.state" ? { ...fact, value: "CA" } : fact))
      .map(withCaliforniaK1),
    decisions: [
      ...scenario.decisions.filter((each) => !CA_KEYS.includes(each.decisionKey)),
      decision("decisions.scope.must_file_ca_540", true),
      decision("decisions.scope.ca_residency", "full_year"),
    ],
  });
  const caRun = (scenario: Scenario, facts: TaxFactRow[]) => {
    const california = inCalifornia(scenario, facts);
    return evaluate(california.facts, california.decisions);
  };
  const B3 = "0.line.b3_subtractions";
  const B6 = "0.line.b6_subtractions";
  const LINE_14 = "line.14_ca_adjustments_subtractions";

  it("Schedule CA line 3 column B is the Schedule C wages line 1 took off (dav)", () => {
    const run = caRun(base, base.facts);
    expect(run.value("schedule-c", WAGES)).toBe(210000 - 4221);
    expect(run.value("schedule-ca", B3)).toBe(4221);
    expect(run.value("form-540", LINE_14)).toBe(4221);
  });

  it("Schedule CA line 6 column B is the farm labor line 1 took off (eldrin)", () => {
    const run = caRun(farmBase, farmBase.facts);
    expect(run.value("schedule-f", "0.line.22_labor_hired")).toBe(64000 - 1710);
    expect(run.value("schedule-ca", B6)).toBe(1710);
    expect(run.value("form-540", LINE_14)).toBe(1710);
  });

  it("both are blank without the paid leave facts", () => {
    expect(caRun(base, withoutLeave(base)).value("schedule-ca", B3)).toBeUndefined();
    expect(caRun(farmBase, withoutLeave(farmBase)).value("schedule-ca", B6)).toBeUndefined();
  });
});

describe("Form 8994 on a farm (eldrin)", () => {
  it("line 1 lowers Schedule F line 22, and Form 3800 line 4j takes it", () => {
    const run = evaluate(farmBase.facts, farmBase.decisions);
    expect(run.line(LINE_1)).toBe(1710);
    expect(run.value("schedule-f", "0.line.22_labor_hired")).toBe(64000 - 1710);
    expect(run.value("form-3800", PART_III_4J_E)).toBe(1710);
  });

  it("with no paid leave facts the farm's labor is whole", () => {
    const run = evaluate(withoutLeave(farmBase), farmBase.decisions);
    expect(run.files("form-8994")).toBe(false);
    expect(run.value("schedule-f", "0.line.22_labor_hired")).toBe(64000);
  });
});
