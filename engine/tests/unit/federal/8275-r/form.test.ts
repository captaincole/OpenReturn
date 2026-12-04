/*
 * Form 8275-R on a whole return: who files, what each copy prints, how column
 * (f) reads an engine line, the cases the engine does not print, and that a
 * return with no disclosure is unchanged. The synthetic selande scenario is
 * the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm, type EvaluateFormSharedState } from "../../../../src/engine.js";
import {
  getRegulationDisclosureFacts,
  isRegulationDisclosureFactKey,
  makeRegulationDisclosureFactKey,
  type RegulationDisclosureFactValue,
  type RegulationDisclosureItem,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { selandeScenario as base } from "../../../scenarios/synthetic/selande/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report (requiredInputs.test.ts). */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const FORM = "form-8275-r";
const otherFacts = base.facts.filter((fact) => !isRegulationDisclosureFactKey(fact.key));
const [ownTemplate, entityTemplate] = base.facts.filter((fact) =>
  isRegulationDisclosureFactKey(fact.key),
);
const ownValue = ownTemplate!.value as RegulationDisclosureFactValue;
const entityValue = entityTemplate!.value as RegulationDisclosureFactValue;
const [interestItem, educationItem] = ownValue.items;

const disclosure = (slug: string, value: RegulationDisclosureFactValue): TaxFactRow => ({
  ...ownTemplate!,
  id: `f-${slug}`,
  key: makeRegulationDisclosureFactKey(slug),
  value,
});

const oneItem = (fields: Partial<RegulationDisclosureItem>): TaxFactRow =>
  disclosure("one", { items: [{ ...educationItem!, ...fields }] });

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
    filing: { id: "form-8275-r-test", taxYear: base.taxYear },
    facts,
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
  return { result, files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const AMOUNT_1 = "0.part1.1_amount_col_f";

describe("Form 8275-R who files", () => {
  it("files for a regulation disclosure fact", () => {
    expect(evaluate(base.facts).files(FORM)).toBe(true);
  });

  it("does not file with no disclosure", () => {
    expect(evaluate(otherFacts).files(FORM)).toBe(false);
  });

  it("an explicit decision false wins over a disclosure", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_8275_r", false));
    expect(run.files(FORM)).toBe(false);
  });

  it("an explicit decision true with no disclosure makes the content lines a gap", () => {
    const run = evaluate(otherFacts, withDecision("decisions.scope.must_file_8275_r", true));
    expect(run.files(FORM)).toBe(true);
    expect(run.field("0.part1.1_regulation_section_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("1.part4.explanations_row1")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.header.taxpayer_name")).toBe("Selande Varrowmere");
  });

  it("a disclosure with an answer missing files and is listed until it is answered", () => {
    const run = evaluate([...otherFacts, oneItem({ explanation: " ", amount: undefined })]);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toContain(makeRegulationDisclosureFactKey("one"));
    expect(run.value("0.part2.1_detailed_explanation")).toBeUndefined();
    expect(run.value(AMOUNT_1)).toBeUndefined();
  });

  it("the scenario's complete disclosures wait for nothing", () => {
    expect(evaluate(base.facts).pending.filter(isRegulationDisclosureFactKey)).toEqual([]);
  });
});

describe("the answers a disclosure needs", () => {
  const missing = (value: unknown) =>
    getRegulationDisclosureFacts([
      { key: makeRegulationDisclosureFactKey("x"), category: "other", value },
    ])[0]!.missing;

  it("no items is a missing answer", () => {
    expect(missing({ items: [] })).toEqual(["items"]);
  });

  it("each item needs its six texts and an amount, stated or read", () => {
    expect(missing({ items: [{}] })).toEqual([
      "items[0].regulationSection",
      "items[0].itemName",
      "items[0].description",
      "items[0].formOrSchedule",
      "items[0].lineNumber",
      "items[0].explanation",
      "items[0].amount",
    ]);
    expect(missing({ items: [interestItem] })).toEqual([]);
    expect(missing({ items: [educationItem] })).toEqual([]);
  });

  it("a pass-through entity needs every line of Part III; a date must be YYYY-MM-DD", () => {
    const entity = { ...entityValue.passThroughEntity, taxYearEnd: "12/31/2025", address: "" };
    expect(missing({ items: [interestItem], passThroughEntity: entity })).toEqual([
      "passThroughEntity.address",
      "passThroughEntity.taxYearEnd",
    ]);
  });

  it("a foreign entity needs its name; the EIN and reference ID are optional", () => {
    expect(missing({ items: [interestItem], foreignEntity: { ein: "00-0000001" } })).toEqual([
      "foreignEntity.name",
    ]);
    expect(missing({ items: [interestItem], foreignEntity: { name: "Kestrel GmbH" } })).toEqual([]);
  });
});

