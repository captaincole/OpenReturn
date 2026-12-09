/*
 * Schedule A (Form 8992) on a whole return: who files it, the answers it waits
 * for, the header, the continuation sheets, and that it changes nothing else
 * on the return. The synthetic selucia scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isCfcTestedItemFactKey,
  makeCfcTestedItemFactKey,
  type CfcTestedItemValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { FEDERAL_FORMS } from "../../../../src/federal/index.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { catalog } from "../../../../src/registry.js";
import { seluciaScenario as base } from "../../../scenarios/synthetic/selucia/index.js";

const FORM = "form-8992-schedule-a";
const MUST_FILE = "decisions.scope.must_file_8992_schedule_a";
const FORM_8992 = "decisions.scope.must_file_8992";
const TOTAL_E = `${FORM}.0.line.total_col_e`;
const TOTAL_L = `${FORM}.0.line.total_col_l`;

const isCfc = (fact: TaxFactRow) => isCfcTestedItemFactKey(fact.key);
const ownFacts = base.facts.filter((fact) => !isCfc(fact));
const template = base.facts.find(isCfc)!;
/* selucia's answers without Form 8992's decision. */
const no8992 = base.decisions.filter((row) => row.decisionKey !== FORM_8992);

const cfcFact = (slug: string, value: Partial<CfcTestedItemValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeCfcTestedItemFactKey(slug),
  value: { ...(template.value as CfcTestedItemValue), ...value },
});

const decision = (key: string, value: unknown): AIDecisionRow => ({
  ...base.decisions[0],
  id: `d-${key}`,
  decisionKey: key,
  decision: value,
});

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8992-schedule-a-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const mustFile = result.forms.get(FORM)?.mustFile;
  const files = mustFile?.ok === true && mustFile.value === true;
  const field = (fieldId: string) =>
    result.forms.get(FORM)?.fields.find((each) => each.fieldId === fieldId)?.result;
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const missing = result.filingInfo.missingInputs?.[FORM] ?? [];
  return { result, files, field, value, missing };
}

/* Every field of every form but this one, as text, to compare two returns. */
function otherForms(run: ReturnType<typeof evaluate>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [formId, form] of run.result.forms) {
    if (formId === FORM) continue;
    out[`${formId}.mustFile`] = JSON.stringify(form.mustFile);
    for (const each of form.fields) out[each.fieldId] = JSON.stringify(each.result);
  }
  return out;
}

describe("who files (irs-8992-inst-2025::sec::general-instructions::b01, ::schedule-a::b01)", () => {
  it("selucia: her stated CFCs file it", () => {
    const run = evaluate();
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.value(TOTAL_E)).toBe(1743425);
    expect(run.value(TOTAL_L)).toBe(1000124);
  });

  it("no CFC and no decision: it does not file", () => {
    expect(evaluate(ownFacts, no8992).files).toBe(false);
  });

  it("its own decision of false keeps it off the return", () => {
    expect(evaluate(base.facts, [...base.decisions, decision(MUST_FILE, false)]).files).toBe(false);
  });

  it("Form 8992 decided off: the CFC facts alone do not file it", () => {
    expect(evaluate(base.facts, [...no8992, decision(FORM_8992, false)]).files).toBe(false);
  });

  it("CFCs with no Form 8992 decision: Form 8992 files from the same facts, nothing waits", () => {
    const run = evaluate(base.facts, no8992);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
    expect(pendingInputs(run.result).pendingDecisions).not.toContain(FORM_8992);
    expect(run.value(TOTAL_E)).toBe(1743425);
    const form8992 = run.result.forms.get("form-8992")?.mustFile;
    expect(form8992?.ok === true && form8992.value === true).toBe(true);
  });

  it("its own decision with Form 8992 decided off: every line is unsupported (part-i::b01)", () => {
    const decisions = [...no8992, decision(FORM_8992, false), decision(MUST_FILE, true)];
    const run = evaluate(base.facts, decisions);
    expect(run.files).toBe(true);
    expect(run.field(TOTAL_E)).toMatchObject({ unsupported: true });
  });

  it("selucia: Form 8992 is on the return with Schedule A", () => {
    const form8992 = evaluate().result.forms.get("form-8992")?.mustFile;
    expect(form8992?.ok === true && form8992.value === true).toBe(true);
  });

  it("Form 8992's decision files it: the header prints, no rows", () => {
    const run = evaluate(ownFacts);
    expect(run.files).toBe(true);
    expect(run.value(`${FORM}.0.header.name_us_shareholder`)).toBe("Selucia Marrowind");
    expect(run.value(`${FORM}.0.line.row_1_col_a`)).toBeUndefined();
    expect(run.value(TOTAL_E)).toBeUndefined();
  });
});

