/*
 * Schedule B (Form 5713) on a whole return: who files, the answers it asks
 * for, the named gaps, the two schedules of the synthetic mellar scenario,
 * the totals that Schedule C (Form 5713) takes, and the rest of the return
 * left as it was.
 */

import { describe, expect, it } from "vitest";
import {
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  type AttributedOperation,
  type BoycottOperation,
  type InternationalBoycottReportValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5713ScheduleBFilingInfo } from "../../../../src/federal/5713-schedule-b/filingInfo.js";
import { specificallyAttributableTotals } from "../../../../src/federal/5713-schedule-b/totals.js";
import type { Form5713FilingInfo } from "../../../../src/federal/5713/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { mellarAttributed, mellarReport } from "../../../scenarios/synthetic/mellar/facts.js";
import { mellarScenario as base } from "../../../scenarios/synthetic/mellar/index.js";

const FORM = "form-5713-schedule-b";
const BOYCOTT_KEYS = [
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
];
const otherFacts = base.facts.filter((fact) => !BOYCOTT_KEYS.includes(fact.key));
const template = (key: string) => base.facts.find((fact) => fact.key === key)!;
const factOf = (key: string, value: unknown): TaxFactRow => ({ ...template(key), value });

const reportFact = (value: Partial<InternationalBoycottReportValue> = {}) =>
  factOf(INTERNATIONAL_BOYCOTT_REPORT_KEY, { ...mellarReport, ...value });
const methodFact = (value: unknown = "specific_attribution") =>
  factOf(INTERNATIONAL_BOYCOTT_METHOD_KEY, value);
const amountsFact = (operations: unknown = mellarAttributed.operations) =>
  factOf(INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY, { operations });
const allFacts = () => [reportFact(), methodFact(), amountsFact()];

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
    filing: { id: "form-5713-schedule-b-test", taxYear: base.taxYear },
    facts: [...otherFacts, ...extra],
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (id: string) =>
    form(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const reason = (id: string) => {
    const found = field(id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  const info = result.filingInfo as Form5713ScheduleBFilingInfo & Form5713FilingInfo;
  return { result, form, files, value, reason, info, pending: pendingInputs(result).pendingFacts };
}

const fieldValues = (run: ReturnType<typeof evaluate>, formId: string) =>
  new Map(
    (run.form(formId)?.fields ?? []).map((each) => [
      each.fieldId,
      each.result.ok ? each.result.value : "(not ok)",
    ]),
  );

describe("Schedule B (Form 5713) who files (irs-5713-schb-form-2025::sec::who-must-file::b01)", () => {
  it("files with a boycott agreement and the specifically attributable method, and asks nothing more", () => {
    const run = evaluate(allFacts());
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([]);
  });

  it("files while the method is not stated, asks for it, and leaves every line blank", () => {
    const run = evaluate([reportFact(), amountsFact()]);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([INTERNATIONAL_BOYCOTT_METHOD_KEY]);
    expect(run.value("0.header.name")).toBeUndefined();
    expect(run.value("0.line.a_col_4")).toBeUndefined();
  });

  it("does not file with the boycott factor (Schedule A)", () => {
    expect(evaluate([reportFact(), methodFact("boycott_factor"), amountsFact()]).files(FORM)).toBe(
      false,
    );
  });

  it("does not file with requests and no agreement, or with no report", () => {
    const requestsOnly = mellarReport.requests.map((request) => ({ ...request, agreements: 0 }));
    const run = evaluate([reportFact({ requests: requestsOnly }), methodFact(), amountsFact()]);
    expect(run.files(FORM)).toBe(false);
    expect(evaluate([methodFact(), amountsFact()]).files(FORM)).toBe(false);
  });

  it("follows the explicit decision, and with no report every line is a gap", () => {
    const off = evaluate(allFacts(), [
      ...base.decisions,
      decision("decisions.scope.must_file_5713_schedule_b", false),
    ]);
    expect(off.files(FORM)).toBe(false);
    const on = evaluate(
      [methodFact()],
      [...base.decisions, decision("decisions.scope.must_file_5713_schedule_b", true)],
    );
    expect(on.files(FORM)).toBe(true);
    expect(on.reason("0.line.o_col_4")).toContain("no international_boycott.report fact");
    expect(on.pending).toContain(INTERNATIONAL_BOYCOTT_REPORT_KEY);
  });

  it("is a gap when the decision files it but the method is the boycott factor", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_5713_schedule_b", true),
    ];
    const run = evaluate([reportFact(), methodFact("boycott_factor"), amountsFact()], decisions);
    expect(run.reason("0.header.name")).toContain("international boycott factor");
  });
});

