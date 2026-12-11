/*
 * Form 5713 on a whole return: who files, the answers it asks for, the named
 * gaps (a No box the PDF cannot reach, a table that overflows), Part II after
 * a Yes on line 11 or 12, and the rest of the return left as it was. The
 * synthetic laras scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  FORM_1118_FILER_KEY,
  INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  SPOUSE_KEYS,
  makeForeignCorporationFactKey,
  makeForm1118CategoryFactKey,
  type BoycottOperation,
  type ForeignCorporationFactValue,
  type Form1118CategoryValue,
  type InternationalBoycottReportValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { galadScenario as galad } from "../../../scenarios/synthetic/galad/index.js";
import { larasReport } from "../../../scenarios/synthetic/laras/facts.js";
import { larasScenario as base } from "../../../scenarios/synthetic/laras/index.js";
import { moridinScenario as moridin } from "../../../scenarios/synthetic/moridin/index.js";
import type { Scenario } from "../../../types.js";
import { larasWithBoycottIncome } from "../5713-schedule-c/boycottIncomeFacts.js";

const FORM = "form-5713";
const isReport = (fact: TaxFactRow) => fact.key === INTERNATIONAL_BOYCOTT_REPORT_KEY;
const otherFacts = base.facts.filter((fact) => !isReport(fact));
const template = base.facts.find(isReport)!;

const reportFact = (value: unknown): TaxFactRow => ({ ...template, value });
const reportOf = (scenario: Scenario) =>
  scenario.facts.find(isReport)!.value as InternationalBoycottReportValue;
const withReport = (value: Partial<InternationalBoycottReportValue>) =>
  reportFact({ ...larasReport, ...value });

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(extra: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-5713-test", taxYear: base.taxYear },
    facts: [...otherFacts, ...extra],
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) =>
    result.forms.get(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const reason = (id: string) => {
    const found = field(id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  return { result, files, value, reason, pending: pendingInputs(result).pendingFacts };
}

const OWN_SALE: BoycottOperation = {
  id: "own-sale",
  table: "listed_israel",
  country: "Lebanon",
  person: "taxpayer",
  activityCode: "541330",
  activityDescription: "Engineering services",
};

describe("Form 5713 who files (irs-5713-inst-2025::sec::who-must-file::b01)", () => {
  it("files for a report fact with an operation or a request, as an individual", () => {
    const run = evaluate([template]);
    expect(run.files(FORM)).toBe(true);
    expect(run.value("0.header.filer_type_individual")).toBe(true);
    expect(run.value("0.header.filer_type_corporation")).toBeUndefined();
    // Form 5713 asks nothing more; its agreements ask Schedule A (Form 5713) for the method (factor or Schedule B).
    expect(run.pending).toEqual([INTERNATIONAL_BOYCOTT_METHOD_KEY]);
  });

  it("does not file with no fact, or with a fact that lists nothing", () => {
    expect(evaluate([]).files(FORM)).toBe(false);
    expect(evaluate([withReport({ operations: [], requests: [] })]).files(FORM)).toBe(false);
  });

  it("follows the explicit decision, and by decision with no fact every report line is a gap", () => {
    const off = evaluate(
      [template],
      [...base.decisions, decision("decisions.scope.must_file_5713", false)],
    );
    expect(off.files(FORM)).toBe(false);
    const on = evaluate([], [...base.decisions, decision("decisions.scope.must_file_5713", true)]);
    expect(on.files(FORM)).toBe(true);
    expect(on.reason("1.part1.8_boycott_of_israel")).toContain(
      "no international_boycott.report fact",
    );
    expect(on.pending).toContain(INTERNATIONAL_BOYCOTT_REPORT_KEY);
  });

  it("is a gap with a malformed fact, and asks for it again", () => {
    const run = evaluate([reportFact({ operations: "Qatar" })]);
    expect(run.files(FORM)).toBe(true);
    expect(run.reason("0.header.service_center_address")).toContain("malformed");
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_REPORT_KEY);
  });
});

describe("Form 5713 the answers it asks for", () => {
  it("asks again while the service center or a line 7 answer is missing, and leaves the line blank", () => {
    const run = evaluate([
      withReport({ serviceCenter: undefined, controlsCorporation: undefined }),
    ]);
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_REPORT_KEY);
    expect(run.value("0.header.service_center_address")).toBeUndefined();
    expect(run.value("1.line.7e_controlled_304c_corp")).toBeUndefined();
    expect(run.value("1.line.7e_controlled_corp_boycott")).toBeUndefined();
  });

  it("asks for line 6b with a CFC on line 7b, and line 6c with IC-DISC stock on line 7c", () => {
    const incomeReport = reportOf(larasWithBoycottIncome);
    const run = evaluate([
      reportFact({ ...incomeReport, cfcEarningsShare: undefined, icDiscDeferralShare: undefined }),
    ]);
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_REPORT_KEY);
    expect(run.value("0.line.6b_cfc_deferral")).toBeUndefined();
    expect(run.value("0.line.6c_ic_disc_deferral")).toBeUndefined();
  });

  it("leaves lines 6b and 7b blank with no foreign corporation, and 6c with no IC-DISC stock", () => {
    const run = evaluate([
      withReport({
        ownsIcDiscStock: false,
        icDiscDeferralShare: undefined,
        cfcEarningsShare: undefined,
        controlsCorporation: false,
        controlledCorporationCooperated: undefined,
        entities: [],
        operations: [OWN_SALE],
        requests: [],
      }),
    ]);
    expect(run.pending).toEqual([]);
    expect(run.value("1.line.7b_controlled_foreign_corp")).toBeUndefined();
    expect(run.value("0.line.6b_cfc_deferral")).toBeUndefined();
    expect(run.value("0.line.6c_ic_disc_deferral")).toBeUndefined();
    expect(run.reason("1.line.7a_us_shareholder_foreign_corp")).toContain(
      "No box cannot be reached",
    );
    expect(run.reason("1.line.7c_ic_disc_stock")).toContain("No box cannot be reached");
    expect(run.value("1.part1.a_col_2")).toBe("400-00-5713");
  });
});

describe("Form 5713 the No boxes and Part II (DECISIONS.md 5713-1)", () => {
  it("is a gap for every No the PDF cannot print: line 7f and 7i always, for an individual", () => {
    const run = evaluate([template]);
    expect(run.reason("1.line.7f_controlled_by_person")).toContain("section 304(c)");
    expect(run.reason("1.line.7i_foreign_sales_corp")).toContain("foreign sales corporation");
    expect(run.value("1.line.7f_controlling_person_boycott")).toBeUndefined();
    expect(run.reason("3.part2.13a_1c_requests")).toContain("Line 13a(1)(c) Requests is No");
    expect(run.reason("3.part2.13a_2_agreements")).toContain("Line 13a(2) Agreements is No");
  });

  it("answers line 13a No, and lines 11 and 12 No, with no request and no agreement (part-ii::b01)", () => {
    const run = evaluate([
      withReport({
        controlsCorporation: false,
        controlledCorporationCooperated: undefined,
        requests: [],
      }),
    ]);
    expect(run.reason("2.part1.11_requested_to_participate")).toContain("Line 11 is No");
    expect(run.reason("2.part1.12_participated_in_boycott")).toContain("Line 12 is No");
    expect(run.value("3.part2.13a_1a_requests")).toBeUndefined();
    expect(run.reason("3.part2.13a_1a_requests")).toContain("Line 13a(1)(a) Requests is No");
    expect(run.reason("3.part2.13a_2_agreements")).toContain("Line 13a(2) Agreements is No");
    expect(run.value("3.part2.13b_a_col_1")).toBeUndefined();
    expect(run.reason("3.part2.13b_a_col_1")).toBeUndefined();
  });

  it("is a gap on line 9 with no line 9 operation", () => {
    const operations = larasReport.operations.filter((each) => each.table !== "nonlisted_israel");
    const run = evaluate([withReport({ operations })]);
    expect(run.reason("2.part1.9_nonlisted_boycott_ops")).toContain("Line 9 is No");
    expect(run.value("2.part1.9_a_col_1")).toBeUndefined();
  });
});

describe("Form 5713 more rows than a table prints", () => {
  it("prints the first 15 rows of line 8 and makes its more-space box a named gap", () => {
    const countries = Array.from({ length: 16 }, (_, index) => `Country ${index + 1}`);
    const operations = countries.map((country, index) => ({
      ...OWN_SALE,
      id: `op-${index}`,
      country,
    }));
    const run = evaluate([withReport({ operations })]);
    expect(run.value("1.part1.o_col_1")).toBe("Country 15");
    expect(run.reason("1.part1.8_more_space_attached")).toContain(
      "16 rows and the table prints 15",
    );
    expect(evaluate([template]).value("1.part1.8_more_space_attached")).toBeUndefined();
  });
});

describe("Form 5713 a joint return", () => {
  const spouse = (key: string, value: string): TaxFactRow => ({
    ...template,
    id: `f-${key}`,
    category: "identity",
    key,
    value,
  });
  const spouseFacts = [
    spouse(SPOUSE_KEYS.firstName, "Teodor"),
    spouse(SPOUSE_KEYS.lastName, "Corrigan"),
    spouse(SPOUSE_KEYS.ssn, "400-00-5714"),
    spouse(SPOUSE_KEYS.occupation, "Architect"),
  ];
  const joint = [
    ...base.decisions.filter((row) => row.decisionKey !== "decisions.scope.filing_status"),
    decision("decisions.scope.filing_status", "married_filing_jointly"),
  ];

  it("names both spouses and prints the spouse's number for the spouse's operation", () => {
    const run = evaluate(
      [...spouseFacts, withReport({ operations: [{ ...OWN_SALE, person: "spouse" }] })],
      joint,
    );
    expect(run.value("0.header.name")).toBe("Laras Corrigan & Teodor Corrigan");
    expect(run.value("0.header.identifying_number")).toBe("400-00-5713");
    expect(run.value("1.part1.a_col_2")).toBe("400-00-5714");
  });

  it("is a gap when a return that is not joint names the spouse", () => {
    const run = evaluate([withReport({ operations: [{ ...OWN_SALE, person: "spouse" }] })]);
    expect(run.reason("1.part1.a_col_1")).toContain("not joint");
  });
});

describe("Form 5713 line 6a and the rest of the return", () => {
  /* Boycott report with an agreement but no CFC or IC-DISC boycott income blocking Form 1040. */
  const ftcOnlyReport = withReport({
    ownsIcDiscStock: false,
    icDiscDeferralShare: undefined,
    cfcEarningsShare: undefined,
    entities: larasReport.entities.map((entity) =>
      entity.kind === "foreign_corporation"
        ? { ...entity, controlledForeignCorporation: false }
        : entity,
    ),
  });

  it("takes the election's credit, Schedule 3 line 1, on line 6a and answers line 7d Yes", () => {
    const run = evaluate([ftcOnlyReport]);
    expect(run.value("0.line.6a_foreign_tax_credit")).toBe(42);
    expect(run.value("1.line.7d_foreign_tax_credit")).toBe(true);
    expect(run.value("0.line.1_individual_agi")).toBe(149420);
  });

  it("takes Form 1116 line 32, the credit before line 34's boycott reduction, with Form 1116 (galad)", () => {
    const galadStandardDecisions = [
      ...galad.decisions.filter(
        (row) =>
          row.decisionKey !== "decisions.scope.must_file_schedule_a" &&
          row.decisionKey !== "decisions.itemize_vs_standard",
      ),
      decision("decisions.scope.must_file_schedule_a", false),
      decision("decisions.itemize_vs_standard", "standard"),
    ];
    const result = evaluateScenario({
      filing: { id: "form-5713-galad", taxYear: galad.taxYear },
      facts: [...galad.facts, ftcOnlyReport],
      decisions: galadStandardDecisions,
      authEmail: null,
    });
    const found = (formId: string, id: string) =>
      result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    const read = (formId: string, id: string) => {
      const each = found(formId, id);
      return each?.ok ? each.value : undefined;
    };
    const gap = (formId: string, id: string) => {
      const each = found(formId, id);
      return each && !each.ok && "unsupported" in each ? each.reason : undefined;
    };
    const line32 = read("form-1116", "1.line.32_add_lines_25_through_31");
    expect(typeof line32).toBe("number");
    expect(line32 as number).toBeGreaterThan(0);
    expect(read(FORM, "0.line.6a_foreign_tax_credit")).toBe(line32);
    expect(read(FORM, "1.line.7d_foreign_tax_credit")).toBe(true);
    // The agreement reduces the credit (line-12-2::b04, b05): lines 34 and 35 are gaps.
    expect(gap("form-1116", "1.line.34_reduction_international_boycott")).toContain(
      "boycott agreement",
    );
    expect(gap("form-1116", "1.line.35_foreign_tax_credit")).toContain("boycott agreement");
    expect(gap("schedule-3", "0.line.1")).toContain("boycott agreement");
  });
});