describe("answers it waits for (rows.ts)", () => {
  it.each([
    ["the refused reference ID FOREIGNUS", { referenceId: "foreignus" }],
    ["an EIN that is not nine digits", { ein: "12-345" }],
    [
      "QBAI on a tested loss CFC (schedule-a::b04)",
      { testedIncomeOrLoss: -10, proRataShare: 10, proRataShareOfQbai: 5 },
    ],
    ["a tested loss QBAI amount on a tested income CFC", { proRataShareOfTestedLossQbai: 5 }],
    ["a pro rata share above the CFC's amount", { testedIncomeOrLoss: 100, proRataShare: 101 }],
    ["no pro rata share", { proRataShare: undefined }],
    ["the spouse's stock on a return that is not joint", { owner: "spouse" as const }],
  ])("%s: the CFC is asked again and every line is blank", (_, change) => {
    const broken = cfcFact("broken", { ein: undefined, referenceId: "REF-X", ...change });
    const decisions =
      "owner" in change
        ? [
            ...base.decisions.filter((row) => row.decisionKey !== "decisions.scope.filing_status"),
            decision("decisions.scope.filing_status", "single"),
          ]
        : base.decisions;
    const run = evaluate([...base.facts, broken], decisions);
    expect(run.missing).toEqual([broken.key]);
    expect(pendingInputs(run.result).pendingFacts).toContain(broken.key);
    expect(run.value(TOTAL_E)).toBeUndefined();
  });

  it("a break-even CFC (line 6 = 0) with tested loss QBAI is complete, prints column (h), and does not stall GILTI (26 CFR 1.951A-2(b)(2))", () => {
    const incomeCfc = cfcFact("income-only", {
      testedIncomeOrLoss: 100000,
      proRataShare: 100000,
      proRataShareOfQbai: undefined,
      proRataShareOfTestedLossQbai: undefined,
      proRataShareOfTestedInterestIncome: undefined,
      proRataShareOfTestedInterestExpense: undefined,
    });
    const breakEvenCfc = cfcFact("break-even", {
      testedIncomeOrLoss: 0,
      proRataShare: undefined,
      proRataShareOfQbai: undefined,
      proRataShareOfTestedLossQbai: 10000,
      proRataShareOfTestedInterestIncome: undefined,
      proRataShareOfTestedInterestExpense: undefined,
    });
    const run = evaluate([...ownFacts, incomeCfc, breakEvenCfc]);
    expect(run.missing).toEqual([]);
    expect(run.value(`${FORM}.0.line.row_2_col_c`)).toBeUndefined();
    expect(run.value(`${FORM}.0.line.row_2_col_d`)).toBeUndefined();
    expect(run.value(`${FORM}.0.line.row_2_col_e`)).toBeUndefined();
    expect(run.value(`${FORM}.0.line.row_2_col_f`)).toBeUndefined();
    expect(run.value(`${FORM}.0.line.row_2_col_h`)).toBe(10000);
    expect(run.value(`${FORM}.0.line.total_col_h`)).toBe(10000);
    const line8o = run.result.forms
      .get("schedule-1")
      ?.fields.find((each) => each.fieldId === "schedule-1.0.line.8o")?.result;
    expect(line8o).toMatchObject({ ok: true, value: 100000 });
  });
});

