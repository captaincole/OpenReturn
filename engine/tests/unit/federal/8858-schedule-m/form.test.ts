/*
 * Schedule M (Form 8858) on a whole return: who files, the copies, the three
 * sets of column headings, the waits and the gaps, and that the schedule
 * changes no line of another form. The synthetic catalyn scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignDisregardedEntityFactKey,
  makeForeignDisregardedEntityScheduleMFactKey,
  type ForeignDisregardedEntityFactValue,
  type ForeignDisregardedEntityScheduleMValue,
  type ForeignEntityParty,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form8858ScheduleMSpec } from "../../../../src/federal/8858-schedule-m/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import {
  ENTITY_KEY,
  ferrisdaleScheduleM,
  ferrisdaleStudio,
  SCHEDULE_M_KEY,
} from "../../../scenarios/synthetic/catalyn/facts.js";
import { catalynScenario as base } from "../../../scenarios/synthetic/catalyn/index.js";

const FORM = "form-8858-schedule-m";
const MUST_FILE_KEY = "decisions.scope.must_file_8858_schedule_m";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const row = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts.find((fact) => fact.key === ENTITY_KEY)!,
  id: `f-${key}`,
  key,
  value,
});

/* The base facts with the entity and its answer replaced (undefined drops one), and extra facts. */
function factsWith(entity: unknown, answer: unknown, extra: TaxFactRow[] = []): TaxFactRow[] {
  const others = base.facts.filter(
    (fact) => fact.key !== ENTITY_KEY && fact.key !== SCHEDULE_M_KEY,
  );
  return [
    ...others,
    ...(entity === undefined ? [] : [row(ENTITY_KEY, entity)]),
    ...(answer === undefined ? [] : [row(SCHEDULE_M_KEY, answer)]),
    ...extra,
  ];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8858-schedule-m-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const line = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (id: string) =>
    (field(id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  return {
    result,
    info: result.filingInfo,
    files,
    line,
    isGap,
    missing: form?.missingInputs ?? [],
  };
}

const withEntity = (
  changes: Partial<ForeignDisregardedEntityFactValue>,
  answer: unknown = ferrisdaleScheduleM,
) => evaluate(factsWith({ ...ferrisdaleStudio, ...changes }, answer));

const withAnswer = (answer: unknown) => evaluate(factsWith(ferrisdaleStudio, answer));

const party: ForeignEntityParty = {
  nameAndAddress: "Ferrisdale Holdings Ltd., Toronto, Canada",
  usIdentifyingNumber: "98-0001234",
  countryOrganized: "Canada",
  functionalCurrency: "CAD",
};
const calendar2025 = { begin: "2025-01-01", end: "2025-12-31" };

const everyColumn = (amount: number): ForeignDisregardedEntityScheduleMValue => ({
  columns: Object.fromEntries(
    ["b", "c", "d", "e", "f"].map((column) => [column, { salesOfInventory: amount }]),
  ),
});

describe("who files (irs-8858-inst-2025::sec::who-must-file::b01; schedule-m-form::b01)", () => {
  it("an entity with transactions files the schedule", () => {
    const outcome = evaluate(base.facts);
    expect(outcome.files).toBe(true);
    expect(outcome.missing).toEqual([]);
  });

  it("no entity fact: the schedule does not file", () => {
    expect(evaluate(factsWith(undefined, ferrisdaleScheduleM)).files).toBe(false);
  });

  it("no answer yet: the schedule files, its lines are blank, and its key is missing", () => {
    const outcome = withAnswer(undefined);
    expect(outcome.files).toBe(true);
    expect(outcome.missing).toEqual([SCHEDULE_M_KEY]);
    expect(outcome.line("0.line.3_col_c")).toBeUndefined();
    expect(outcome.line("0.header.1_filer_name")).toBe("Catalyn Ferrisdale");
  });

  it("no transactions in the year: no schedule", () => {
    expect(withAnswer({ noTransactions: true }).files).toBe(false);
  });

  it("no transactions, yet amounts: the answer waits", () => {
    const outcome = withAnswer({ ...ferrisdaleScheduleM, noTransactions: true });
    expect(outcome.files).toBe(true);
    expect(outcome.missing).toEqual([SCHEDULE_M_KEY]);
    expect(outcome.line("0.line.3_col_c")).toBeUndefined();
  });

  it("the explicit decision wins over the facts", () => {
    const outcome = evaluate(base.facts, [...base.decisions, decision(MUST_FILE_KEY, false)]);
    expect(outcome.files).toBe(false);
  });

  it("filed by decision with no entity that needs it: every line is a gap, not blank", () => {
    const outcome = evaluate(factsWith(ferrisdaleStudio, { noTransactions: true }), [
      ...base.decisions,
      decision(MUST_FILE_KEY, true),
    ]);
    expect(outcome.files).toBe(true);
    expect(outcome.isGap("0.line.3_col_c")).toBe(true);
    expect(outcome.isGap("0.header.1_filer_name")).toBe(true);
  });

  it("Form 8858 decided off: no Schedule M either", () => {
    const outcome = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8858", false),
    ]);
    expect(outcome.files).toBe(false);
  });

  it("another person files the entity's Form 8858: no Schedule M", () => {
    expect(withEntity({ anotherPersonFiles: true }).files).toBe(false);
  });

  it("a category 5 filer (a partner of the tax owner) completes no Schedule M (who-must-file::b04)", () => {
    const outcome = withEntity({
      taxOwner: { kind: "partnership", party, accountingPeriod: calendar2025 },
    });
    expect(outcome.files).toBe(false);
  });

  it("a category 5 filer of Form 5471 does not complete it (who-must-file::b03)", () => {
    const outcome = withEntity({
      taxOwner: { kind: "cfc", party, accountingPeriod: calendar2025, form5471Category: 5 },
    });
    expect(outcome.files).toBe(false);
  });

  it("a category 4 filer of Form 5471 completes it (who-must-file::b01)", () => {
    const outcome = withEntity(
      { taxOwner: { kind: "cfc", party, accountingPeriod: calendar2025, form5471Category: 4 } },
      everyColumn(1398),
    );
    expect(outcome.files).toBe(true);
  });

  it("category 1 and 2 filers of Form 8865 both complete it (who-must-file::b03)", () => {
    for (const form8865Category of [1, 2] as const) {
      const outcome = withEntity(
        { taxOwner: { kind: "cfp", party, accountingPeriod: calendar2025, form8865Category } },
        { columns: { b: { salesOfInventory: 1398 } } },
      );
      expect(outcome.files).toBe(true);
    }
  });
});

