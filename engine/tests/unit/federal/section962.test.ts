/*
 * A section 962 election (federal/section962.ts) and its tax on Form 1040 line
 * 16 (federal/section962Tax.ts): the inclusions and section 78 amounts, less
 * the section 250 deduction, at 21%, less the Form 1118 credit
 * (cfr-26-2025::sec::s1.962-1::b-1-i, ::b-2-i; irs-1040-inst-2025::sec::line-16::b01).
 * The inclusions leave Schedule 1 lines 8n and 8o (::line-8o::b01).
 */

import { describe, expect, it } from "vitest";
import type { AIDecisionRow } from "../../../src/facts/rows.js";
import { hasSection962Election } from "../../../src/federal/section962.js";
import {
  section962Figures,
  section962Tax,
  type Section962Info,
} from "../../../src/federal/section962Tax.js";
import { evaluateScenario } from "../../../src/index.js";
import { unsupported } from "../../../src/types.js";
import { decisionRow } from "../../helpers/fixtureBuilders.js";
import { aeldraScenario } from "../../scenarios/synthetic/aeldra/index.js";
import { branletScenario } from "../../scenarios/synthetic/branlet/index.js";
import { moridinScenario } from "../../scenarios/synthetic/moridin/index.js";
import { tamraScenario } from "../../scenarios/synthetic/tamra/index.js";
import type { Scenario } from "../../types.js";

const FORM_1118 = "decisions.scope.must_file_1118";
const FORM_8993 = "decisions.scope.must_file_8993";

const resolution = (value: boolean) => ({ decisionKey: "test", value, derivation: undefined });

const GROSS_UP = "0.sched_a.total_col_3b";
const CREDIT = "2.sched_b_part3.10_total_foreign_tax_credit";

interface Stated {
  subpartF?: number;
  gilti?: number;
  grossUps?: number[];
  credit?: number;
  line24?: number;
  line29?: number;
}

/* A return's slots with each form filed when its amounts are given. */
function infoOf(stated: Stated): Section962Info {
  const copies =
    stated.subpartF === undefined
      ? []
      : [
          {
            key: "foreign_corporation.cfc",
            slug: "cfc",
            fact: {
              owner: "taxpayer",
              shareholderIncome: { otherSubpartFIncome: stated.subpartF },
            },
            required: { scheduleI: true },
            needs: [],
          },
        ];
  const with1118 = stated.grossUps !== undefined || stated.credit !== undefined;
  const with8993 = stated.line29 !== undefined;
  return {
    filingStatus: "single",
    mustFile: {
      "form-1118": resolution(with1118),
      "form-8993": resolution(with8993),
      "form-8992": resolution(stated.gilti !== undefined),
    },
    form5471: { copies, withoutCopy: [] },
    form8992Figures:
      stated.gilti === undefined
        ? undefined
        : { shareholder: "taxpayer", lines: { partI: {}, partII: { line5: stated.gilti } } },
    form1118: with1118
      ? {
          copies: (stated.grossUps ?? []).map((amount) => ({ cells: { [GROSS_UP]: amount } })),
          summaryCells: { [CREDIT]: stated.credit },
        }
      : undefined,
    form8993: with8993
      ? { partIII: { line24: stated.line24 ?? 0, line29: stated.line29 } }
      : undefined,
  } as unknown as Section962Info;
}

/* The regulation's example: 1.962-1(c)(2), tables 1 to 3. */
const EXAMPLE: Stated = {
  subpartF: 2_000_000,
  gilti: 3_000_000,
  grossUps: [600_000, 400_000],
  credit: 778_000,
  line24: 6_000_000,
  line29: 1_800_000,
};

describe("hasSection962Election", () => {
  it("is true when Form 1118 files (irs-1118-inst-2025::sec::who-must-file::b02)", () => {
    expect(hasSection962Election({ mustFile: { "form-1118": resolution(true) } })).toBe(true);
  });

  it("is true when Form 8993 files (irs-8993-inst-2025::sec::who-must-file::b01)", () => {
    expect(hasSection962Election({ mustFile: { "form-8993": resolution(true) } })).toBe(true);
  });

  it("is false when neither files", () => {
    expect(hasSection962Election({})).toBe(false);
    const neither = { "form-1118": resolution(false), "form-8993": resolution(false) };
    expect(hasSection962Election({ mustFile: neither })).toBe(false);
  });
});

