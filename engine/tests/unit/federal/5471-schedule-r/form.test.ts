/*
 * Schedule R (Form 5471) on a whole return: who files, the answers it waits
 * for, the pages, the gaps, and the rest of the return unchanged. The
 * synthetic pelivar scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignCorporationDistributionsFactKey,
  makeForeignCorporationFactKey,
  type ForeignCorporationDistribution,
  type ForeignCorporationDistributionsFactValue,
  type ForeignCorporationFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { scheduleREarningsAndProfitsDistributed } from "../../../../src/federal/5471-schedule-r/distributions.js";
import type { Form5471ScheduleRFilingInfo } from "../../../../src/federal/5471-schedule-r/filingInfo.js";
import { form5471ScheduleRSpec } from "../../../../src/federal/5471-schedule-r/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { pelivarScenario as base } from "../../../scenarios/synthetic/pelivar/index.js";

const FORM = "form-5471-schedule-r";
const SLUG = "zeewind-instrumenten";
const CORPORATION = makeForeignCorporationFactKey(SLUG);
const DISTRIBUTIONS = makeForeignCorporationDistributionsFactKey(SLUG);
const zeewind = base.facts.find((fact) => fact.key === CORPORATION)!
  .value as ForeignCorporationFactValue;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "foreign",
  key,
  value,
});

/* The base facts with the corporation changed and the Schedule R fact replaced (null drops it). */
function factsWith(
  corporation: Partial<ForeignCorporationFactValue>,
  distributions: ForeignCorporationDistributionsFactValue | null | undefined,
  extra: TaxFactRow[] = [],
) {
  const kept = base.facts
    .filter((fact) => fact.key !== DISTRIBUTIONS || distributions === undefined)
    .map((fact) =>
      fact.key === CORPORATION ? { ...fact, value: { ...zeewind, ...corporation } } : fact,
    );
  const added = distributions ? [row(DISTRIBUTIONS, distributions)] : [];
  return [...kept, ...added, ...extra];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-5471-schedule-r-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (id: string, formId = FORM) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = FORM) => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (id: string) =>
    (field(id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    missing: form?.missingInputs ?? [],
    value,
    isGap,
    info: result.filingInfo as Form5471ScheduleRFilingInfo,
  };
}

const cash = (date: string, amount: number): ForeignCorporationDistribution => ({
  date,
  money: amount,
  parts: [{ treatment: "ptep_section_959a", amount }],
});

describe("who files", () => {
  it("a Category 4 and 5a filer files it, with no missing answer", () => {
    const run = evaluate(base.facts);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("a Category 5a filer alone files it", () => {
    expect(evaluate(factsWith({ categories: ["5a"] }, undefined)).files).toBe(true);
  });

  it("no other category files it (the chart, irs-5471-inst-2025::sec::schedule-a::b01)", () => {
    for (const category of ["1a", "3", "5b", "5c"] as const) {
      expect(evaluate(factsWith({ categories: [category] }, undefined)).files).toBe(false);
    }
  });

  it("a dormant corporation's summary filing does not (::dormant-foreign-corporations::b01)", () => {
    expect(evaluate(factsWith({ dormantSummaryFiling: true }, undefined)).files).toBe(false);
  });

  it("no Schedule R when the Form 5471 decision says no", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_5471", false)];
    expect(evaluate(base.facts, decisions).files).toBe(false);
  });

  it("the explicit decision wins", () => {
    const no = [...base.decisions, decision("decisions.scope.must_file_5471_schedule_r", false)];
    expect(evaluate(base.facts, no).files).toBe(false);
    const yes = [...base.decisions, decision("decisions.scope.must_file_5471_schedule_r", true)];
    const facts = base.facts.filter((fact) => fact.category !== "foreign");
    const run = evaluate(facts, yes);
    expect(run.files).toBe(true);
    expect(run.value("0.header.filer_name")).toBeUndefined();
  });
});

describe("the answers it waits for", () => {
  it("lists the Schedule R fact and leaves the rows blank; the header still prints", () => {
    const run = evaluate(factsWith({}, null));
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([DISTRIBUTIONS]);
    expect(run.value("0.line.1_col_c")).toBeUndefined();
    expect(run.value("0.header.foreign_corporation_name")).toBe("Zeewind Instrumenten B.V.");
  });

  it("files one zero row with no distribution (irs-5471-inst-2025::sec::who-must-file::b01)", () => {
    const run = evaluate(factsWith({}, { distributions: [] }));
    expect(run.missing).toEqual([]);
    expect(run.value("0.line.1_col_a")).toBeUndefined();
    expect(run.value("0.line.1_col_c")).toBe(0);
    expect(run.value("0.line.1_col_d")).toBe(0);
    expect(run.value("0.line.2_col_c")).toBeUndefined();
  });
});

describe("the header (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b01)", () => {
  it("names the filer and the corporation from the Form 5471 fact", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.header.filer_name")).toBe("Pelivar Ashgrove");
    expect(run.value("0.header.filer_identifying_number")).toBe("400-00-5472");
    expect(run.value("0.header.reference_id_number")).toBe("ZEEWIND2021");
    expect(run.value("0.header.foreign_corporation_ein")).toBeUndefined();
  });

  it("prints the EIN when the corporation has one", () => {
    const run = evaluate(factsWith({ ein: "98-0005472" }, undefined));
    expect(run.value("0.header.foreign_corporation_ein")).toBe("98-0005472");
  });
});

