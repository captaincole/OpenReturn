/*
 * Form 8838-P on a whole return: who files, what each copy prints, the cases
 * the engine does not print, and that a return with no section 721(c)
 * contribution is unchanged. The synthetic nesune scenario is the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isSection721cContributionFactKey,
  makeBusinessPropertySaleFactKey,
  makeSection721cContributionFactKey,
  type Section721cContributionFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import {
  EQUIPMENT_CONTRIBUTION,
  PATENT_CONTRIBUTION,
} from "../../../scenarios/synthetic/nesune/contributions.js";
import { nesuneScenario as base } from "../../../scenarios/synthetic/nesune/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const FORM = "form-8838-p";
const otherFacts = base.facts.filter((fact) => !isSection721cContributionFactKey(fact.key));
const template = base.facts.find((fact) => isSection721cContributionFactKey(fact.key))!;

const contribution = (
  slug: string,
  value: Partial<Section721cContributionFactValue> = {},
  from: Section721cContributionFactValue = PATENT_CONTRIBUTION,
): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeSection721cContributionFactKey(slug),
  value: { ...from, ...value },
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
    filing: { id: "form-8838-p-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = FORM) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = FORM) => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  const numbers = (formId: string) =>
    new Map(
      (result.forms.get(formId)?.fields ?? []).map((each) => [
        each.fieldId,
        each.result.ok ? each.result.value : undefined,
      ]),
    );
  return { files, field, value, numbers, pending: pendingInputs(result).pendingFacts };
}

const one = (value: Partial<Section721cContributionFactValue> = {}) =>
  evaluate([...otherFacts, contribution("c", value)]);

describe("Form 8838-P who files", () => {
  it("a contribution that files this year files the form", () => {
    expect(evaluate(base.facts).files(FORM)).toBe(true);
    expect(one().files(FORM)).toBe(true);
  });

  it("no contribution fact: the form does not file", () => {
    expect(evaluate(otherFacts).files(FORM)).toBe(false);
  });

  it("a contribution that files no form this year (a 2022 gain deferral contribution) files none", () => {
    expect(one({ contributionDate: "2022-03-01", partnershipYearEnd: "12-31" }).files(FORM)).toBe(
      false,
    );
  });

  it("the decision wins both ways; with no contribution to print, line 5 is a gap", () => {
    const off = evaluate(base.facts, withDecision("decisions.scope.must_file_8838_p", false));
    expect(off.files(FORM)).toBe(false);
    const on = evaluate(otherFacts, withDecision("decisions.scope.must_file_8838_p", true));
    expect(on.files(FORM)).toBe(true);
    expect(on.field("0.line.5a_date_of_contribution")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(on.value("0.header.identifying_number")).toBe("400-00-8838");
  });

  it("a contribution missing an answer files, waits, and is listed", () => {
    const run = one({ partnershipName: "" });
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toContain(makeSection721cContributionFactKey("c"));
    expect(run.value("0.line.5a_date_of_contribution")).toBeUndefined();
  });

  it("a 2024 gain deferral contribution waiting for the partnership's year end files and waits", () => {
    const run = one({ contributionDate: "2024-08-01", partnershipYearEnd: undefined });
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toContain(makeSection721cContributionFactKey("c"));
  });

  it("a recognized-gain contribution waits for the five-year lookback answer, and does not file when false", () => {
    const waiting = one({
      properties: [{ description: "Equipment", gainDeferralMethod: false }],
    });
    expect(waiting.files(FORM)).toBe(true);
    expect(waiting.pending).toContain(makeSection721cContributionFactKey("c"));
    const outsideWindow = one({
      properties: [{ description: "Equipment", gainDeferralMethod: false }],
      withinFivePartnershipYearsOfPriorGainDeferral: false,
    });
    expect(outsideWindow.files(FORM)).toBe(false);
  });
});

describe("Form 8838-P header", () => {
  it("both spouses on a joint return, the taxpayer's SSN, the spouse's SSN and the address", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.header.consenting_taxpayer_names")).toBe("Nesune Valdane & Teodor Valdane");
    expect(run.value("0.header.identifying_number")).toBe("400-00-8838");
    expect(run.value("0.header.spouse_ssn")).toBe("400-00-8839");
    expect(run.value("0.header.street_address")).toBe("2210 Cedar Hollow Lane Apt 3B");
    expect(run.value("0.header.city_state_zip")).toBe("Bellevue, WA 98004");
  });

  it("a return that is not joint leaves the spouse's SSN blank", () => {
    const run = evaluate(
      base.facts,
      withDecision("decisions.scope.filing_status", "married_filing_separately"),
    );
    expect(run.value("0.header.consenting_taxpayer_names")).toBe("Nesune Valdane");
    expect(run.value("0.header.spouse_ssn")).toBeUndefined();
  });
});

describe("Form 8838-P copies", () => {
  const spec = getFormSpec(FORM);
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
        form.fields.map((each) => [
          each.fieldId.slice(FORM.length + 1),
          each.result.ok ? each.result.value : undefined,
        ]),
      );
    });
  }

  it("one copy for each contribution, in the order recorded", () => {
    const forms = copies(base.facts);
    expect(forms.map((form) => form.get("0.line.5a_date_of_contribution"))).toEqual([
      "03/14/2025",
      "10/06/2025",
    ]);
  });

  it("the patent's copy: line 1a, both parts; line 1b blank", () => {
    const [patent] = copies(base.facts);
    expect(patent?.get("0.line.1a_deferral_assess_by_year")).toBe("2033");
    expect(patent?.get("0.line.1a_allocation_year_end_year")).toBe("2025");
    expect(patent?.get("0.line.1a_allocation_assess_by_year")).toBe("2031");
    expect(patent?.get("0.line.1b_assess_by_year")).toBeUndefined();
  });

  it("the equipment's copy: line 1b only, 60 months after December 31, 2025", () => {
    const [, equipment] = copies(base.facts);
    expect(equipment?.get("0.line.1a_deferral_tax_year_end_year")).toBeUndefined();
    expect(equipment?.get("0.line.1a_allocation_year_end_year")).toBeUndefined();
    expect(equipment?.get("0.line.1b_year_end_month")).toBe("12");
    expect(equipment?.get("0.line.1b_year_end_day")).toBe("31");
    expect(equipment?.get("0.line.1b_year_end_year")).toBe("2025");
    expect(equipment?.get("0.line.1b_assess_by_year")).toBe("2030");
    expect(equipment?.get("0.line.5b_property_description_line_1")).toBe(
      "Raman spectrometer and calibration bench, lab equipment (gain",
    );
    expect(equipment?.get("0.line.5b_property_description_line_2")).toBe(
      "deferral method not applied)",
    );
  });

  it("a description longer than line 5b's two rows is a gap", () => {
    const facts = [
      ...otherFacts,
      contribution("long", {
        properties: [{ description: "word ".repeat(60), gainDeferralMethod: true }],
      }),
    ];
    const [form] = copies(facts);
    expect(form?.get("0.line.5b_property_description_line_1")).toBeUndefined();
    expect(form?.get("0.line.5a_date_of_contribution")).toBe("03/14/2025");
  });

  it("an initial mixed contribution lists both properties on line 5b with line 1a only and line 1b blank", () => {
    const facts = [
      ...otherFacts,
      contribution("mixed", {
        properties: [
          { description: "Patent", gainDeferralMethod: true },
          { description: "Equipment", gainDeferralMethod: false },
        ],
        withinFivePartnershipYearsOfPriorGainDeferral: false,
      }),
    ];
    const [form] = copies(facts);
    expect(form?.get("0.line.1a_deferral_assess_by_year")).toBe("2033");
    expect(form?.get("0.line.1a_allocation_assess_by_year")).toBe("2031");
    expect(form?.get("0.line.1b_year_end_year")).toBeUndefined();
    expect(form?.get("0.line.1b_assess_by_year")).toBeUndefined();
    expect(form?.get("0.line.5b_property_description_line_1")).toBe(
      "Patent (gain deferral method applied); Equipment (gain deferral",
    );
    expect(form?.get("0.line.5b_property_description_line_2")).toBe("method not applied)");
  });
});

describe("Form 8838-P changes no other form", () => {
  it("removing the contributions leaves every other form's values the same", () => {
    const withForm = evaluate(base.facts);
    const without = evaluate(otherFacts);
    for (const formId of ["form-1040", "schedule-1", "schedule-d", "form-4797"]) {
      expect(without.numbers(formId)).toEqual(withForm.numbers(formId));
    }
  });

  it("Form 8838-P reads no sale: without the equipment's Form 4797 fact it files the same two copies", () => {
    const noSale = base.facts.filter(
      (fact) => fact.key !== makeBusinessPropertySaleFactKey("spectrometer"),
    );
    const filingInfo = resolveFilingInfo({
      facts: noSale.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    expect(filingInfo.form8838PCopies?.map((copy) => copy.contribution.value.properties)).toEqual([
      PATENT_CONTRIBUTION.properties,
      EQUIPMENT_CONTRIBUTION.properties,
    ]);
  });
});