describe("Schedule B (Form 5713) the answers it asks for", () => {
  it("asks for the amounts while they are missing", () => {
    const run = evaluate([reportFact(), methodFact()]);
    expect(run.pending).toEqual([INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY]);
    expect(run.value("0.line.o_col_5")).toBeUndefined();
  });

  it("asks again while an operation has no entry, or a line 10 operation names no boycotted country", () => {
    const noEntry = mellarAttributed.operations.slice(1);
    expect(evaluate([reportFact(), methodFact(), amountsFact(noEntry)]).pending).toEqual([
      INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
    ]);
    const noCountry = mellarAttributed.operations.map((entry) => ({
      ...entry,
      boycottedCountry: undefined,
    }));
    expect(evaluate([reportFact(), methodFact(), amountsFact(noCountry)]).pending).toEqual([
      INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
    ]);
  });

  it("is a gap with a malformed method or amounts fact, or an amount on a rebutted operation", () => {
    const badMethod = evaluate([reportFact(), methodFact("both"), amountsFact()]);
    expect(badMethod.reason("0.line.a_col_1")).toContain("malformed");
    expect(badMethod.pending).toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
    const rebuttedWithTax: AttributedOperation[] = mellarAttributed.operations.map((entry) =>
      entry.boycottOperation ? entry : { ...entry, foreignTaxes: 100 },
    );
    const badAmounts = evaluate([reportFact(), methodFact(), amountsFact(rebuttedWithTax)]);
    expect(badAmounts.reason("0.line.a_col_1")).toContain("malformed");
    expect(badAmounts.pending).toContain(INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY);
  });

  it("is a gap when an entry names an operation the report does not list", () => {
    const extra = [
      ...mellarAttributed.operations,
      { operationId: "ghost", boycottOperation: false },
    ];
    const run = evaluate([reportFact(), methodFact(), amountsFact(extra)]);
    expect(run.reason("0.line.o_col_4")).toContain("ghost");
  });

  it("carries Form 5713's gap: the spouse's operation on a return that is not joint", () => {
    const spouseOps = mellarReport.operations.map((each) => ({
      ...each,
      person: "spouse" as const,
    }));
    const run = evaluate([reportFact({ operations: spouseOps }), methodFact(), amountsFact()]);
    expect(run.reason("0.line.a_col_1")).toContain("not joint");
  });
});

