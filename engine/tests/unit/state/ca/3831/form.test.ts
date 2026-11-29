/*
 * FTB 3831 on a whole return: who files, what it asks, Question A, line 5a's
 * limit, the header, Schedule P (540) Section A2 and its order, Schedule CA
 * (540) column C, Form 540 line 43, Schedule S line 2 and "no facts, nothing
 * changes". The synthetic vanin scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISABLED_ACCESS_KEYS,
  CA_HOMELESS_HIRING_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  isCaHomelessHiringPassThroughFactKey,
  isOtherStateTaxFactKey,
  type CaHomelessHiringBusinessFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import {
  homelessHiringCreditOffered,
  homelessHiringReturnGap,
} from "../../../../../src/state/ca/3831/creditUsed.js";
import type { Form3831FilingInfo } from "../../../../../src/state/ca/3831/filingInfo.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { elyasScenario as elyas } from "../../../../scenarios/synthetic/elyas/index.js";
import { vaninScenario as base } from "../../../../scenarios/synthetic/vanin/index.js";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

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

const isHomelessHiringKey = (key: string) =>
  Object.values(CA_HOMELESS_HIRING_KEYS).includes(key as never) ||
  isCaHomelessHiringPassThroughFactKey(key);

const without = (test: (key: string) => boolean, facts = base.facts) =>
  facts.filter((fact) => !test(fact.key));

const withBusiness = (value: CaHomelessHiringBusinessFactValue) => [
  ...without((key) => key === CA_HOMELESS_HIRING_KEYS.business),
  row("self_employment", CA_HOMELESS_HIRING_KEYS.business, value),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3831-test", taxYear: base.taxYear },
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
  return {
    files,
    field,
    value,
    line: (id: string) => value("form-3831", `0.line.${id}`),
    header: (id: string) => value("form-3831", `0.header.${id}`),
    form540: (id: string) => value("form-540", `line.${id}`),
    scheduleP: (id: string) => value("schedule-p", `2.part3.${id}`),
    scheduleCa: (id: string) => value("schedule-ca", `0.line.${id}`),
    missing: result.forms.get("form-3831")?.missingInputs ?? [],
  };
}

describe("FTB 3831 on vanin's return", () => {
  const run = evaluate(base.facts);

  it("files with Schedule P (540), which a Section A2 credit attaches", () => {
    expect(run.files("form-3831")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("line 5a is Schedule P (540) line 6 column (b), and line 6 carries the rest", () => {
    expect(run.scheduleP("6_credit_code")).toBe("244");
    expect(run.scheduleP("6_credit_amount_col_a")).toBe(33251);
    expect(run.line("5a_credit_claimed")).toBe(run.scheduleP("6_credit_used_col_b"));
    expect(run.line("6_credit_carryover_future_years")).toBe(
      run.scheduleP("6_credit_carryover_col_d"),
    );
  });

  it("Schedule CA (540) column C takes line 1 off the Schedule C wages and line 2 on line 5", () => {
    expect(run.scheduleCa("b3_additions")).toBe(30000);
    expect(run.scheduleCa("b5_additions")).toBe(1251);
  });

  it("Form 540 line 43 takes the credit", () => {
    expect(run.form540("43_credit_code")).toBe("244");
    expect(run.form540("43_credit_amount")).toBe(run.line("5a_credit_claimed"));
  });
});

describe("FTB 3831: who files and what it asks", () => {
  it("with no Homeless Hiring Tax Credit facts, nothing changes", () => {
    const run = evaluate(without(isHomelessHiringKey));
    expect(run.files("form-3831")).toBe(false);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.scheduleCa("b3_additions")).toBeUndefined();
    expect(run.scheduleCa("b5_additions")).toBeUndefined();
    expect(run.field("form-540", "line.43_credit_amount")).toMatchObject({ unsupported: true });
    expect(run.form540("48_tax_after_credits")).toBe(run.form540("35_total_tax_after_credits"));
  });

  it("the explicit decision false keeps it off the return and the wages whole", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3831", false)];
    const run = evaluate(base.facts, decisions);
    expect(run.files("form-3831")).toBe(false);
    expect(run.scheduleCa("b3_additions")).toBeUndefined();
  });

  it("asks for the carryover; line 4 and the wage reduction wait for it", () => {
    const run = evaluate(without((key) => key === CA_HOMELESS_HIRING_KEYS.carryover));
    expect(run.missing).toEqual([CA_HOMELESS_HIRING_KEYS.carryover]);
    expect(run.line("4_total_available_credit")).toBeUndefined();
    expect(run.scheduleCa("b3_additions")).toBeUndefined();
  });

  it("an incomplete business waits and is asked again", () => {
    const facts = [
      ...without((key) => key === CA_HOMELESS_HIRING_KEYS.business),
      row("self_employment", CA_HOMELESS_HIRING_KEYS.business, { owner: "taxpayer" }),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3831")).toBe(true);
    expect(run.missing).toContain(CA_HOMELESS_HIRING_KEYS.business);
    expect(run.line("1_credit_from_worksheet_1")).toBeUndefined();
    expect(run.header("a_tentative_credit_reservation")).toBeUndefined();
  });

  it("a K-1 credit alone: Question A is No and the entity generates the credit", () => {
    const run = evaluate(without((key) => key === CA_HOMELESS_HIRING_KEYS.business));
    expect(run.header("a_tentative_credit_reservation")).toBe("no");
    expect(run.header("generating_taxpayer_name")).toBe("Brightwater Kitchen Partners LP");
    expect(run.header("generating_taxpayer_id_number_type")).toBe("fein");
    expect(run.header("generating_taxpayer_id_number")).toBe("84-2207719");
    expect(run.line("1_credit_from_worksheet_1")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBe(1251 + 2000);
    expect(run.scheduleCa("b3_additions")).toBeUndefined();
    expect(run.scheduleCa("b5_additions")).toBe(1251);
  });

  it("a business with no reservation answers No and stops; line 1 and the worksheet stay blank", () => {
    const run = evaluate(
      withBusiness({
        owner: "taxpayer",
        wagesDeductedOn: "schedule_c",
        eligibleIndividuals: [
          { name: "No TCR", hoursWorked: 2000, tentativeCreditReservation: false },
        ],
      }),
    );
    expect(run.header("a_tentative_credit_reservation")).toBe("no");
    expect(run.line("1_credit_from_worksheet_1")).toBeUndefined();
    expect(run.value("form-3831", "2.worksheet1.2_total_hhtc")).toBeUndefined();
    expect(run.value("form-3831", "2.worksheet1.1_row1_eligible_individual_col_a")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBe(1251 + 2000);
    expect(run.scheduleCa("b3_additions")).toBeUndefined();
  });

  it("more than 20 claimed individuals: line 1 adds every row and row 20 is a named gap", () => {
    const eligibleIndividuals = Array.from({ length: 21 }, (_, index) => ({
      name: `Person ${index + 1}`,
      hoursWorked: index === 20 ? 600 : 100,
      tentativeCreditReservation: true,
    }));
    const run = evaluate(
      withBusiness({ owner: "taxpayer", wagesDeductedOn: "schedule_c", eligibleIndividuals }),
    );
    expect(run.line("1_credit_from_worksheet_1")).toBe(2500);
    expect(run.value("form-3831", "2.worksheet1.1_row19_eligible_individual_col_a")).toBe(
      "Person 19",
    );
    expect(run.field("form-3831", "2.worksheet1.1_row20_credit_amount_col_c")).toMatchObject({
      unsupported: true,
    });
  });
});

describe("FTB 3831 in Schedule P (540) Section A2", () => {
  it("comes before FTB 3554 (234) and FTB 3548 (205): the DECISION in 3831/creditUsed.ts", () => {
    const facts = [
      ...base.facts,
      row("other", CA_NEW_EMPLOYMENT_KEYS.carryover, 500),
      row("other", CA_NEW_EMPLOYMENT_KEYS.recapture, 0),
      row("other", CA_DISABLED_ACCESS_KEYS.carryover, 100),
    ];
    const run = evaluate(facts);
    expect(run.files("form-3554")).toBe(true);
    expect(run.files("form-3548")).toBe(true);
    expect(run.scheduleP("6_credit_code")).toBe("244");
    expect(run.scheduleP("7_credit_code")).toBe("234");
    expect(run.scheduleP("8_credit_code")).toBe("205");
    // The tax over TMT is used up on line 6, so lines 7 and 8 take nothing and carry all.
    expect(run.scheduleP("7_credit_used_col_b")).toBe(0);
    expect(run.value("form-3554", "0.line.25a_credit_claimed")).toBe(0);
    expect(run.value("form-3548", "0.line.9a_credit_claimed")).toBe(0);
    expect(run.line("5a_credit_claimed")).toBe(run.scheduleP("6_credit_used_col_b"));
  });

  it("is a named gap on a Form 540NR return, from an SMLLC or a passive K-1, and above $5,000,000", () => {
    const info = (mustFile: string[], passive = false): Form3831FilingInfo => ({
      mustFile: Object.fromEntries(
        mustFile.map((id) => [id, { decisionKey: "t", value: true, derivation: undefined }]),
      ),
      form3831: {
        businessStated: false,
        passThroughRows: [
          {
            factKey: "k",
            entityName: "E",
            entityId: "1",
            credit: 100,
            throughDisregardedSmllc: false,
            fromPassiveActivity: passive,
          },
        ],
        carryover: 0,
      },
    });
    expect(homelessHiringReturnGap(info(["form-3831", "form-540nr"]))).toMatchObject({
      unsupported: true,
    });
    expect(homelessHiringReturnGap(info(["form-3831", "form-540"], true))).toMatchObject({
      unsupported: true,
    });
    const filed = info(["form-3831", "form-540"]);
    expect(homelessHiringCreditOffered(() => 6_000_000, filed)).toMatchObject({
      unsupported: true,
    });
    expect(homelessHiringCreditOffered(() => 10_000, filed)).toBe(100);
  });
});

describe("FTB 3831 and Schedule S (540) line 2", () => {
  /*
   * Line 2: "Residents – Form 540, line 48 (without other state tax credit and
   * PTE elective tax credit)" (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01),
   * so the credit taken (line 5a) comes off Form 540 line 35. vanin with
   * elyas's Massachusetts tax.
   */
  const withOtherState = [
    ...base.facts,
    ...elyas.facts.filter((fact) => isOtherStateTaxFactKey(fact.key)),
  ];

  it("line 2 is Form 540 line 35 less FTB 3831 line 5a", () => {
    const run = evaluate(withOtherState);
    expect(run.files("schedule-s")).toBe(true);
    const line35 = run.form540("35_total_tax_after_credits") as number;
    const claimed = run.line("5a_credit_claimed") as number;
    expect(claimed).toBeGreaterThan(0);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(line35 - claimed);
    // Locked by hand: line 35 $13,700 less line 5a $6,685.
    expect(line35).toBe(13700);
    expect(claimed).toBe(6685);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(7015);
  });

  it("with the credit not claimed, line 2 is line 35", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3831", false)];
    const run = evaluate(withOtherState, decisions);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(
      run.form540("35_total_tax_after_credits"),
    );
  });
});
