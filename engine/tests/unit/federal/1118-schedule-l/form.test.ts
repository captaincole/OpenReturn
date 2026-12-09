/*
 * Schedule L (Form 1118) on a whole return: who files, the answers it waits
 * for, the gaps, and that a return with none of its facts does not change.
 * The synthetic someryn scenario is the base.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import {
  FORM_1118_SCHEDULE_L_KEY,
  getForm1118ScheduleLFacts,
  makeForm1118ScheduleLFactKey,
  type Form1118ScheduleLValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { somerynScenario as base } from "../../../scenarios/synthetic/someryn/index.js";

const FORM = "form-1118-schedule-l";
const spec = getFormSpec(FORM);
let catalog: Catalog;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  return evaluateScenario({
    filing: { id: "schedule-l-1118-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
}

type Result = ReturnType<typeof evaluate>;
const files = (result: Result, formId: string) => {
  const form = result.forms.get(formId);
  return form?.mustFile.ok ? form.mustFile.value : undefined;
};
const resultOf = (result: Result, id: string) =>
  result.forms.get(FORM)?.fields.find((field) => field.fieldId === `${FORM}.${id}`)?.result;
const value = (result: Result, id: string) => {
  const found = resultOf(result, id);
  return found?.ok ? found.value : undefined;
};
const isUnsupported = (result: Result, id: string) => {
  const found = resultOf(result, id);
  return found !== undefined && !found.ok && "unsupported" in found && found.unsupported === true;
};

const ownFact = base.facts.find((fact) => fact.key === FORM_1118_SCHEDULE_L_KEY)!;
const SCHEDULE_L = ownFact.value as Form1118ScheduleLValue;
const withScheduleL = (changed: Form1118ScheduleLValue) =>
  base.facts.map((fact) =>
    fact.key === FORM_1118_SCHEDULE_L_KEY ? { ...fact, value: changed } : fact,
  );
const withoutScheduleL = base.facts.filter((fact) => fact.key !== FORM_1118_SCHEDULE_L_KEY);

describe("Schedule L (Form 1118) who files", () => {
  it("files when Form 1118 files and the fact reports a redetermination", () => {
    expect(files(evaluate(), FORM)).toBe(true);
  });

  it("1118-schedule-l-F1: files without Form 1118's decision when the fact reports a redetermination or contest", () => {
    const decisions = base.decisions.filter(
      (row) => row.decisionKey !== "decisions.scope.must_file_1118",
    );
    expect(files(evaluate(base.facts, decisions), FORM)).toBe(true);
  });

  it("files for contested taxes alone", () => {
    expect(files(evaluate(withScheduleL({ ...SCHEDULE_L, redeterminations: [] })), FORM)).toBe(
      true,
    );
  });

  it("does not file when the fact reports nothing for 2025", () => {
    const nothing = { ...SCHEDULE_L, redeterminations: [], contests: [] };
    expect(files(evaluate(withScheduleL(nothing)), FORM)).toBe(false);
  });

  it("an explicit decision false wins; an explicit true with no fact waits for the fact", () => {
    const off = [...base.decisions, decision("decisions.scope.must_file_1118_schedule_l", false)];
    expect(files(evaluate(base.facts, off), FORM)).toBe(false);
    const on = [...base.decisions, decision("decisions.scope.must_file_1118_schedule_l", true)];
    const run = evaluate(withoutScheduleL, on);
    expect(files(run, FORM)).toBe(true);
    expect(run.filingInfo?.missingInputs?.[FORM]).toEqual([FORM_1118_SCHEDULE_L_KEY]);
    expect(value(run, "0.header.a_separate_category")).toBeUndefined();
  });
});

describe("No Schedule L fact: nothing changes", () => {
  it("the schedule does not file, and Forms 1040 and 1118 keep every value", () => {
    const withFact = evaluate();
    const without = evaluate(withoutScheduleL);
    expect(files(without, FORM)).toBe(false);
    const lines = (result: Result, formId: string) =>
      result.forms
        .get(formId)!
        .fields.map((field) => [field.fieldId, field.result.ok ? field.result.value : null]);
    for (const formId of ["form-1040", "form-1118"]) {
      expect(lines(without, formId)).toEqual(lines(withFact, formId));
    }
  });
});

describe("the answers it waits for", () => {
  it("the scenario lists nothing", () => {
    expect(evaluate().filingInfo?.missingInputs?.[FORM]).toEqual([]);
  });

  it("lists the fact when a row has no rate, and the row's amounts wait", () => {
    const [first, ...rest] = SCHEDULE_L.redeterminations;
    const noRate = {
      ...SCHEDULE_L,
      redeterminations: [{ ...first!, originalExchangeRate: "" }, ...rest],
    };
    const run = evaluate(withScheduleL(noRate));
    expect(run.filingInfo?.missingInputs?.[FORM]).toEqual([FORM_1118_SCHEDULE_L_KEY]);
    expect(value(run, "0.part1.a1_col_10")).toBeUndefined();
    expect(value(run, "0.part1.a_subtotal_col_10")).toBeUndefined();
    expect(value(run, "0.part1.a1_col_2a")).toBe("Tremalking Freight UK Branch");
  });

  it("lists the fact when a relation back year has no earlier return, and Part III column 2 waits", () => {
    const missing = { ...SCHEDULE_L, earlierReturns: SCHEDULE_L.earlierReturns.slice(0, 1) };
    const run = evaluate(withScheduleL(missing));
    expect(run.filingInfo?.missingInputs?.[FORM]).toEqual([FORM_1118_SCHEDULE_L_KEY]);
    expect(value(run, "2.part3.row_2_col_2")).toBeUndefined();
    expect(value(run, "2.part3.row_1_col_2")).toBe(1_516_794);
  });

  it("lists the fact when a foreign corporation's deemed refund has no date", () => {
    const [singapore] = SCHEDULE_L.redeterminations.filter((row) => row.payorId === "TFSNCF01");
    const twoYear = { ...singapore!, date: undefined, twoYearRule: true };
    const changed = {
      ...SCHEDULE_L,
      redeterminations: SCHEDULE_L.redeterminations.map((row) =>
        row === singapore ? twoYear : row,
      ),
    };
    expect(evaluate(withScheduleL(changed)).filingInfo?.missingInputs?.[FORM]).toEqual([
      FORM_1118_SCHEDULE_L_KEY,
    ]);
  });

  it("lists the fact when a row does not say whose tax changed, and that year's Part III waits", () => {
    const unclassified = (drop: "whoseTax" | "change") => {
      const rows = SCHEDULE_L.redeterminations.map((row) => {
        if (row.payorId !== "TFCABR01") return row;
        const { [drop]: _dropped, ...rest } = row;
        return rest as typeof row;
      });
      return evaluate(withScheduleL({ ...SCHEDULE_L, redeterminations: rows }));
    };
    for (const run of [unclassified("whoseTax"), unclassified("change")]) {
      expect(run.filingInfo?.missingInputs?.[FORM]).toEqual([FORM_1118_SCHEDULE_L_KEY]);
      // 2023 is row 2: column 2 and the redetermined columns wait, not the earlier return's amounts.
      for (const column of [2, 4, 6, 8, 10, 12, 14]) {
        expect(isUnsupported(run, `2.part3.row_2_col_${column}`)).toBe(false);
        expect(value(run, `2.part3.row_2_col_${column}`)).toBeUndefined();
      }
      expect(value(run, "2.part3.row_2_col_5")).toBe(2_150_000);
      expect(value(run, "2.part3.row_1_col_2")).toBe(1_516_794);
    }
  });

  it("lists the filer fact when it is not on file", () => {
    const run = evaluate(base.facts.filter((fact) => fact.key !== "corporate_ftc.filer"));
    expect(run.filingInfo?.missingInputs?.[FORM]).toEqual(["corporate_ftc.filer"]);
  });
});

describe("the gaps", () => {
  it("Part III column 17 and Part IV columns 2 and 4 are the amended return: unsupported on each row", () => {
    const run = evaluate();
    for (const id of [
      "2.part3.row_1_col_17",
      "2.part3.row_2_col_17",
      "2.part4.row_1_col_2",
      "2.part4.row_2_col_4",
    ]) {
      expect(isUnsupported(run, id)).toBe(true);
    }
  });

  it("a year with a foreign corporation's change has its redetermined inclusions and deemed paid taxes unsupported", () => {
    const run = evaluate();
    for (const column of [4, 6, 8, 10, 12, 14]) {
      expect(isUnsupported(run, `2.part3.row_2_col_${column}`)).toBe(true);
    }
    expect(value(run, "2.part3.row_2_col_5")).toBe(2_150_000);
    expect(value(run, "2.part3.row_1_col_4")).toBe(2_400_000);
    expect(value(run, "2.part3.row_1_col_14")).toBeUndefined();
  });

  it("a fourth payor of 2024 in Part I makes row (3) and the subtotal unsupported", () => {
    const [uk] = SCHEDULE_L.redeterminations;
    const extra = { ...uk!, payorName: "Tremalking Freight Ireland Branch", payorId: "TFEIBR01" };
    const run = evaluate(
      withScheduleL({ ...SCHEDULE_L, redeterminations: [extra, ...SCHEDULE_L.redeterminations] }),
    );
    expect(value(run, "0.part1.a2_col_2a")).toBe("Tremalking Freight UK Branch");
    expect(isUnsupported(run, "0.part1.a3_col_10")).toBe(true);
    expect(isUnsupported(run, "0.part1.a_subtotal_col_12")).toBe(true);
    expect(value(run, "0.part1.b1_col_10")).toBe(64_185);
  });
});

describe("the header", () => {
  it("a fiscal-year filer prints its dates and no calendar year; line c names a treaty country", () => {
    const facts = base.facts.map((fact) =>
      fact.key === "corporate_ftc.filer"
        ? {
            ...fact,
            value: {
              ...(fact.value as object),
              fiscalYear: { beginning: "2025-07-01", ending: "2026-06-30" },
            },
          }
        : fact.key === FORM_1118_SCHEDULE_L_KEY
          ? { ...fact, value: { ...SCHEDULE_L, code: "RBT GEN", country: "GM" } }
          : fact,
    );
    const run = evaluate(facts);
    expect(value(run, "0.header.calendar_year")).toBeUndefined();
    expect(value(run, "0.header.tax_year_beginning")).toBe("07/01");
    expect(value(run, "0.header.tax_year_ending_year")).toBe("26");
    expect(value(run, "0.header.c_treaty_country_code")).toBe("GM");
    expect(value(run, "0.header.b_sanctioned_country_code")).toBeUndefined();
  });

  it("binds every field of the catalog", () => {
    const form = evaluate().forms.get(FORM)!;
    expect(catalog.getFields(FORM)).toHaveLength(317);
    expect(form.fields).toHaveLength(317);
    const unbound = form.fields.filter(
      (field) =>
        !field.result.ok &&
        "reason" in field.result &&
        String(field.result.reason).startsWith("No binding registered"),
    );
    expect(unbound.map((field) => field.fieldId)).toEqual([]);
  });
});

describe("law-audit Class 1 fixes on Schedule L (whole return)", () => {
  it("1118-schedule-l-F2: recognizes keyed corporate_ftc.schedule_l.<slug> facts and guards multi-category filings", () => {
    const keyed = { ...ownFact, key: makeForm1118ScheduleLFactKey("gen") };
    const singleRun = evaluate([...withoutScheduleL, keyed]);
    expect(files(singleRun, FORM)).toBe(true);
    expect(value(singleRun, "0.header.a_separate_category")).toBe("GEN");
    expect(isUnsupported(singleRun, "0.part1.a1_col_10")).toBe(false);

    // Same key recorded twice deduplicates per key (.at(-1) in getForm1118ScheduleLFacts; newest-first in evaluateScenario)
    const oldFact = { ...ownFact, id: "f-old", value: { ...SCHEDULE_L, code: "PAS" as const } };
    expect(getForm1118ScheduleLFacts([oldFact, ownFact])).toEqual([
      { key: FORM_1118_SCHEDULE_L_KEY, value: SCHEDULE_L },
    ]);
    const updatedRun = evaluate([...withoutScheduleL, ownFact, oldFact]);
    expect(value(updatedRun, "0.header.a_separate_category")).toBe("GEN");
    expect(isUnsupported(updatedRun, "0.part1.a1_col_10")).toBe(false);

    // Two distinct categories with reportable items -> files and emits unsupported guard
    const secondCategory = {
      ...ownFact,
      id: "f-951a",
      key: makeForm1118ScheduleLFactKey("951a"),
      value: { ...SCHEDULE_L, code: "951A" as const },
    };
    const multiRun = evaluate([...withoutScheduleL, keyed, secondCategory]);
    expect(files(multiRun, FORM)).toBe(true);
    expect(value(multiRun, "0.header.name_of_corporation")).toBe("Tremalking Freight Lines Inc");
    expect(isUnsupported(multiRun, "0.header.a_separate_category")).toBe(true);
    expect(isUnsupported(multiRun, "0.part1.a1_col_10")).toBe(true);
    expect(isUnsupported(multiRun, "2.part4.row_1_col_3")).toBe(true);
  });

  it("1118-schedule-l-F3: Part IV prints extra affected years and guards >2 combined years", () => {
    const withAffected: Form1118ScheduleLValue = {
      ...SCHEDULE_L,
      redeterminations: SCHEDULE_L.redeterminations.filter(
        (row) => row.relationBackYearEnd === "12/31/2023",
      ),
      earlierReturns: [
        SCHEDULE_L.earlierReturns.find((entry) => entry.relationBackYearEnd === "12/31/2023")!,
        {
          relationBackYearEnd: "12/31/2024",
          directTaxes: 0,
          creditClaimed: 0,
          usTaxLiability: 250_000,
        },
      ],
    };
    const run = evaluate(withScheduleL(withAffected));
    expect(value(run, "2.part3.row_1_col_1")).toBe("12/31/2023");
    expect(value(run, "2.part3.row_2_col_1")).toBeUndefined();
    expect(value(run, "2.part4.row_1_col_1")).toBe("12/31/2024");
    expect(value(run, "2.part4.row_1_col_3")).toBe(250_000);
    expect(value(run, "2.part4.row_2_col_1")).toBe("12/31/2023");

    // 2 relation back years + 1 other affected year -> Part IV row 2 is an expansion gap
    const run3 = evaluate(
      withScheduleL({
        ...SCHEDULE_L,
        otherAffectedYears: [{ yearEnd: "12/31/2022", usTaxLiability: 120_000 }],
      }),
    );
    expect(value(run3, "2.part3.row_2_col_1")).toBe("12/31/2023");
    expect(isUnsupported(run3, "2.part3.row_2_col_1")).toBe(false);
    expect(isUnsupported(run3, "2.part4.row_2_col_1")).toBe(true);
    expect(isUnsupported(run3, "2.part4.row_2_col_3")).toBe(true);
  });

  it("1118-schedule-l-F4: fiscal-year Part V contest filtering applies to must-file and printed rows", () => {
    const fiscalFiler = (facts: TaxFactRow[]) =>
      facts.map((fact) =>
        fact.key === "corporate_ftc.filer"
          ? {
              ...fact,
              value: {
                ...(fact.value as object),
                fiscalYear: { beginning: "2025-07-01", ending: "2026-06-30" },
              },
            }
          : fact,
      );
    const priorFiscalContest = {
      relationBackYearEnd: "06/30/2025",
      payorName: "Prior Fiscal Payor",
      referenceId: "202506GM0001",
      country: "GM",
      provisionalCredit: 50_000,
      resolved: false,
    };
    const runKeep = evaluate(
      fiscalFiler(
        withScheduleL({ ...SCHEDULE_L, redeterminations: [], contests: [priorFiscalContest] }),
      ),
    );
    expect(files(runKeep, FORM)).toBe(true);
    expect(value(runKeep, "3.part5.row_1_col_5")).toBe(50_000);

    const resolvedInPriorFiscal = {
      ...priorFiscalContest,
      relationBackYearEnd: "06/30/2024",
      resolved: true,
      dateResolved: "04/15/2025",
    };
    const runDrop = evaluate(
      fiscalFiler(
        withScheduleL({ ...SCHEDULE_L, redeterminations: [], contests: [resolvedInPriorFiscal] }),
      ),
    );
    expect(files(runDrop, FORM)).toBe(false);
  });

  it("1118-schedule-l-F5: requires exact year-end date match in earlierReturns (short tax years)", () => {
    const shortYearMismatch: Form1118ScheduleLValue = {
      ...SCHEDULE_L,
      redeterminations: SCHEDULE_L.redeterminations.filter(
        (row) => row.relationBackYearEnd === "12/31/2023",
      ),
      earlierReturns: [
        {
          relationBackYearEnd: "06/30/2023",
          directTaxes: 10_000,
          creditClaimed: 5_000,
          usTaxLiability: 100_000,
        },
      ],
    };
    const run = evaluate(withScheduleL(shortYearMismatch));
    expect(run.filingInfo?.missingInputs?.[FORM]).toEqual([FORM_1118_SCHEDULE_L_KEY]);
    expect(value(run, "2.part3.row_1_col_2")).toBeUndefined();
  });
});