describe("section962Figures (cfr-26-2025::sec::s1.962-1::c-2-vii, ::c-2-xi)", () => {
  it("the regulation's example: 4,200,000 × 21% = 882,000, less the 778,000 credit = 104,000", () => {
    expect(section962Figures(infoOf(EXAMPLE))).toEqual({
      section951a: 2_000_000,
      gilti: 3_000_000,
      section78: 1_000_000,
      grossIncome: 6_000_000,
      section250Deduction: 1_800_000,
      taxableIncome: 4_200_000,
      taxBeforeCredit: 882_000,
      credit: 778_000,
      tax: 104_000,
    });
    expect(section962Tax(infoOf(EXAMPLE))).toBe(104_000);
  });

  it("decision 1040-3: a Form 1118 credit above the tax takes the tax, never below 0", () => {
    const figures = section962Figures(infoOf({ ...EXAMPLE, credit: 1_000_000 }));
    expect(figures).toMatchObject({ taxBeforeCredit: 882_000, credit: 882_000, tax: 0 });
  });

  it("decision 1040-2: with Forms 5471 and 8992 the inclusions come from them, not from Form 8993 line 24", () => {
    const figures = section962Figures(infoOf({ ...EXAMPLE, line24: 9_999_999 }));
    expect(figures).toMatchObject({ grossIncome: 6_000_000, tax: 104_000 });
  });

  it("decision 1040-2: with no Form 5471 or 8992 inclusion, Form 8993 line 24 (tamra: 270,000 × 21% = 56,700)", () => {
    const figures = section962Figures(infoOf({ line24: 420_000, line29: 150_000 }));
    expect(figures).toMatchObject({ grossIncome: 420_000, taxableIncome: 270_000, tax: 56_700 });
  });

  it("Form 1118 alone: its section 78 amounts at 21% (78,030 → 16,386), all taken by the credit", () => {
    const figures = section962Figures(infoOf({ grossUps: [78_030], credit: 272_418 }));
    expect(figures).toMatchObject({ taxBeforeCredit: 16_386, credit: 16_386, tax: 0 });
  });

  it("GILTI with no Form 8993: no section 250 deduction is claimed", () => {
    const figures = section962Figures(infoOf({ gilti: 100_000, grossUps: [], credit: 0 }));
    expect(figures).toMatchObject({ section250Deduction: 0, taxableIncome: 100_000, tax: 21_000 });
  });

  it("without the election: no figures, and line 16's part is 0", () => {
    expect(section962Figures(infoOf({ gilti: 100_000 }))).toBeUndefined();
    expect(section962Tax(infoOf({ gilti: 100_000 }))).toBe(0);
  });

  it("waits while Form 1118 waits for an answer; a Form 1118 gap is the gap", () => {
    const waiting = { ...infoOf(EXAMPLE), form1118: undefined };
    expect(section962Figures(waiting)).toBe("waits");
    expect(section962Tax(waiting)).toBeUndefined();
    const gap = "Schedule H is expanded.";
    const gapped = {
      ...infoOf(EXAMPLE),
      form1118: { copies: [], summaryCells: {}, summaryGap: gap },
    };
    expect(section962Tax(gapped)).toEqual(unsupported(gap));
  });
});

const decision = (scenario: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const without = (scenario: Scenario, key: string) =>
  scenario.decisions.filter((each) => each.decisionKey !== key);

function evaluate(scenario: Scenario, decisions: AIDecisionRow[] = scenario.decisions) {
  const result = evaluateScenario({
    filing: { id: "section-962-test", taxYear: scenario.taxYear },
    facts: scenario.facts,
    decisions,
    authEmail: null,
  });
  const field = (fieldId: string) => {
    for (const form of result.forms.values()) {
      const found = form.fields.find((each) => each.fieldId === fieldId);
      if (found) return found.result;
    }
    return undefined;
  };
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const mustFile = result.forms.get(formId)?.mustFile;
    return mustFile?.ok === true && mustFile.value === true;
  };
  const missing = (formId: string) => result.filingInfo.missingInputs?.[formId] ?? [];
  return { value, files, missing };
}