describe("column headings (schedule-m-form::b02, b04)", () => {
  it("a U.S. tax owner checks its box, and the others stay blank", () => {
    const outcome = evaluate(base.facts);
    expect(outcome.line("0.header.column_set_us_tax_owner")).toBe(true);
    expect(outcome.line("0.header.column_set_controlled_foreign_corporation")).toBeUndefined();
    expect(outcome.line("0.header.column_set_controlled_foreign_partnership")).toBeUndefined();
  });

  it("a U.S. tax owner who files states nothing in column (b): such an answer waits", () => {
    const outcome = withAnswer({ columns: { b: { salesOfInventory: 1398 } } });
    expect(outcome.missing).toEqual([SCHEDULE_M_KEY]);
    expect(outcome.line("0.line.1_col_b")).toBeUndefined();
  });

  it("column (f) is shaded outside a CFC's set: such an answer waits", () => {
    const outcome = withAnswer({ columns: { f: { salesOfInventory: 1398 } } });
    expect(outcome.missing).toEqual([SCHEDULE_M_KEY]);
  });

  it("a CFC's set fills columns (b) to (f)", () => {
    const outcome = withEntity(
      { taxOwner: { kind: "cfc", party, accountingPeriod: calendar2025, form5471Category: 4 } },
      everyColumn(1398),
    );
    expect(outcome.line("0.header.column_set_controlled_foreign_corporation")).toBe(true);
    for (const column of ["b", "c", "d", "e", "f"]) {
      // 1,398 / 1.3973 = 1,000.50 -> 1,001.
      expect(outcome.line(`0.line.1_col_${column}`)).toBe(1001);
      expect(outcome.line(`0.line.10_col_${column}`)).toBe(1001);
    }
    expect(outcome.line("0.header.6_tax_owner_name")).toBe(party.nameAndAddress);
    expect(outcome.line("0.header.7_tax_owner_us_identifying_number")).toBe("98-0001234");
  });

  it("a CFP's set fills columns (b) to (e); a stated column (f) waits", () => {
    const owner = {
      taxOwner: {
        kind: "cfp" as const,
        party,
        accountingPeriod: calendar2025,
        form8865Category: 1 as const,
      },
    };
    const filled = withEntity(owner, {
      columns: { b: { salesOfInventory: 1398 }, e: { interestPaid: 2796 } },
    });
    expect(filled.line("0.header.column_set_controlled_foreign_partnership")).toBe(true);
    expect(filled.line("0.line.1_col_b")).toBe(1001);
    expect(filled.line("0.line.17_col_e")).toBe(2001);
    expect(filled.line("0.line.19_col_e")).toBe(2001);
    expect(withEntity(owner, everyColumn(1398)).missing).toEqual([SCHEDULE_M_KEY]);
  });
});