describe("Form 5713 the effect on the foreign tax credit", () => {
  const values = (run: ReturnType<typeof evaluate>) => {
    const out = new Map<string, unknown>();
    for (const [formId, form] of run.result.forms) {
      if (formId === FORM) continue;
      for (const each of form.fields)
        out.set(each.fieldId, each.result.ok ? each.result.value : null);
    }
    return out;
  };
  const noAgreement = larasReport.requests.map((request) => ({ ...request, agreements: 0 }));
  const field = (run: ReturnType<typeof evaluate>, formId: string, id: string) =>
    run.result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;

  it("sends no amount: with requests and no agreement, every other form keeps its values", () => {
    expect(values(evaluate([]))).toEqual(
      values(
        evaluate([
          withReport({
            controlsCorporation: false,
            controlledCorporationCooperated: undefined,
            requests: noAgreement,
          }),
        ]),
      ),
    );
  });

  it("makes the claimed credit a named gap after an agreement (line-12-2::b04): Schedules A and C have no rules", () => {
    const without = field(evaluate([]), "schedule-3", "0.line.1");
    expect(without?.ok && without.value).toBe(42);
    const ftcOnly = withReport({
      ownsIcDiscStock: false,
      icDiscDeferralShare: undefined,
      cfcEarningsShare: undefined,
      entities: larasReport.entities.map((entity) =>
        entity.kind === "foreign_corporation"
          ? { ...entity, controlledForeignCorporation: false }
          : entity,
      ),
    });
    const run = evaluate([ftcOnly]);
    const credit = field(run, "schedule-3", "0.line.1");
    expect(credit?.ok).toBe(false);
    expect(credit && !credit.ok && "unsupported" in credit ? credit.reason : "").toContain(
      "Schedules A or B and C (Form 5713)",
    );
    expect(run.value("0.line.6a_foreign_tax_credit")).toBe(42);
  });
});

