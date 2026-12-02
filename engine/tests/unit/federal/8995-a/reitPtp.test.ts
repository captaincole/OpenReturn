/*
 * Form 8995-A Part IV, lines 29, 30 and 40, and the name line. The instructions
 * print no numeric example for these lines: the cases are limit tests from the
 * form's own arithmetic (irs-8995a-face-2025::sec::face-part-iv::b01, ::b02).
 * The whole-return cases start from the synthetic desala scenario.
 */

import { describe, expect, it } from "vitest";
import {
  QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
  makeDividendFactKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import {
  line29Carryforward,
  line30Combined,
  line40CarriedForward,
  namesShownOnReturn,
} from "../../../../src/federal/8995-a/reitPtp.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { desalaScenario as base } from "../../../scenarios/synthetic/desala/index.js";

describe("Form 8995-A line 29, the carryforward from prior years", () => {
  it.each([
    ["none stated: blank", undefined, undefined],
    ["0 stated: blank", 0, undefined],
    ["a loss, rounded to the dollar", 5000.49, 5000],
    ["cents of 50 or more round up", 1234.5, 1235],
  ] as Array<[string, number | undefined, number | undefined]>)("%s", (_, stated, expected) => {
    expect(line29Carryforward(stated)).toBe(expected);
  });
});

describe("Form 8995-A lines 30 and 40: the two sides of lines 28 and 29", () => {
  it.each([
    // label, line 28, line 29, line 30, line 40
    ["no REIT/PTP amounts: 0, blank", undefined, undefined, 0, undefined],
    ["dividends only: all on line 30", 3000, undefined, 3000, 0],
    ["dividends above the carryforward", 8000, 5000, 3000, 0],
    ["dividends equal to the carryforward: both 0", 5000, 5000, 0, 0],
    ["carryforward above the dividends: the rest carries", 3000, 5000, 0, 2000],
    ["carryforward only: all of it carries", undefined, 5000, 0, 5000],
    ["a PTP loss this year adds to the carryforward", -1500, 5000, 0, 6500],
    ["a PTP loss this year alone carries", -1500, undefined, 0, 1500],
  ] as Array<[string, number | undefined, number | undefined, number, number | undefined]>)(
    "%s",
    (_, line28, line29, line30, line40) => {
      expect(line30Combined(line28, line29)).toBe(line30);
      expect(line40CarriedForward(line28, line29)).toBe(line40);
    },
  );

  it("line 30 and line 40 never both hold an amount above 0", () => {
    for (const line28 of [-2000, 0, 1000, 4000, 9000]) {
      for (const line29 of [undefined, 1000, 4000]) {
        const income = line30Combined(line28, line29);
        const carried = line40CarriedForward(line28, line29) ?? 0;
        expect(income > 0 && carried > 0).toBe(false);
        expect(income - carried).toBe(line28 - (line29 ?? 0));
      }
    }
  });
});

describe("Form 8995-A name(s) shown on return", () => {
  it.each([
    ["single", { filingStatus: "single" }, "Desala Tarrowind"],
    [
      "joint: both spouses",
      { filingStatus: "married_filing_jointly" },
      "Desala Tarrowind and Halvor Tarrowind",
    ],
    ["separate: the filer only", { filingStatus: "married_filing_separately" }, "Desala Tarrowind"],
    ["no last name: blank", { taxpayerLastName: undefined }, undefined],
  ] as Array<[string, object, string | undefined]>)("%s", (_, change, expected) => {
    const names = {
      taxpayerFirstName: "Desala",
      taxpayerLastName: "Tarrowind",
      spouseFirstName: "Halvor",
      spouseLastName: "Tarrowind",
      ...change,
    };
    expect(namesShownOnReturn(names)).toBe(expected);
  });
});

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The base facts with each fact for a key replaced (undefined drops it). */
function factsWith(changes: Record<string, unknown>): TaxFactRow[] {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8995-a-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return {
    line: (id: string) => value("form-8995-a", id),
    field: (id: string) => field("form-8995-a", id),
    value,
    missing: result.forms.get("form-8995-a")?.missingInputs ?? [],
  };
}

const DIVIDENDS = makeDividendFactKey("larkfield-realty");

describe("Form 8995-A Part IV on a whole return (desala)", () => {
  it("the base: a $5,000 carryforward over $3,000 of REIT dividends", () => {
    const { line, value } = evaluate(base.facts);
    expect(line("1.line.28")).toBe(3000);
    expect(line("1.line.29")).toBe(5000);
    expect(line("1.line.30")).toBe(0);
    expect(line("1.line.31")).toBe(0);
    expect(line("1.line.39")).toBe(30000);
    expect(line("1.line.40")).toBe(2000);
    expect(line("0.header.name")).toBe("Desala Tarrowind and Halvor Tarrowind");
    expect(value("form-1040", "line.13a")).toBe(30000);
  });

  it("dividends above the carryforward: line 30 takes the rest, line 40 is 0", () => {
    const dividends = { ...(base.facts.find((f) => f.key === DIVIDENDS)!.value as object) };
    const facts = factsWith({ [DIVIDENDS]: { ...dividends, box1a: 9000, box5: 9000 } });
    const { line, value } = evaluate(facts);
    expect(line("1.line.28")).toBe(9000);
    expect(line("1.line.30")).toBe(4000);
    expect(line("1.line.31")).toBe(800);
    expect(line("1.line.39")).toBe(30800);
    expect(line("1.line.40")).toBe(0);
    expect(value("form-1040", "line.13a")).toBe(30800);
  });

  it("no carryforward stated: line 29 blank, nothing waits, line 30 is line 28", () => {
    const { line, missing, value } = evaluate(
      factsWith({ [QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY]: undefined }),
    );
    expect(line("1.line.29")).toBeUndefined();
    expect(line("1.line.30")).toBe(3000);
    expect(line("1.line.31")).toBe(600);
    expect(line("1.line.40")).toBe(0);
    expect(missing).not.toContain(QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY);
    expect(value("form-1040", "line.13a")).toBe(30600);
  });

  it("no REIT dividends and no carryforward: lines 28, 29 and 40 blank, 30 and 31 are 0", () => {
    const { line } = evaluate(
      factsWith({ [QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY]: undefined, [DIVIDENDS]: undefined }),
    );
    expect(line("1.line.28")).toBeUndefined();
    expect(line("1.line.29")).toBeUndefined();
    expect(line("1.line.30")).toBe(0);
    expect(line("1.line.31")).toBe(0);
    expect(line("1.line.40")).toBeUndefined();
  });

  it("a carryforward with no dividends: all of it carries to next year", () => {
    const { line } = evaluate(factsWith({ [DIVIDENDS]: undefined }));
    expect(line("1.line.29")).toBe(5000);
    expect(line("1.line.30")).toBe(0);
    expect(line("1.line.40")).toBe(5000);
  });

  it("a single filer: the name line holds the filer alone", () => {
    const decisions = base.decisions.map((d) =>
      d.decisionKey === "decisions.scope.filing_status"
        ? decisionRow({
            userId: base.userId,
            taxYear: base.taxYear,
            key: d.decisionKey,
            decision: "single",
            rationale: "test",
          })
        : d,
    );
    const { line } = evaluate(base.facts, decisions);
    expect(line("0.header.name")).toBe("Desala Tarrowind");
  });

  it("the carryforward fact is read only by its key", () => {
    const { line } = evaluate([
      ...factsWith({ [QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY]: undefined }),
      row("investment_income", "qbi.other_carryforward", 9999),
    ]);
    expect(line("1.line.29")).toBeUndefined();
  });
});