describe("column (f)", () => {
  it("reads the engine line the item names", () => {
    expect(evaluate(base.facts).value(AMOUNT_1)).toBe(2840);
  });

  it("a stated amount rounds to the nearest dollar", () => {
    expect(evaluate([...otherFacts, oneItem({ amount: 6499.5 })]).value(AMOUNT_1)).toBe(6500);
    expect(evaluate([...otherFacts, oneItem({ amount: -310.49 })]).value(AMOUNT_1)).toBe(-310);
  });

  it("a named line wins over a stated amount", () => {
    const both = oneItem({ amount: 1, amountFieldId: "schedule-c.0.line.16b" });
    expect(evaluate([...otherFacts, both]).value(AMOUNT_1)).toBe(2840);
  });

  it("a name that is not an engine line is a gap", () => {
    for (const fieldId of [
      "schedule-c.0.line.99",
      "16b",
      "ca-540.line.12",
      `${FORM}.${AMOUNT_1}`,
    ]) {
      const run = evaluate([...otherFacts, oneItem({ amountFieldId: fieldId })]);
      expect(run.field(AMOUNT_1)).toMatchObject(UNSUPPORTED);
    }
  });

  it("a named line that holds text is a gap", () => {
    const run = evaluate([...otherFacts, oneItem({ amountFieldId: "schedule-c.0.header.name" })]);
    expect(run.field(AMOUNT_1)).toMatchObject(UNSUPPORTED);
  });

  it("a named line that is blank leaves column (f) blank", () => {
    const run = evaluate([...otherFacts, oneItem({ amountFieldId: "schedule-c.0.line.16a" })]);
    expect(run.field(AMOUNT_1)?.ok).toBe(false);
    expect(run.value(AMOUNT_1)).toBeUndefined();
  });

  it("a seventh item's read amount prints in Part IV", () => {
    const short = { ...educationItem!, description: "Course", explanation: "Facts; invalid." };
    const seventh = { ...short, amountFieldId: "schedule-c.0.line.16b" };
    const items = [...Array.from({ length: 6 }, () => short), seventh];
    const run = evaluate([...otherFacts, disclosure("many", { items })]);
    expect(run.value("1.part4.explanations_row1")).toBe(
      "Part I, line 7: (a) 1.162-5(b)(3)(i); (b) Education; (c) Course; (d) Sch C; (e) 27b; (f) 2,840",
    );
    expect(run.value("1.part4.explanations_row2")).toBe("Part II, line 7: Facts; invalid.");
    expect(run.value("0.part1.6_amount_col_f")).toBe(6500);
  });

  /*
   * Law audit 8275-r-F3: "Enter ... the amount of the item(s) in column (f)"
   * (irs-8275r-inst-2025::sec::part-i::b02); "Be sure to provide all of the
   * information requested" (::specific-instructions::b01).
   */
  const seventhNaming = (amountFieldId: string) => {
    const short = { ...educationItem!, description: "Course", explanation: "Facts; invalid." };
    const items = [...Array.from({ length: 6 }, () => short), { ...short, amountFieldId }];
    return disclosure("many", { items });
  };

  it("a named line on a form that is not on the return is a gap, on lines 1 to 6 and in Part IV", () => {
    const named = "schedule-f.0.line.9_gross_income";
    const first = evaluate([...otherFacts, oneItem({ amountFieldId: named })]);
    expect(first.files("schedule-f")).toBe(false);
    expect(first.field(AMOUNT_1)).toMatchObject(UNSUPPORTED);
    const seventh = evaluate([...otherFacts, seventhNaming(named)]);
    expect(seventh.field("1.part4.explanations_row1")).toMatchObject(UNSUPPORTED);
  });

  it("a named line that is a gap leaves the Part IV rows blank behind it, not printed without (f)", () => {
    const facts = otherFacts.map((fact) =>
      fact.key === "business.varrowmere-data"
        ? {
            ...fact,
            value: { ...(fact.value as object), expenses: { depreciation: 500 }, depreciation: {} },
          }
        : fact,
    );
    const run = evaluate([...facts, seventhNaming("schedule-c.0.line.13")]);
    expect(
      run.result.forms
        .get("schedule-c")
        ?.fields.find((each) => each.fieldId === "schedule-c.0.line.13")?.result,
    ).toMatchObject(UNSUPPORTED);
    expect(run.field("1.part4.explanations_row1")?.ok).toBe(false);
  });

  it("an explanation that needs more than 28 rows of Part IV makes every row a gap", () => {
    const long = Array.from({ length: 700 }, (_, index) => `word${index}`).join(" ");
    const run = evaluate([...otherFacts, oneItem({ explanation: long })]);
    for (const row of [1, 14, 28]) {
      expect(run.field(`1.part4.explanations_row${row}`)).toMatchObject(UNSUPPORTED);
    }
    expect(run.value("0.part2.1_detailed_explanation")).toBeDefined();
  });
});

