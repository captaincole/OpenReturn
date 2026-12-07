/*
 * FTB 3831 on a whole return: who files, what it asks, Question A, line 5a's
 * limit, the header, Schedule P (540) Section A2 and its order, Schedule CA
 * (540) column C, Form 540 line 43, Schedule S line 2 and "no facts, nothing
 * changes". The synthetic vanin scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISABLED_ACCESS_KEYS,
  CA_FILING_STATUS_KEY,
  CA_HOMELESS_HIRING_KEYS,
  CA_LAMBRA_KEYS,
  CA_NEW_EMPLOYMENT_KEYS,
  SPOUSE_KEYS,
  isCaHomelessHiringPassThroughFactKey,
  isOtherStateTaxFactKey,
  makeCaFilmCreditFactKey,
  makeCaHomelessHiringPassThroughFactKey,
  type CaFilmCreditFactValue,
  type CaHomelessHiringBusinessFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import {
  homelessHiringCreditOffered,
  homelessHiringReturnGap,
} from "../../../../../src/state/ca/3831/creditUsed.js";
import { homelessHiringDeductionReduction } from "../../../../../src/state/ca/3831/deductionReduction.js";
import type { Form3831FilingInfo } from "../../../../../src/state/ca/3831/filingInfo.js";
import { RDP_PARTNER_CALIFORNIA_AMOUNTS } from "../../../../../src/state/ca/schedule-rdp/rdpFiling.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { elyasScenario as elyas } from "../../../../scenarios/synthetic/elyas/index.js";
import { shemerinScenario as shemerin } from "../../../../scenarios/synthetic/shemerin/index.js";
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

  it("Schedule CA (540) column C takes line 1 off the Schedule C wages and adds nothing on line 5 (3831-F1)", () => {
    expect(run.scheduleCa("b3_additions")).toBe(30000);
    expect(run.scheduleCa("b5_additions")).toBeUndefined();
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
    expect(run.scheduleCa("b5_additions")).toBeUndefined();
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

  it("is a named gap on a Form 540NR return, from an SMLLC, and above $5,000,000; passive K-1 rows are allowed (3831-F2)", () => {
    const info = (
      mustFile: string[],
      { passive = false, smllc = false } = {},
    ): Form3831FilingInfo => ({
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
            throughDisregardedSmllc: smllc,
            fromPassiveActivity: passive,
          },
        ],
        carryover: 0,
      },
    });
    expect(homelessHiringReturnGap(info(["form-3831", "form-540nr"]))).toMatchObject({
      unsupported: true,
    });
    expect(homelessHiringReturnGap(info(["form-3831", "form-540"], { smllc: true }))).toMatchObject(
      {
        unsupported: true,
      },
    );
    const passiveFiled = info(["form-3831", "form-540"], { passive: true });
    expect(homelessHiringReturnGap(passiveFiled)).toBeUndefined();
    expect(homelessHiringCreditOffered(() => 10_000, passiveFiled)).toBe(100);
    const filed = info(["form-3831", "form-540"]);
    expect(homelessHiringCreditOffered(() => 6_000_000, filed)).toMatchObject({
      unsupported: true,
    });
    expect(homelessHiringCreditOffered(() => 10_000, filed)).toBe(100);
  });

  it("allows a passive K-1 HHTC on the whole return without an FTB 3801-CR gap (3831-F2)", () => {
    const facts = [
      ...without(
        (key) =>
          key === CA_HOMELESS_HIRING_KEYS.business || isCaHomelessHiringPassThroughFactKey(key),
      ),
      row("state_local_tax", makeCaHomelessHiringPassThroughFactKey("passive-lp"), {
        entityName: "Passive Kitchen LP",
        entityId: "84-2207719",
        credit: 5000,
        fromPassiveActivity: true,
      }),
    ];
    const run = evaluate(facts);
    expect(run.line("2_pass_through_credit_k1")).toBe(5000);
    expect(run.line("4_total_available_credit")).toBe(7000);
    expect(run.scheduleP("6_credit_code")).toBe("244");
    expect(run.line("5a_credit_claimed")).toBe(run.scheduleP("6_credit_used_col_b"));
    expect(run.line("5a_credit_claimed")).toBeGreaterThan(0);
    expect(run.form540("43_credit_amount")).toBe(run.line("5a_credit_claimed"));
  });

  it("places code 244 on Schedule P (540) Section A2 line 9 when two film credits and LAMBRA precede it (3831-F3)", () => {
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
    const lambraKeys = new Set<string>(Object.values(CA_LAMBRA_KEYS));
    const lambraFacts = shemerin.facts
      .filter((fact) => lambraKeys.has(fact.key))
      .map((fact) => ({
        ...fact,
        userId: base.userId,
        taxYear: base.taxYear,
      }));
    const facts = [
      ...base.facts,
      row("other", makeCaFilmCreditFactKey("orig"), film(2500, 100)),
      row("other", makeCaFilmCreditFactKey("new"), film(5500, 200)),
      ...lambraFacts,
    ];
    const run = evaluate(facts);
    expect(run.scheduleP("6_credit_code")).toBe("223");
    expect(run.scheduleP("7_credit_code")).toBe("237");
    expect(run.scheduleP("8_credit_code")).toBe("198");
    expect(run.scheduleP("9_credit_code")).toBe("244");
    expect(run.line("5a_credit_claimed")).toBe(run.scheduleP("9_credit_used_col_b"));
    expect(run.line("6_credit_carryover_future_years")).toBe(
      run.scheduleP("9_credit_carryover_col_d"),
    );
  });
});

describe("law audit: 3831-F1, F4, F5, F6, F7", () => {
  it("returns 0 for line5 deduction reduction and does not block Schedule CA line 5 when FTB 3801 files (3831-F1)", () => {
    const info: Form3831FilingInfo = {
      mustFile: { "form-3831": { decisionKey: "t", value: true, derivation: undefined } },
      form3831: {
        businessStated: false,
        passThroughRows: [
          {
            factKey: "k",
            entityName: "E",
            entityId: "1",
            credit: 10000,
            throughDisregardedSmllc: false,
            fromPassiveActivity: false,
          },
        ],
        carryover: 0,
      },
    };
    expect(homelessHiringDeductionReduction(info, "line5")).toBe(0);

    const run = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_3801", true),
    ]);
    const line5 = run.field("schedule-ca", "0.line.b5_additions");
    if (line5 && !line5.ok && "unsupported" in line5) {
      expect(line5.reason).not.toContain("FTB 3831");
    }
  });

  it("disallows own credit and Schedule CA wage reduction when wage/withholding requirements fail (3831-F4)", () => {
    const run = evaluate(
      withBusiness({
        owner: "taxpayer",
        wagesDeductedOn: "schedule_c",
        eligibleIndividuals: [
          {
            name: "Underpaid Worker",
            hoursWorked: 1000,
            tentativeCreditReservation: true,
            hourlyWage: 19,
          },
        ],
      }),
    );
    expect(run.header("a_tentative_credit_reservation")).toBe("no");
    expect(run.line("1_credit_from_worksheet_1")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBe(1251 + 2000);
    expect(run.scheduleCa("b3_additions")).toBeUndefined();

    const invalid = evaluate(
      withBusiness({
        owner: "taxpayer",
        wagesDeductedOn: "schedule_c",
        eligibleIndividuals: [
          {
            name: "Bad Wage",
            hoursWorked: 1000,
            tentativeCreditReservation: true,
            hourlyWage: -5,
          },
        ],
      }),
    );
    expect(invalid.missing).toContain(CA_HOMELESS_HIRING_KEYS.business);
  });

  it("excludes uncertified hires, caps mid-2025 expired certificates, and propagates gaps when unsplit (3831-F5)", () => {
    const capped = evaluate(
      withBusiness({
        owner: "taxpayer",
        wagesDeductedOn: "schedule_c",
        eligibleIndividuals: [
          {
            name: "Mid-Year Expired",
            hoursWorked: 1200,
            tentativeCreditReservation: true,
            certificateIssuedDate: "2024-06-15",
            hoursWorkedWhileCertified: 600,
          },
          {
            name: "No Certificate",
            hoursWorked: 1000,
            tentativeCreditReservation: true,
            hasHhtcCertificate: false,
          },
        ],
      }),
    );
    expect(capped.value("form-3831", "2.worksheet1.1_row1_hours_worked_col_b")).toBe(600);
    expect(capped.value("form-3831", "2.worksheet1.1_row1_credit_amount_col_c")).toBe(2500);
    expect(capped.line("1_credit_from_worksheet_1")).toBe(2500);
    expect(capped.scheduleCa("b3_additions")).toBe(2500);

    const unsplit = evaluate(
      withBusiness({
        owner: "taxpayer",
        wagesDeductedOn: "schedule_c",
        eligibleIndividuals: [
          {
            name: "Unsplit Mid-Year",
            hoursWorked: 1200,
            tentativeCreditReservation: true,
            certificateIssuedDate: "2024-06-15",
          },
        ],
      }),
    );
    expect(unsplit.field("form-3831", "0.header.a_tentative_credit_reservation")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("form-3831", "2.worksheet1.1_row1_hours_worked_col_b")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("form-3831", "2.worksheet1.2_total_hhtc")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("form-3831", "0.line.1_credit_from_worksheet_1")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("form-3831", "0.line.4_total_available_credit")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("form-3831", "0.line.5a_credit_claimed")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("form-3831", "0.line.5c_credit_elected_refundable")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("form-3831", "0.line.6_credit_carryover_future_years")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("schedule-ca", "0.line.b3_additions")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.scheduleCa("b5_additions")).toBeUndefined();
    expect(unsplit.field("schedule-p", "2.part3.6_credit_used_col_b")).toMatchObject({
      unsupported: true,
    });
    expect(unsplit.field("form-540", "line.43_credit_amount")).toMatchObject({
      unsupported: true,
    });
  });

  it("guards Question A on an RDP filing while keeping both partners' names on the header (3831-F6, 3831-F7)", () => {
    const rdpFacts = [
      ...base.facts,
      row("identity", SPOUSE_KEYS.firstName, "Sera"),
      row("identity", SPOUSE_KEYS.lastName, "Talmour"),
      row("filing_status", CA_FILING_STATUS_KEY, "married_filing_jointly"),
    ];
    const rdpDecisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_schedule_rdp", true),
    ];
    const run = evaluate(rdpFacts, rdpDecisions);
    expect(run.header("name_on_return")).toBe("Vanin Talmour & Sera Talmour");
    expect(run.field("form-3831", "0.header.a_tentative_credit_reservation")).toMatchObject({
      unsupported: true,
      reason: RDP_PARTNER_CALIFORNIA_AMOUNTS,
    });
    expect(run.field("form-3831", "0.line.1_credit_from_worksheet_1")).toMatchObject({
      unsupported: true,
      reason: RDP_PARTNER_CALIFORNIA_AMOUNTS,
    });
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
    // Locked by hand: line 35 $13,584 less line 5a $6,657.
    expect(line35).toBe(13584);
    expect(claimed).toBe(6657);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(6927);
  });

  it("with the credit not claimed, line 2 is line 35", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_3831", false)];
    const run = evaluate(withOtherState, decisions);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(
      run.form540("35_total_tax_after_credits"),
    );
  });
});
