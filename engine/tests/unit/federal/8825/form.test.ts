/*
 * Form 8825 on a whole return: it files only by the decision, it waits for the
 * entity's answers, it prints a page 2 copy for each four properties past the
 * eighth, and it changes nothing else on the return. The synthetic gaidal
 * scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { evaluateForm } from "../../../../src/engine.js";
import {
  ENTITY_RENTAL_ENTITY_KEY,
  makeEntityRentalPropertyFactKey,
  makeRentalFactKey,
  type EntityRentalPropertyValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { FEDERAL_FORMS } from "../../../../src/federal/index.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { catalog } from "../../../../src/registry.js";
import { gaidalScenario as base } from "../../../scenarios/synthetic/gaidal/index.js";

const FORM = "form-8825";
const MUST_FILE = "decisions.scope.must_file_8825";
const LINE_23 = "form-8825.0.line.23_net_rental_income_loss";

const isEntityRental = (fact: TaxFactRow) => fact.key.startsWith("entity_rental.");
const ownFacts = base.facts.filter((fact) => !isEntityRental(fact));
const propertyTemplate = base.facts.find((fact) => fact.key.startsWith("entity_rental.property."))!;
const entityFact = base.facts.find((fact) => fact.key === ENTITY_RENTAL_ENTITY_KEY)!;
const withoutDecision = base.decisions.filter((row) => row.decisionKey !== MUST_FILE);

const propertyFact = (
  slug: string,
  value: Partial<EntityRentalPropertyValue> = {},
): TaxFactRow => ({
  ...propertyTemplate,
  id: `f-${slug}`,
  key: makeEntityRentalPropertyFactKey(slug),
  value: { ...(propertyTemplate.value as EntityRentalPropertyValue), ...value },
});

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8825-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const mustFile = result.forms.get(formId)?.mustFile;
    return mustFile?.ok === true && mustFile.value === true;
  };
  const field = (fieldId: string) =>
    result.forms.get(FORM)?.fields.find((each) => each.fieldId === fieldId)?.result;
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const missing = result.filingInfo.missingInputs?.[FORM] ?? [];
  return { result, files, field, value, missing };
}

/* Every field of every form but Form 8825, as text, to compare two returns. */
function otherForms(run: ReturnType<typeof evaluate>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [formId, form] of run.result.forms) {
    if (formId === FORM) continue;
    out[`${formId}.mustFile`] = JSON.stringify(form.mustFile);
    for (const each of form.fields) out[each.fieldId] = JSON.stringify(each.result);
  }
  return out;
}

describe("who files (irs-8825-inst-2025::sec::general-instructions::b01)", () => {
  it("gaidal: the decision files it", () => {
    const run = evaluate();
    expect(run.files(FORM)).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.value(LINE_23)).toBe(-28586);
  });

  it("never from facts: the entity's facts without the decision file nothing", () => {
    expect(evaluate(base.facts, withoutDecision).files(FORM)).toBe(false);
  });

  it("never from the individual's own rental property", () => {
    const ownRental: TaxFactRow = {
      ...propertyTemplate,
      id: "f-own-rental",
      key: makeRentalFactKey("own-condo"),
      value: { address: "5 Own St", rents: 12000 },
    };
    expect(evaluate([...ownFacts, ownRental], withoutDecision).files(FORM)).toBe(false);
  });

  it("a decision of false keeps it off the return", () => {
    const decisions = [
      ...withoutDecision,
      { ...base.decisions.find((row) => row.decisionKey === MUST_FILE)!, decision: false },
    ];
    expect(evaluate(base.facts, decisions).files(FORM)).toBe(false);
  });
});

describe("answers it waits for", () => {
  it("no entity fact: the entity key is asked and every line is blank", () => {
    const run = evaluate(
      base.facts.filter((fact) => fact.key !== ENTITY_RENTAL_ENTITY_KEY),
      base.decisions,
    );
    expect(run.missing).toEqual([ENTITY_RENTAL_ENTITY_KEY]);
    expect(pendingInputs(run.result).pendingFacts).toContain(ENTITY_RENTAL_ENTITY_KEY);
    expect(run.value(LINE_23)).toBeUndefined();
    expect(run.value("form-8825.0.header.name")).toBeUndefined();
  });

  it("a property without its type code: that property is asked", () => {
    const broken = propertyFact("no-type", { propertyType: 8, otherTypeDescription: undefined });
    const run = evaluate([...base.facts, broken]);
    expect(run.missing).toEqual([broken.key]);
    expect(run.value(LINE_23)).toBeUndefined();
  });
});