describe("the gaps", () => {
  it("a noncash distribution needs the attached statement: column (a) is a gap, the amounts print", () => {
    const run = evaluate(
      factsWith(
        {},
        {
          distributions: [
            {
              date: "2025-05-01",
              money: 0,
              property: [{ description: "Patent", fairMarketValue: 40000, taxBasis: 5000 }],
              liabilities: 4000,
              parts: [{ treatment: "dividend_section_301c1", amount: 36000 }],
            },
          ],
        },
      ),
    );
    expect(run.isGap("0.line.1_col_a")).toBe(true);
    expect(run.value("0.line.1_col_b")).toBe("05-01-2025");
    expect(run.value("0.line.1_col_c")).toBe(36000);
    expect(run.value("0.line.1_col_d")).toBe(36000);
  });

  it("a noncash distribution floored to 0 by liabilities with empty parts prints its date and 0 amounts and still flags column (a) with the noncash gap", () => {
    const run = evaluate(
      factsWith(
        {},
        {
          distributions: [
            {
              date: "2025-05-01",
              money: 0,
              property: [{ description: "Equipment", fairMarketValue: 100000, taxBasis: 40000 }],
              liabilities: 120000,
              parts: [],
            },
          ],
        },
      ),
    );
    expect(run.isGap("0.line.1_col_a")).toBe(true);
    expect(run.value("0.line.1_col_b")).toBe("05-01-2025");
    expect(run.value("0.line.1_col_c")).toBe(0);
    expect(run.value("0.line.1_col_d")).toBe(0);
  });

  it("parts that do not add up make columns (c) and (d) a gap", () => {
    const wrong = { ...cash("2025-05-01", 100), money: 150 };
    const run = evaluate(factsWith({}, { distributions: [wrong] }));
    expect(run.isGap("0.line.1_col_c")).toBe(true);
    expect(run.isGap("0.line.1_col_d")).toBe(true);
    expect(run.value("0.line.1_col_a")).toBe(
      "Nontaxable cash distribution of PTEP under section 959(a)",
    );
  });

  it("a distribution with no parts prints its date, and columns (a), (c) and (d) are gaps", () => {
    const unsplit: ForeignCorporationDistribution = { date: "2025-06-30", money: 50000, parts: [] };
    const run = evaluate(factsWith({}, { distributions: [unsplit] }));
    expect(run.value("0.line.1_col_b")).toBe("06-30-2025");
    expect(run.isGap("0.line.1_col_a")).toBe(true);
    expect(run.isGap("0.line.1_col_c")).toBe(true);
    expect(run.isGap("0.line.1_col_d")).toBe(true);
    const link = scheduleREarningsAndProfitsDistributed({ distributions: [unsplit] });
    expect((link as { unsupported?: boolean }).unsupported).toBe(true);
  });
});

describe("pages and copies", () => {
  it("prints 30 rows on two pages of the same corporation (::specific-instructions::b01)", () => {
    const distributions = Array.from({ length: 30 }, (_, index) =>
      cash(`2025-01-${String(index + 1).padStart(2, "0")}`, 1000 + index),
    );
    const run = evaluate(factsWith({}, { distributions }));
    const pages = run.info.form5471ScheduleR?.pages ?? [];
    expect(pages.map((page) => page.rows?.length)).toEqual([24, 6]);
    expect(form5471ScheduleRSpec.copies?.count(run.info)).toBe(2);
    const second = form5471ScheduleRSpec.copies?.select(run.info, 1);
    expect(second?.form5471ScheduleRPageIndex).toBe(1);
    expect(pages[1]?.rows?.[0]?.amount).toBe(1024);
    expect(run.value("0.line.24_col_c")).toBe(1023);
  });

  it("prints one Schedule R per corporation whose Form 5471 completes it", () => {
    const other = row(makeForeignCorporationFactKey("noordzee-sensors"), {
      ...zeewind,
      name: "Noordzee Sensors B.V.",
      referenceId: "NOORDZEE2022",
    });
    const run = evaluate([...base.facts, other]);
    const pages = run.info.form5471ScheduleR?.pages ?? [];
    expect(pages.map((page) => page.corporation.fact.name)).toEqual([
      "Zeewind Instrumenten B.V.",
      "Noordzee Sensors B.V.",
    ]);
    expect(run.missing).toEqual([makeForeignCorporationDistributionsFactKey("noordzee-sensors")]);
  });

  it("counts one copy with no corporation", () => {
    expect(form5471ScheduleRSpec.copies?.count(undefined)).toBe(1);
  });
});

describe("no facts, nothing changes", () => {
  it("with no foreign corporation, it does not file", () => {
    const facts = base.facts.filter((fact) => fact.category !== "foreign");
    const run = evaluate(facts);
    expect(run.files).toBe(false);
    expect(run.info.form5471ScheduleR).toBeUndefined();
  });

  it("the Schedule R fact sends no amount to Schedule 1 or Form 1040", () => {
    const withIt = evaluate(base.facts);
    const without = evaluate(factsWith({}, null));
    for (const [formId, id] of [
      ["schedule-1", "0.line.8z"],
      ["schedule-1", "0.line.10"],
      ["form-1040", "line.3b"],
      ["form-1040", "line.9"],
      ["form-1040", "line.24"],
    ] as const) {
      expect(withIt.value(id, formId)).toEqual(without.value(id, formId));
    }
  });
});

describe("the link to Schedule J (irs-5471-inst-2025::sec::line-9-3::b01)", () => {
  it("totals column (d) of the scenario: the amount Schedule J line 9 column (f) reports", () => {
    const fact = base.facts.find((each) => each.key === DISTRIBUTIONS)!;
    expect(
      scheduleREarningsAndProfitsDistributed(
        fact.value as ForeignCorporationDistributionsFactValue,
      ),
    ).toBe(255000);
    expect(scheduleREarningsAndProfitsDistributed(undefined)).toBeUndefined();
  });
});