describe("Form 8275-R header", () => {
  it("prints the names and number shown on the return", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.header.taxpayer_name")).toBe("Selande Varrowmere");
    expect(run.value("0.header.identifying_number")).toBe("400008275");
  });

  it("a foreign entity's name, EIN and reference ID print; blank without one", () => {
    const foreign = disclosure("foreign", {
      items: [educationItem!],
      foreignEntity: {
        name: "Kestrel Analytik GmbH",
        ein: "98-0000123",
        referenceId: "KA-2025-01",
      },
    });
    const run = evaluate([...otherFacts, foreign]);
    expect(run.value("0.header.foreign_entity_name")).toBe("Kestrel Analytik GmbH");
    expect(run.value("0.header.foreign_entity_ein")).toBe("98-0000123");
    expect(run.value("0.header.foreign_entity_reference_id")).toBe("KA-2025-01");
    expect(evaluate(base.facts).value("0.header.foreign_entity_name")).toBeUndefined();
  });
});

describe("a return with no disclosure is unchanged", () => {
  it("every line of every other form is the same with and without the disclosures", () => {
    const snapshot = (facts: TaxFactRow[]) =>
      [...evaluate(facts).result.forms.values()]
        .filter((form) => form.formId !== FORM)
        .flatMap((form) => form.fields.map((each) => [each.fieldId, JSON.stringify(each.result)]));
    expect(snapshot(base.facts)).toEqual(snapshot(otherFacts));
  });
});

describe("Form 8275-R copies", () => {
  const spec = getFormSpec(FORM);
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  /* Each copy's field values, evaluated as renderCopies does: the other forms' settled lines are shared. */
  function copies(facts: TaxFactRow[]) {
    const { result } = evaluate(facts);
    const shared: EvaluateFormSharedState = {
      fieldResults: new Map(),
      formMustFiles: new Map(),
      settling: true,
    };
    for (const [formId, form] of result.forms) {
      shared.formMustFiles.set(formId, form.mustFile);
      if (formId === FORM) continue;
      for (const each of form.fields) shared.fieldResults.set(each.fieldId, each.result);
    }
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
        shared,
      );
      return new Map(
        form.fields.map((each) => [each.fieldId, each.result.ok ? each.result.value : undefined]),
      );
    });
  }

  it("one copy for each disclosure, in the order recorded", () => {
    const forms = copies(base.facts);
    expect(forms).toHaveLength(2);
    expect(forms.map((form) => form.get(`${FORM}.0.part1.1_item_or_group_col_b`))).toEqual([
      "Interest",
      "See Part IV",
    ]);
  });

  /*
   * Law audit 8275-r-F2: "If any item you disclose is from a pass-through
   * entity, you must identify the item as such" (irs-8275r-inst-2025::sec::part-i::b01).
   */
  it("the partnership's copy names each item a pass-through item in column (b)", () => {
    const second = copies(base.facts)[1]!;
    expect(second.get(`${FORM}.1.part4.explanations_row1`)).toBe(
      "Part I, line 1, column (b): Pass-through item: K-1 loss",
    );
  });

  it("a name that already says pass-through is kept", () => {
    const named = {
      ...entityValue,
      items: [{ ...entityValue.items[0]!, itemName: "Pass-through" }],
    };
    const facts = [...otherFacts, ownTemplate!, { ...entityTemplate!, value: named }];
    expect(copies(facts)[1]!.get(`${FORM}.0.part1.1_item_or_group_col_b`)).toBe("Pass-through");
  });

  it("the partnership's copy prints Part III and reads Schedule E line 28", () => {
    const second = copies(base.facts)[1]!;
    expect(second.get(`${FORM}.0.part1.1_amount_col_f`)).toBe(18400);
    expect(second.get(`${FORM}.0.part3.1_entity_name_address_zip`)).toBe(
      "Brazos Bend Storage Partners LP\n4100 Riverside Pkwy\nWaco, TX 76706",
    );
    expect(second.get(`${FORM}.0.part3.2_entity_identifying_number`)).toBe("00-0008275");
    expect(
      ["begin_month", "begin_day", "begin_year", "end_month", "end_day", "end_year"].map((box) =>
        second.get(`${FORM}.0.part3.3_entity_tax_year_${box}`),
      ),
    ).toEqual(["01", "01", "2025", "12", "31", "2025"]);
    expect(second.get(`${FORM}.0.part3.4_entity_irs_service_center`)).toBe("e-file");
  });

  it("the own items' copy leaves Part III blank", () => {
    const first = copies(base.facts)[0]!;
    expect(first.get(`${FORM}.0.part3.1_entity_name_address_zip`)).toBeUndefined();
    expect(first.get(`${FORM}.0.part3.4_entity_irs_service_center`)).toBeUndefined();
  });
});
