/*
 * Form 970 on a whole return: who files, what each copy prints, the cases the
 * engine does not print, and that a return with no LIFO election is unchanged.
 * The synthetic dailin scenario is the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isLifoElectionFactKey,
  makeLifoElectionFactKey,
  type LifoElectionFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { dailinScenario as base } from "../../../scenarios/synthetic/dailin/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report (requiredInputs.test.ts). */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const otherFacts = base.facts.filter((fact) => !isLifoElectionFactKey(fact.key));
const template = base.facts.find((fact) => isLifoElectionFactKey(fact.key))!;
const baseValue = template.value as LifoElectionFactValue;

const election = (slug: string, value: Partial<LifoElectionFactValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeLifoElectionFactKey(slug),
  value: { ...baseValue, ...value },
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-970-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-970") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-970") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { result, files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const MUST_FILE = "decisions.scope.must_file_970";

describe("Form 970 who files", () => {
  it("files for an election", () => {
    expect(evaluate(base.facts).files("form-970")).toBe(true);
  });

  it("files nothing when line 10a is No: the applicant is not eligible", () => {
    const run = evaluate([...otherFacts, election("e", { agreesToAdjustments: false })]);
    expect(run.files("form-970")).toBe(false);
  });

  it("an explicit decision false wins over an election", () => {
    expect(evaluate(base.facts, withDecision(MUST_FILE, false)).files("form-970")).toBe(false);
  });

  it("an explicit decision true with no election makes the content lines a gap", () => {
    const run = evaluate(otherFacts, withDecision(MUST_FILE, true));
    expect(run.files("form-970")).toBe(true);
    expect(run.field("0.part1.1_lifo_goods")).toMatchObject(UNSUPPORTED);
    expect(run.field("1.line.23_irs_consent_no")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.header.filer_name")).toBe("Dailin Thornquist");
  });

  it("an explicit decision true with line 10a No prints the No box", () => {
    const run = evaluate(
      [...otherFacts, election("e", { agreesToAdjustments: false })],
      withDecision(MUST_FILE, true),
    );
    expect(run.files("form-970")).toBe(true);
    expect(run.value("0.part2.10a_agree_to_adjustments_no")).toBe(true);
    expect(run.value("0.part2.10a_agree_to_adjustments_yes")).toBeUndefined();
    expect(run.value("0.part1.1_lifo_goods")).toBe("Hardware, fasteners and hand tools");
  });

  it("a spouse's election files on a joint return only", () => {
    expect(evaluate([...otherFacts, election("s", { owner: "spouse" })]).files("form-970")).toBe(
      false,
    );
  });

  it("an election with an answer missing files and is listed until it is answered", () => {
    const incomplete = election("e", { goods: undefined, irsConsent: undefined });
    const run = evaluate([...otherFacts, incomplete]);
    expect(run.files("form-970")).toBe(true);
    expect(run.pending).toContain(makeLifoElectionFactKey("e"));
    expect(run.value("0.part1.1_lifo_goods")).toBeUndefined();
    expect(run.value("1.line.23_irs_consent_yes")).toBeUndefined();
    expect(run.value("1.line.23_irs_consent_no")).toBeUndefined();
  });

  it("the scenario's complete election waits for nothing", () => {
    expect(evaluate(base.facts).pending.filter(isLifoElectionFactKey)).toEqual([]);
  });
});

describe("Form 970 lines", () => {
  it("lines 6b and 6c stay blank when line 6a is Yes", () => {
    const run = evaluate([...otherFacts, election("e", { priorClosingAtCost: true })]);
    expect(run.value("0.part2.6a_closing_inventories_at_cost_yes")).toBe(true);
    for (const box of ["6b_beginning_inventories_at_cost", "6c_adjustment_over_3_years"]) {
      expect(run.value(`0.part2.${box}_yes`)).toBeUndefined();
      expect(run.value(`0.part2.${box}_no`)).toBeUndefined();
    }
  });

  it("only the parts of the stated methods print", () => {
    const run = evaluate([
      ...otherFacts,
      election("e", { dollarValue: undefined, ipic: undefined }),
    ]);
    expect(run.value("1.line.12_closing_cost_most_recent")).toBe(true);
    expect(run.value("1.line.14a_below_market_no")).toBeUndefined();
    expect(run.value("1.line.16_lifo_value_method_1")).toBeUndefined();
    expect(run.value("1.line.17_current_year_cost_average")).toBeUndefined();
    expect(run.value("1.line.18_ipic_double_extension")).toBeUndefined();
    expect(run.value("1.line.20_ten_percent_method_no")).toBeUndefined();
  });

  it("a pool method's name fills line 16's boxes, and Part V stays blank", () => {
    const dollarValue = { ...baseValue.dollarValue!, poolValueMethod: "index" as const };
    const run = evaluate([...otherFacts, election("e", { dollarValue, ipic: undefined })]);
    expect(run.value("1.line.16_lifo_value_method_1")).toBe("Index method");
    expect(run.value("1.line.16_lifo_value_method_2")).toBeUndefined();
    const extension = { ...dollarValue, poolValueMethod: "double_extension" as const };
    const double = evaluate([
      ...otherFacts,
      election("e", { dollarValue: extension, ipic: undefined }),
    ]);
    expect(double.value("1.line.16_lifo_value_method_1")).toBe("Double-extension");
    expect(double.value("1.line.16_lifo_value_method_2")).toBe("method");
    expect(run.value("1.line.19_bls_table_cpi_3")).toBeUndefined();
    expect(run.value("1.line.21_representative_month")).toBeUndefined();
  });

  it("line 21 is blank when no representative month is elected", () => {
    const ipic = { ...baseValue.ipic!, representativeMonth: undefined };
    expect(
      evaluate([...otherFacts, election("e", { ipic })]).value("1.line.21_representative_month"),
    ).toBeUndefined();
  });

  it("a text longer than its boxes is a gap: it belongs in an attached statement", () => {
    const goods = "Hardware, fasteners, hand tools, power tools and paint sundries";
    const run = evaluate([...otherFacts, election("e", { goods })]);
    expect(run.field("0.part1.1_lifo_goods")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.part1.1_tax_year_ending_1")).toBe("December");
  });

  it("a line 5 first word too long for the short box starts whole in the row below", () => {
    const excludedGoods = "Electronics and appliances";
    const run = evaluate([...otherFacts, election("e", { excludedGoods })]);
    expect(run.value("0.part1.5_excluded_goods_1")).toBeUndefined();
    expect(run.value("0.part1.5_excluded_goods_2")).toBe(excludedGoods);
  });

  it("the applicant line stays blank: the filer is the applicant", () => {
    expect(evaluate(base.facts).value("0.header.applicant_name_and_id")).toBeUndefined();
  });
});

describe("Form 970 on a joint return", () => {
  const spouse = (suffix: string, value: string) =>
    identityFact({ userId: base.userId, taxYear: base.taxYear, suffix, value });
  const spouseFacts = [
    spouse("spouse.name.first", "Corvan"),
    spouse("spouse.name.last", "Thornquist"),
    spouse("spouse.ssn", "400-00-0971"),
    spouse("spouse.occupation", "Machinist"),
  ];

  it("a spouse's election prints the spouse's name and number", () => {
    const run = evaluate(
      [...otherFacts, ...spouseFacts, election("s", { owner: "spouse" })],
      withDecision("decisions.scope.filing_status", "married_filing_jointly"),
    );
    expect(run.files("form-970")).toBe(true);
    expect(run.value("0.header.filer_name")).toBe("Corvan Thornquist");
    expect(String(run.value("0.header.filer_identification_number"))).toContain("0971");
  });
});

describe("Form 970 copies", () => {
  const spec = getFormSpec("form-970");
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  /* Each copy's field values, evaluated as renderCopies does. */
  function copies(facts: TaxFactRow[]) {
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    const count = spec.copies?.count(filingInfo) ?? 1;
    return Array.from({ length: count }, (_, index) => {
      const form = evaluateForm(
        spec.formId,
        {
          taxYear: base.taxYear,
          facts: makeFactsView(facts),
          decisions: makeDecisionsView(base.decisions),
          filingInfo: spec.copies?.select(filingInfo, index),
        },
        catalog,
      );
      return new Map(
        form.fields.map((each) => [each.fieldId, each.result.ok ? each.result.value : undefined]),
      );
    });
  }

  it("one copy for each election, in the order recorded; one with line 10a No has none", () => {
    const second = election("feed", { goods: "Feed and seed" });
    const ineligible = election("paint", { goods: "Paint", agreesToAdjustments: false });
    const forms = copies([...otherFacts, election("first"), ineligible, second]);
    expect(forms.map((form) => form.get("form-970.0.part1.1_lifo_goods"))).toEqual([
      "Hardware, fasteners and hand tools",
      "Feed and seed",
    ]);
  });
});

describe("Form 970 changes nothing else", () => {
  it("with no election, the form does not file and Form 1040 is the same", () => {
    const withElection = evaluate(base.facts);
    const without = evaluate(otherFacts);
    expect(without.files("form-970")).toBe(false);
    expect(without.files("schedule-c")).toBe(false);
    for (const line of ["line.9", "line.11a", "line.15", "line.24", "line.34"]) {
      expect(without.value(line, "form-1040")).toBe(withElection.value(line, "form-1040"));
    }
  });
});