describe("answers that wait", () => {
  it("a negative amount waits", () => {
    expect(withAnswer({ columns: { c: { salesOfInventory: -5 } } }).missing).toEqual([
      SCHEDULE_M_KEY,
    ]);
  });

  it("a line the form does not have waits", () => {
    expect(withAnswer({ columns: { c: { travel: 5 } } }).missing).toEqual([SCHEDULE_M_KEY]);
  });

  it("an answer with no amount and no 'no transactions' waits", () => {
    expect(withAnswer({ columns: {} }).missing).toEqual([SCHEDULE_M_KEY]);
    expect(withAnswer("yes").missing).toEqual([SCHEDULE_M_KEY]);
  });
});

describe("translation (schedule-m-form::b01; 26 CFR 1.989(b)-1)", () => {
  it("the header names the currency and the H.10 business-day simple average, divide-by", () => {
    expect(evaluate(base.facts).line("0.header.8_functional_currency_exchange_rate")).toBe(
      "CAD 1.3973",
    );
  });

  it("a dollar entity prints USD at par and its amounts as stated", () => {
    const outcome = withEntity(
      { functionalCurrency: "USD", section987: undefined },
      { columns: { d: { interestReceived: 2499.6 } } },
    );
    expect(outcome.line("0.header.8_functional_currency_exchange_rate")).toBe("USD 1.0000");
    expect(outcome.line("0.line.7_col_d")).toBe(2500);
  });

  it("a fiscal-year accounting period covered by H.10 translates at that period's average rate", () => {
    const outcome = withEntity(
      {
        taxOwner: {
          kind: "cfc",
          party,
          accountingPeriod: { begin: "2024-07-01", end: "2025-06-30" },
          form5471Category: 4,
        },
      },
      { columns: { c: { salesOfInventory: 13951 } } },
    );
    expect(outcome.files).toBe(true);
    expect(outcome.line("0.header.8_functional_currency_exchange_rate")).toBe("CAD 1.3951");
    expect(outcome.line("0.line.1_col_c")).toBe(10000);
  });

  it("an accounting period outside H.10 coverage: the amounts are a gap", () => {
    const outcome = withEntity(
      {
        taxOwner: {
          kind: "cfc",
          party,
          accountingPeriod: { begin: "2026-01-01", end: "2026-12-31" },
          form5471Category: 4,
        },
      },
      { columns: { c: { salesOfInventory: 1398 } } },
    );
    expect(outcome.files).toBe(true);
    expect(outcome.isGap("0.line.1_col_c")).toBe(true);
    expect(outcome.isGap("0.header.8_functional_currency_exchange_rate")).toBe(true);
    expect(outcome.line("0.line.1_col_b")).toBeUndefined();
  });
});