describe("Schedule B (Form 5713) the mellar schedules", () => {
  const run = evaluate(allFacts());

  it("fills the Israel schedule: one row for each boycott operation, the rebutted Qatar one left off", () => {
    expect(run.value("0.header.name")).toBe("Mellar Ostrander");
    expect(run.value("0.header.identifying_number")).toBe("400-00-5714");
    expect(run.value("0.header.boycott_country_israel")).toBe(true);
    expect(run.value("0.header.boycott_country_other")).toBeUndefined();
    expect([1, 2, 3].map((column) => run.value(`0.line.a_col_${column}`))).toEqual([
      "Kuwait",
      "541330",
      "Engineering services",
    ]);
    expect(run.value("0.line.a_col_4")).toBe(4200);
    expect(run.value("0.line.b_col_1")).toBe("Saudi Arabia");
    expect(run.value("0.line.b_col_5")).toBe(23500);
    expect(run.value("0.line.c_col_6")).toBe(10400);
    expect(run.value("0.line.d_col_4")).toBe(1275);
    expect(run.value("0.line.e_col_1")).toBeUndefined();
    expect(run.value("0.line.a_col_7")).toBeUndefined();
  });

  it("totals line o: the cents kept, one rounding; column (7) blank", () => {
    expect(run.value("0.line.o_col_4")).toBe(5475);
    expect(run.value("0.line.o_col_5")).toBe(23500);
    expect(run.value("0.line.o_col_6")).toBe(10400);
    expect(run.value("0.line.o_col_7")).toBeUndefined();
  });

  it("makes a second schedule for the other boycott", () => {
    const copies = run.info.form5713ScheduleB?.copies ?? [];
    expect(copies.map((copy) => copy.boycottedCountry)).toEqual(["Israel", "Armenia"]);
    expect(copies[1].rows.map((row) => row.country)).toEqual(["Azerbaijan", "Azerbaijan"]);
  });

  it("gives Schedule C (Form 5713) the totals of both schedules", () => {
    expect(specificallyAttributableTotals(run.info)).toEqual({
      foreignTaxes: 5475 + 880,
      subpartFIncome: 23500 + 6821,
      icDiscIncome: 10400,
      fscIncome: undefined,
    });
    expect(
      specificallyAttributableTotals(evaluate([reportFact(), methodFact()]).info),
    ).toBeUndefined();
  });

  it("prints only the name and number when every operation is rebutted", () => {
    const rebutted = mellarAttributed.operations.map((entry) => ({
      operationId: entry.operationId,
      boycottOperation: false,
    }));
    const none = evaluate([reportFact(), methodFact(), amountsFact(rebutted)]);
    expect(none.value("0.header.name")).toBe("Mellar Ostrander");
    expect(none.value("0.header.boycott_country_israel")).toBeUndefined();
    expect(none.value("0.line.o_col_4")).toBeUndefined();
  });
});

describe("Schedule B (Form 5713) more operations than its 14 rows", () => {
  const many: BoycottOperation[] = Array.from({ length: 15 }, (_, index) => ({
    id: `kw-${index}`,
    table: "listed_israel",
    country: "Kuwait",
    person: "taxpayer",
    activityCode: "541330",
    activityDescription: "Engineering services",
  }));
  const entries = many.map((each) => ({
    operationId: each.id,
    boycottOperation: true,
    foreignTaxes: 100,
  }));
  const run = evaluate([reportFact({ operations: many }), methodFact(), amountsFact(entries)]);

  it("prints rows a to n and makes line o a gap, for Schedule C too", () => {
    expect(run.value("0.line.n_col_4")).toBe(100);
    expect(run.reason("0.line.o_col_4")).toContain("14 rows");
    expect(specificallyAttributableTotals(run.info)).toMatchObject({ unsupported: true });
  });
});

describe("Schedule B (Form 5713) leaves the rest of the return as it was", () => {
  /*
   * The CFC and IC-DISC income of columns (5) and (6) reach Form 1040 (Schedule
   * C (Form 5713) lines 3b and 4b; federal/5713-schedule-c/income.ts). With
   * the foreign taxes alone, and no foreign tax credit, nothing reaches it.
   */
  it("changes no line of Form 5713 but line 1, and no line of Form 1040, with foreign taxes alone", () => {
    const taxesOnly = mellarAttributed.operations.map(
      ({ subpartFIncome: _income, icDisc: _icDisc, ...rest }) => rest,
    );
    const without = evaluate([reportFact()]);
    const withSchedule = evaluate([reportFact(), methodFact(), amountsFact(taxesOnly)]);
    const exceptLine1 = (values: Map<string, unknown>) => {
      values.delete("form-5713.0.line.1_individual_agi");
      return values;
    };
    expect(exceptLine1(fieldValues(withSchedule, "form-5713"))).toEqual(
      exceptLine1(fieldValues(without, "form-5713")),
    );
    expect(fieldValues(withSchedule, "form-1040")).toEqual(fieldValues(evaluate([]), "form-1040"));
  });

  it("does not file with no boycott fact at all", () => {
    const run = evaluate([]);
    expect(run.files(FORM)).toBe(false);
    expect(run.pending).toEqual([]);
  });
});