/*
 * Law audit 8825-F1: "For each property, enter the number of days rented at
 * fair market value in column (d) and number of days with personal use in
 * column (e). For details, see section 280A"
 * (irs-8825-inst-2025::sec::allowable-codes-for-other-information::b01).
 */
describe("days and section 280A", () => {
  it("personal-use days: the property waits until its expenses are stated after any section 280A limit", () => {
    const cabin = propertyFact("cabin", {
      fairRentalDays: 100,
      personalUseDays: 100,
      expensesAfterSection280A: undefined,
    });
    const run = evaluate([...base.facts, cabin]);
    expect(run.missing).toEqual([cabin.key]);
    expect(run.value(LINE_23)).toBeUndefined();
  });

  it("an answer of false is asked again: the engine does not figure the entity's limit", () => {
    const cabin = propertyFact("cabin", {
      fairRentalDays: 100,
      personalUseDays: 100,
      expensesAfterSection280A: false,
    });
    expect(evaluate([...base.facts, cabin]).missing).toEqual([cabin.key]);
  });

  it("stated after the limit: the property prints", () => {
    const cabin = propertyFact("cabin", {
      fairRentalDays: 100,
      personalUseDays: 100,
      expensesAfterSection280A: true,
    });
    expect(evaluate([...base.facts, cabin]).missing).toEqual([]);
  });

  it.each([
    ["a count above 365", { fairRentalDays: 366, personalUseDays: 0 }],
    ["two counts that add to more than 365", { fairRentalDays: 300, personalUseDays: 100 }],
  ])("%s is asked again", (_, days) => {
    const odd = propertyFact("odd", { ...days, expensesAfterSection280A: true });
    expect(evaluate([...base.facts, odd]).missing).toEqual([odd.key]);
  });
});

describe("pages: four properties on page 1, four on each page 2", () => {
  const spec = FEDERAL_FORMS.find((candidate) => candidate.formId === FORM)!;

  it("gaidal's eight properties fit one page 2", () => {
    expect(spec.copies?.count(evaluate().result.filingInfo)).toBe(1);
  });

  it("thirteen properties: three page 2 copies; the third holds property M", () => {
    const extra = ["i", "j", "k", "l", "m"].map((slug) => propertyFact(`extra-${slug}`));
    const run = evaluate([...base.facts, ...extra]);
    expect(spec.copies?.count(run.result.filingInfo)).toBe(3);
    const copyOf = (index: number) => {
      const info = spec.copies!.select(run.result.filingInfo, index);
      const copy = evaluateForm(FORM, { ...run.result.ctx, filingInfo: info }, catalog);
      return (id: string) => {
        const found = copy.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
        return found?.ok ? found.value : undefined;
      };
    };
    expect(copyOf(1)("1.line.1_property_a_letter")).toBe("I");
    expect(copyOf(1)("1.line.properties_header_col_d")).toBe("L");
    expect(copyOf(2)("1.line.1_property_a_letter")).toBe("M");
    expect(copyOf(2)("1.line.1_property_b_letter")).toBeUndefined();
    // Line 20a adds the properties of every page.
    const rents = (propertyTemplate.value as EntityRentalPropertyValue).grossRents;
    const otherIncome = (propertyTemplate.value as EntityRentalPropertyValue).otherIncome ?? 0;
    expect(run.value("form-8825.0.line.20a_total_rental_income")).toBe(
      278085 + 5 * (rents + otherIncome),
    );
  });
});

describe("line 22b (face-page-1::b02)", () => {
  it("more than three sources: line 22b is unsupported, line 22a still adds them all", () => {
    const value = entityFact.value as { passThroughSources: unknown[] };
    const fourth = { name: "Fourth Partners", ein: "00-0048825", netRentalIncome: 1000 };
    const run = evaluate([
      ...base.facts.filter((fact) => fact.key !== ENTITY_RENTAL_ENTITY_KEY),
      {
        ...entityFact,
        value: { ...value, passThroughSources: [...value.passThroughSources, fourth] },
      },
    ]);
    expect(run.field("form-8825.0.line.22b_entity_1_name")).toMatchObject({ unsupported: true });
    expect(run.value("form-8825.0.line.22a_net_income_from_partnerships_estates_trusts")).toBe(
      5980,
    );
  });
});

describe("it sends nothing to the individual's return", () => {
  it("every other form is the same with and without Form 8825", () => {
    const withForm = evaluate();
    const without = evaluate(ownFacts, withoutDecision);
    expect(without.files(FORM)).toBe(false);
    expect(otherForms(withForm)).toEqual(otherForms(without));
  });

  it("no Schedule E and no Schedule 1 from the entity's rents", () => {
    const run = evaluate();
    expect([run.files("schedule-e"), run.files("schedule-1")]).toEqual([false, false]);
  });
});