describe("the header (item-a-identifying-number::b01, item-b-identifying-number::b01)", () => {
  it("the spouse's stock: the spouse is the U.S. shareholder, with the spouse's SSN in item B", () => {
    const facts = [
      ...ownFacts,
      ...base.facts.filter(isCfc).map((fact) => ({
        ...fact,
        value: { ...(fact.value as CfcTestedItemValue), owner: "spouse" },
      })),
    ];
    const run = evaluate(facts);
    expect(run.value(`${FORM}.0.header.name_person_filing`)).toBe(
      "Selucia Marrowind & Davram Marrowind",
    );
    expect(run.value(`${FORM}.0.header.a_identifying_number`)).toBe("400008992");
    expect(run.value(`${FORM}.0.header.name_us_shareholder`)).toBe("Davram Marrowind");
    expect(run.value(`${FORM}.0.header.b_identifying_number`)).toBe("400008993");
  });

  it("both spouses own CFCs: two U.S. shareholders, every line unsupported", () => {
    const run = evaluate([...base.facts, cfcFact("davram-own", { owner: "spouse" })]);
    expect(run.field(TOTAL_E)).toMatchObject({ unsupported: true });
    expect(run.field(`${FORM}.0.line.row_1_col_a`)).toMatchObject({ unsupported: true });
  });
});

describe("continuation sheets: ten CFCs on each (schedule-a::b02)", () => {
  const spec = FEDERAL_FORMS.find((candidate) => candidate.formId === FORM)!;

  it("selucia's twelve CFCs fit page 1 and one continuation sheet", () => {
    expect(spec.copies?.count(evaluate().result.filingInfo)).toBe(1);
  });

  it("twenty-five CFCs: a second sheet holds CFCs 21 to 25 and its own totals", () => {
    const extra = Array.from({ length: 13 }, (_, index) =>
      cfcFact(`extra-${index + 1}`, { name: `Extra ${index + 1} Ltd`, priorNames: undefined }),
    );
    const run = evaluate([...base.facts, ...extra]);
    expect(spec.copies?.count(run.result.filingInfo)).toBe(2);
    const copy = (index: number) => {
      const info = spec.copies!.select(run.result.filingInfo, index);
      const form = evaluateForm(FORM, { ...run.result.ctx, filingInfo: info }, catalog);
      return (id: string) => {
        const found = form.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
        return found?.ok ? found.value : undefined;
      };
    };
    const extraC = (template.value as CfcTestedItemValue).testedIncomeOrLoss!;
    expect(copy(0)("1.line.row_1_col_a")).toBe("Vantage Retail GmbH");
    expect(copy(1)("1.line.row_1_col_a")).toBe("Extra 9 Ltd");
    expect(copy(1)("1.line.row_5_col_a")).toBe("Extra 13 Ltd");
    expect(copy(1)("1.line.row_6_col_a")).toBeUndefined();
    expect(copy(1)("1.line.total_col_c")).toBe(5 * extraC);
    expect(run.value(`${FORM}.0.line.total_col_c`)).toBe(2484750 + 13 * extraC);
  });
});

describe("it sends nothing to Form 1040 itself (Form 8992 carries the inclusion)", () => {
  it("Form 8992 decided off: every other form is the same with and without the CFCs", () => {
    const off = [...no8992, decision(FORM_8992, false)];
    const withCfcs = evaluate(base.facts, off);
    const without = evaluate(ownFacts, off);
    expect(withCfcs.files).toBe(false);
    expect(otherForms(withCfcs)).toEqual(otherForms(without));
  });

  it("Schedule 1 line 8o is Form 8992 line 5, which equals column (l)'s total", () => {
    const run = evaluate();
    const line8o = run.result.forms
      .get("schedule-1")
      ?.fields.find((each) => each.fieldId === "schedule-1.0.line.8o")?.result;
    expect(line8o).toMatchObject({ ok: true, value: run.value(TOTAL_L) });
  });
});