describe("copies (irs-8858-inst-2025::sec::schedule-m-form::b01; face-page-1::b02)", () => {
  const second = makeForeignDisregardedEntityFactKey("tidewater-branch");
  const secondAnswer = makeForeignDisregardedEntityScheduleMFactKey("tidewater-branch");

  it("one copy per entity that needs it, in the order recorded", () => {
    const outcome = evaluate(
      factsWith(ferrisdaleStudio, ferrisdaleScheduleM, [
        row(second, { ...ferrisdaleStudio, unit: "branch", nameAndAddress: "Tidewater branch" }),
        row(secondAnswer, { columns: { c: { interestPaid: 1398 } } }),
      ]),
    );
    const copies = outcome.info.form8858ScheduleMCopies ?? [];
    expect(copies.map((copy) => copy.key)).toEqual([SCHEDULE_M_KEY, secondAnswer]);
    expect(form8858ScheduleMSpec.copies?.count(outcome.info)).toBe(2);
    expect(form8858ScheduleMSpec.copies?.select(outcome.info, 1)?.form8858ScheduleMCopyIndex).toBe(
      1,
    );
    expect(copies[1].columns?.c?.[17]).toBe(1001);
  });

  it("an entity with no transactions adds no copy", () => {
    const outcome = evaluate(
      factsWith(ferrisdaleStudio, ferrisdaleScheduleM, [
        row(second, { ...ferrisdaleStudio, unit: "branch" }),
        row(secondAnswer, { noTransactions: true }),
      ]),
    );
    expect(outcome.info.form8858ScheduleMCopies?.map((copy) => copy.key)).toEqual([SCHEDULE_M_KEY]);
  });

  it("formed and disposed of in the year: two Forms 8858, a Schedule M with each (8858-schedule-m-1)", () => {
    const outcome = withEntity({
      formedOrAcquiredThisYear: true,
      terminatedOrDisposedThisYear: true,
    });
    expect(outcome.info.form8858Copies?.length).toBe(2);
    const copies = outcome.info.form8858ScheduleMCopies ?? [];
    expect(copies.map((copy) => copy.key)).toEqual([SCHEDULE_M_KEY, SCHEDULE_M_KEY]);
    expect(copies[1].columns).toEqual(copies[0].columns);
    expect(form8858ScheduleMSpec.copies?.count(outcome.info)).toBe(2);
  });

  it("formed and disposed of, no answer yet: the answer's key is missing once", () => {
    const outcome = evaluate(
      factsWith(
        { ...ferrisdaleStudio, formedOrAcquiredThisYear: true, terminatedOrDisposedThisYear: true },
        undefined,
      ),
    );
    expect(outcome.info.form8858ScheduleMCopies?.length).toBe(2);
    expect(outcome.missing).toEqual([SCHEDULE_M_KEY]);
  });
});

describe("no second count: the schedule sends nothing to another form", () => {
  it("every line of every other form is the same without the Schedule M answer", () => {
    const withAnswerFacts = evaluate(base.facts).result;
    const without = evaluate(factsWith(ferrisdaleStudio, { noTransactions: true })).result;
    for (const [formId, form] of without.forms) {
      if (formId === FORM) continue;
      const other = withAnswerFacts.forms.get(formId)!;
      expect(other.mustFile).toEqual(form.mustFile);
      expect(other.fields.map((field) => field.result)).toEqual(
        form.fields.map((field) => field.result),
      );
    }
  });
});