describe("Form 1040 line 16 on a whole return (irs-1040-inst-2025::sec::line-16::b01)", () => {
  it('tamra, Form 8993 files: line 16 is 33,467 + 56,700, box 3 reads "962 56,700"', () => {
    const run = evaluate(tamraScenario);
    expect(run.value("form-1040.line.15")).toBe(169250);
    expect(run.value("form-1040.line.16")).toBe(90167);
    expect(run.value("form-1040.line.16_from_other_form")).toBe(true);
    expect(run.value("form-1040.line.16_other_form_number")).toBe("962 56,700");
    expect(run.value("form-1040.line.24")).toBe(90167);
    expect(run.value("form-1040.line.37")).toBe(56167);
  });

  it('moridin, Form 1118 files with no inclusion: the credit takes the tax, box 3 reads "962 0"', () => {
    const run = evaluate(moridinScenario);
    expect(run.value("form-1040.line.16")).toBe(33467);
    expect(run.value("form-1040.line.16_other_form_number")).toBe("962 0");
  });

  it("without the election the part is 0 and box 3 is blank", () => {
    const run = evaluate(tamraScenario, without(tamraScenario, FORM_8993));
    expect(run.value("form-1040.line.16")).toBe(33467);
    expect(run.value("form-1040.line.16_from_other_form")).toBeUndefined();
    expect(
      evaluate(moridinScenario, without(moridinScenario, FORM_1118)).value("form-1040.line.16"),
    ).toBe(33467);
  });
});

describe("Schedule 1 lines 8n and 8o with the election (irs-1040-inst-2025::sec::line-8o::b01)", () => {
  const resident = (scenario: Scenario) => [
    ...scenario.decisions.filter(
      (each) =>
        each.decisionKey !== "decisions.scope.must_file_ca_540" &&
        each.decisionKey !== "decisions.scope.ca_residency",
    ),
    decision(scenario, "decisions.scope.must_file_ca_540", true),
    decision(scenario, "decisions.scope.ca_residency", "full_year"),
  ];

  it("line 8n, Form 5471's section 951(a) inclusion, is blank; Schedule CA line 8n is blank", () => {
    const decisions = [...resident(aeldraScenario), decision(aeldraScenario, FORM_1118, true)];
    const run = evaluate(aeldraScenario, decisions);
    expect(run.value("schedule-1.0.line.8n")).toBeUndefined();
    expect(run.value("schedule-ca.1.line.b8n_federal")).toBeUndefined();
    expect(run.value("schedule-ca.1.line.b8n_subtractions")).toBeUndefined();
  });

  it("line 8o, Form 8992's GILTI inclusion, is blank; Schedule CA line 8o is blank", () => {
    const decisions = [...branletScenario.decisions, decision(branletScenario, FORM_8993, true)];
    const run = evaluate(branletScenario, decisions);
    expect(run.value("schedule-1.0.line.8o")).toBeUndefined();
    expect(run.value("schedule-ca.1.line.b8o_federal")).toBeUndefined();
    expect(run.value("schedule-ca.1.line.b8o_subtractions")).toBeUndefined();
  });

  it("without the election both lines keep their amounts", () => {
    expect(evaluate(aeldraScenario).value("schedule-1.0.line.8n")).toBeGreaterThan(0);
    expect(evaluate(branletScenario).value("schedule-1.0.line.8o")).toBe(116000);
  });
});

describe("Form 8993 files with Form 1118 and a GILTI inclusion (irs-8993-inst-2025::sec::who-must-file::b01)", () => {
  it("branlet with Form 1118: Form 8993 files and asks for the section 250 fact; line 16 waits", () => {
    const decisions = [...branletScenario.decisions, decision(branletScenario, FORM_1118, true)];
    const run = evaluate(branletScenario, decisions);
    expect(run.files("form-8993")).toBe(true);
    expect(run.missing("form-8993")).toEqual(["section_250.deduction"]);
    expect(run.value("form-1040.line.16")).toBeUndefined();
  });

  it("an explicit decision of false keeps it off the return", () => {
    const decisions = [
      ...branletScenario.decisions,
      decision(branletScenario, FORM_1118, true),
      decision(branletScenario, FORM_8993, false),
    ];
    expect(evaluate(branletScenario, decisions).files("form-8993")).toBe(false);
  });
});