describe("Form 5713 law-audit fixes (5713-F1, F2, F3, F4)", () => {
  const cleanOwnReport: InternationalBoycottReportValue = {
    serviceCenter: "e-file",
    ownsIcDiscStock: false,
    controlsCorporation: false,
    entities: [],
    operations: [OWN_SALE],
    requests: [],
  };

  /*
   * 5713-F1, decision 5713-2: a controlled corporation's participation is
   * presumed the filer's own (usc-26-2025::sec::s999::e). Line 12 is Yes and
   * the credit is reduced as after an agreement: first it waits for the
   * method, then the factor of 0.2125 takes $9 off the election's $42.
   */
  it("5713-F1: line 12 is Yes and the credit is reduced under the IRC § 999(e)(1) presumption", () => {
    const presumed = reportFact({
      ...cleanOwnReport,
      controlsCorporation: true,
      controlledCorporationCooperated: true,
    });
    const waiting = evaluate([presumed]);
    expect(waiting.value("1.line.7e_controlled_corp_boycott")).toBe(true);
    expect(waiting.value("2.part1.12_participated_in_boycott")).toBe(true);
    expect(waiting.reason("2.part1.12_participated_in_boycott")).toBeUndefined();
    expect(waiting.pending).toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
    const creditOf = (run: ReturnType<typeof evaluate>) =>
      run.result.forms
        .get("schedule-3")
        ?.fields.find((each) => each.fieldId === "schedule-3.0.line.1")?.result;
    const waitingCredit = creditOf(waiting);
    expect(waitingCredit && !waitingCredit.ok && "unsupported" in waitingCredit).toBe(true);

    const factor = {
      schedules: [
        {
          boycottedCountry: "Israel",
          operations: [{ operationId: OWN_SALE.id, purchases: 0, sales: 21250, payroll: 0 }],
        },
      ],
      foreignPurchases: 0,
      foreignSales: 100000,
      foreignPayroll: 0,
    };
    const run = evaluate([
      presumed,
      { ...template, key: INTERNATIONAL_BOYCOTT_METHOD_KEY, value: "boycott_factor" },
      { ...template, key: INTERNATIONAL_BOYCOTT_FACTOR_KEY, value: factor },
    ]);
    expect(run.pending).toEqual([]);
    expect(run.files("form-5713-schedule-a")).toBe(true);
    expect(run.files("form-5713-schedule-c")).toBe(true);
    const credit = creditOf(run);
    expect(credit?.ok && credit.value).toBe(33);

    // No presumption with a No on the second line 7e question: line 12 is No, the credit is $42.
    const no = evaluate([
      reportFact({
        ...cleanOwnReport,
        controlsCorporation: true,
        controlledCorporationCooperated: false,
      }),
    ]);
    const noCredit = creditOf(no);
    expect(noCredit?.ok && noCredit.value).toBe(42);
  });

  it("5713-F2: answers line 7d Yes and includes Form 1118 Schedule B Part III line 7 on line 6a", () => {
    const opsOnly = reportFact(cleanOwnReport);
    const generalKey = makeForm1118CategoryFactKey("general");
    const moridinNoSchedGBoycott = moridin.facts.map((fact) =>
      fact.key === generalKey
        ? {
            ...fact,
            value: {
              ...(fact.value as Form1118CategoryValue),
              reductions: {
                ...(fact.value as Form1118CategoryValue).reductions,
                boycott: undefined,
              },
            },
          }
        : fact,
    );
    const run1118 = evaluateScenario({
      filing: { id: "form-5713-1118", taxYear: moridin.taxYear },
      facts: [...moridinNoSchedGBoycott, opsOnly],
      decisions: moridin.decisions,
      authEmail: null,
    });
    const read = (result: typeof run1118, formId: string, id: string) => {
      const found = result.forms
        .get(formId)
        ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    const gap = (result: typeof run1118, formId: string, id: string) => {
      const found = result.forms
        .get(formId)
        ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
      return found && !found.ok && "unsupported" in found ? found.reason : undefined;
    };

    const partIIILine7 = read(run1118, "form-1118", "2.sched_b_part3.7_total_credits");
    expect(typeof partIIILine7).toBe("number");
    expect(partIIILine7 as number).toBeGreaterThan(0);
    expect(read(run1118, FORM, "1.line.7d_foreign_tax_credit")).toBe(true);
    expect(read(run1118, FORM, "0.line.6a_foreign_tax_credit")).toBe(partIIILine7);

    // Combined Form 1116 (galad) + Form 1118 (moridin without Schedule G line C boycott)
    const corpFtcFacts = moridinNoSchedGBoycott.filter((fact) =>
      fact.key.startsWith("corporate_ftc."),
    );
    const runBoth = evaluateScenario({
      filing: { id: "form-5713-both-1116-1118", taxYear: galad.taxYear },
      facts: [...galad.facts, ...corpFtcFacts, opsOnly],
      decisions: [...galad.decisions, decision("decisions.scope.must_file_1118", true)],
      authEmail: null,
    });
    expect(read(runBoth, FORM, "1.line.7d_foreign_tax_credit")).toBe(true);
    expect(read(runBoth, FORM, "0.line.6a_foreign_tax_credit")).toBe(
      11103 + (partIIILine7 as number),
    );

    // Nonzero Schedule G line C boycott reduction on Form 1118 (moridin default has boycott: 700) guards line 6a
    const runReduced = evaluateScenario({
      filing: { id: "form-5713-1118-schedg", taxYear: moridin.taxYear },
      facts: [...moridin.facts, opsOnly],
      decisions: moridin.decisions,
      authEmail: null,
    });
    expect(gap(runReduced, FORM, "0.line.6a_foreign_tax_credit")).toContain("Schedule G");

    // Form 1118 waiting makes line 6a wait
    const runWaiting = evaluateScenario({
      filing: { id: "form-5713-1118-waits", taxYear: moridin.taxYear },
      facts: [
        ...moridinNoSchedGBoycott.filter((fact) => fact.key !== FORM_1118_FILER_KEY),
        opsOnly,
      ],
      decisions: moridin.decisions,
      authEmail: null,
    });
    expect(read(runWaiting, FORM, "0.line.6a_foreign_tax_credit")).toBeUndefined();
    expect(gap(runWaiting, FORM, "0.line.6a_foreign_tax_credit")).toBeUndefined();
  });

  it("5713-F3: ignores zero-count requests for filing, spouse check, and lines 7a/7b/7g/7h", () => {
    const zeroOnly = evaluate([
      reportFact({
        ...cleanOwnReport,
        operations: [],
        requests: [
          {
            country: "Qatar",
            person: "spouse",
            activityCode: "541330",
            activityDescription: "Engineering services",
            code: "01",
            requests: 0,
            agreements: 0,
          },
        ],
      }),
    ]);
    expect(zeroOnly.files(FORM)).toBe(false);

    const withOwnOpAndZeroEntityReq = evaluate([
      reportFact({
        ...cleanOwnReport,
        entities: [
          {
            id: "idle-cfc",
            kind: "foreign_corporation",
            name: "Idle CFC Ltd",
            controlledForeignCorporation: true,
          },
          { id: "idle-lp", kind: "partnership", name: "Idle LP" },
          { id: "idle-trust", kind: "trust", name: "Idle Trust" },
        ],
        operations: [OWN_SALE],
        requests: [
          {
            country: "Qatar",
            person: "spouse",
            entityId: "idle-cfc",
            activityCode: "541330",
            activityDescription: "Engineering",
            code: "01",
            requests: 0,
            agreements: 0,
          },
          {
            country: "Qatar",
            person: "taxpayer",
            entityId: "idle-lp",
            activityCode: "541330",
            activityDescription: "Engineering",
            code: "02",
            requests: 0,
            agreements: 0,
          },
          {
            country: "Qatar",
            person: "taxpayer",
            entityId: "idle-trust",
            activityCode: "541330",
            activityDescription: "Engineering",
            code: "03",
            requests: 0,
            agreements: 0,
          },
        ],
      }),
    ]);
    expect(withOwnOpAndZeroEntityReq.files(FORM)).toBe(true);
    // Single filer: zero-count spouse request must not trigger SPOUSE_NOT_JOINT gap.
    expect(withOwnOpAndZeroEntityReq.value("1.part1.a_col_1")).toBe("Lebanon");
    expect(withOwnOpAndZeroEntityReq.reason("1.line.7a_us_shareholder_foreign_corp")).toContain(
      "Line 7a is No",
    );
    expect(withOwnOpAndZeroEntityReq.value("1.line.7b_controlled_foreign_corp")).toBeUndefined();
    expect(withOwnOpAndZeroEntityReq.reason("1.line.7g_trust_owner_671")).toContain(
      "Line 7g is No",
    );
    expect(withOwnOpAndZeroEntityReq.reason("1.line.7h_partner_reportable_ops")).toContain(
      "Line 7h is No",
    );
  });

  it("5713-F4: prints recorded cfcEarningsShare on line 6b and prompts for non-operating CFCs", () => {
    const withNonOperatingCfcRecorded = evaluate([
      reportFact({
        ...cleanOwnReport,
        cfcEarningsShare: 200000,
        entities: [
          {
            id: "idle-cfc",
            kind: "foreign_corporation",
            name: "Idle CFC Ltd",
            controlledForeignCorporation: true,
          },
        ],
      }),
    ]);
    expect(withNonOperatingCfcRecorded.value("0.line.6b_cfc_deferral")).toBe(200000);
    expect(withNonOperatingCfcRecorded.pending).toEqual([]);

    const withUnreferencedCfcMissingShare = evaluate([
      reportFact({
        ...cleanOwnReport,
        entities: [
          {
            id: "idle-cfc",
            kind: "foreign_corporation",
            name: "Idle CFC Ltd",
            controlledForeignCorporation: true,
          },
        ],
      }),
    ]);
    expect(withUnreferencedCfcMissingShare.pending).toContain(INTERNATIONAL_BOYCOTT_REPORT_KEY);

    const cfc5471: ForeignCorporationFactValue = {
      owner: "taxpayer",
      categories: ["5a"],
      votingStockPercentage: 60,
      periodBeginning: "2025-01-01",
      periodEnding: "2025-12-31",
      name: "Non-Operating CFC SA",
      address: "1 Rue de la Paix, Paris",
      referenceId: "NONOPCFC1",
      country: "FR",
      incorporationDate: "2020-01-01",
      principalPlaceOfBusiness: "Paris",
      businessActivityCode: "541611",
      businessActivity: "Consulting",
      functionalCurrency: "USD",
    };
    const with5471CfcMissingShare = evaluate([
      reportFact(cleanOwnReport),
      {
        ...template,
        id: "f-cfc-5471",
        key: makeForeignCorporationFactKey("non-op-cfc"),
        value: cfc5471,
      },
    ]);
    expect(with5471CfcMissingShare.pending).toContain(INTERNATIONAL_BOYCOTT_REPORT_KEY);
  });
});
