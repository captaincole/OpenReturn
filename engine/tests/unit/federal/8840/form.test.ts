/*
 * Form 8840 on a whole return: who files, what each part prints, the cases the
 * engine does not print (next to Form 1040, line 11 No, a fifth bank), and that
 * a return with no closer connection claim is unchanged. The synthetic ila
 * scenario is the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  EXPATRIATION_GENERAL_KEY,
  SPOUSE_KEYS,
  isCloserConnectionFactKey,
  makeCloserConnectionFactKey,
  type CloserConnectionFactValue,
  type ExpatriationGeneralValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { ilaScenario as base } from "../../../scenarios/synthetic/ila/index.js";
import { wrenScenario } from "../../../scenarios/synthetic/wren/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const otherFacts = base.facts.filter((fact) => !isCloserConnectionFactKey(fact.key));
const template = base.facts.find((fact) => isCloserConnectionFactKey(fact.key))!;
const baseValue = template.value as CloserConnectionFactValue;
const TAXPAYER_KEY = makeCloserConnectionFactKey("taxpayer");

const claim = (
  value: Partial<CloserConnectionFactValue> = {},
  owner: "taxpayer" | "spouse" = "taxpayer",
): TaxFactRow => ({
  ...template,
  id: `f-closer-${owner}`,
  key: makeCloserConnectionFactKey(owner),
  value: { ...baseValue, ...value },
});

const withClaim = (value: Partial<CloserConnectionFactValue> = {}) => [...otherFacts, claim(value)];

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

const withoutDecision = (key: string): AIDecisionRow[] =>
  base.decisions.filter((each) => each.decisionKey !== key);

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8840-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-8840");
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `form-8840.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return { result, form, files, field, value, pending: pendingInputs(result) };
}

const UNSUPPORTED = { ok: false, unsupported: true };

describe("Form 8840 who files", () => {
  it("files by itself for ila: the claim meets the rules and no return is filed", () => {
    const run = evaluate(base.facts);
    expect(run.files).toBe(true);
    expect(run.result.forms.get("form-1040")?.mustFile).toMatchObject({ ok: true, value: false });
    expect(run.pending.pendingFacts).toEqual([]);
    expect(run.pending.pendingDecisions).toEqual([]);
  });

  it("files nothing with no claim", () => {
    expect(evaluate(otherFacts).files).toBe(false);
  });

  it("files nothing for line 6 Yes, LPR status, a U.S. tax home, 183 days, or the test not met", () => {
    expect(evaluate(withClaim({ appliedForGreenCard: true })).files).toBe(false);
    expect(evaluate(withClaim({ lawfulPermanentResident: true })).files).toBe(false);
    expect(evaluate(withClaim({ taxHomeInUnitedStates: true })).files).toBe(false);
    expect(evaluate(withClaim({ daysPresent2025: 183 })).files).toBe(false);
    expect(
      evaluate(withClaim({ daysPresent2025: 120, daysPresent2024: 120, daysPresent2023: 120 }))
        .files,
    ).toBe(false);
  });

  it("files nothing when expatriation.general shows LPR status during 2025, but allows pre-2025 relinquishment or other spouse", () => {
    const expatFact = (value: ExpatriationGeneralValue): TaxFactRow => ({
      ...template,
      id: "f-expat",
      category: "foreign",
      key: EXPATRIATION_GENERAL_KEY,
      value,
    });
    const lprBase: ExpatriationGeneralValue = {
      status: "long_term_resident",
      expatriationDate: "2025-04-15",
      mailingAddress: ["100 King St, Toronto, ON"],
      citizenships: [{ country: "Canada", date: "1971-07-14" }],
      lawfulPermanentResidentDate: "2015-01-10",
      greenCardRelinquishedDate: "2025-04-15",
    };
    expect(evaluate([...base.facts, expatFact(lprBase)]).files).toBe(false);
    expect(
      evaluate([
        ...base.facts,
        expatFact({
          ...lprBase,
          expatriationDate: "2023-06-01",
          greenCardRelinquishedDate: "2023-06-01",
        }),
      ]).files,
    ).toBe(true);
    expect(evaluate([...base.facts, expatFact({ ...lprBase, person: "spouse" })]).files).toBe(true);
  });

  it("a missing lawfulPermanentResident answer files the form and asks for the claim again", () => {
    const withoutLpr = { ...baseValue } as Record<string, unknown>;
    delete withoutLpr.lawfulPermanentResident;
    const run = evaluate([...otherFacts, { ...template, value: withoutLpr }]);
    expect(run.files).toBe(true);
    expect(run.form?.missingInputs).toEqual([TAXPAYER_KEY]);
  });

  it("the decision wins both ways", () => {
    expect(evaluate(base.facts, withDecision("decisions.scope.must_file_8840", false)).files).toBe(
      false,
    );
    const forced = evaluate(
      withClaim({ daysPresent2025: 190 }),
      withDecision("decisions.scope.must_file_8840", true),
    );
    expect(forced.files).toBe(true);
    expect(forced.value("0.line.5_days_present_2025")).toBe(190);
  });

  it("the decision with no claim makes every field a gap", () => {
    const run = evaluate(otherFacts, withDecision("decisions.scope.must_file_8840", true));
    expect(run.files).toBe(true);
    expect(run.field("0.header.first_name")).toMatchObject(UNSUPPORTED);
    expect(run.field("1.line.30_health_plan_country")).toMatchObject(UNSUPPORTED);
  });

  it("a missing answer files the form and asks for the claim again", () => {
    const { passportNumbers: _, ...missing } = baseValue;
    const run = evaluate([...otherFacts, { ...template, value: missing }]);
    expect(run.files).toBe(true);
    expect(run.form?.missingInputs).toEqual([TAXPAYER_KEY]);
    expect(run.pending.pendingFacts).toContain(TAXPAYER_KEY);
  });

  it("sent by itself, the address in the country of residence is needed", () => {
    const run = evaluate(withClaim({ addressInCountryOfResidence: undefined }));
    expect(run.form?.missingInputs).toEqual([TAXPAYER_KEY]);
  });
});

describe("Form 8840 and Form 1040 exclude each other", () => {
  it("next to a Form 1040 every field is the Form 1040-NR gap", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_federal", true));
    expect(run.files).toBe(true);
    const fields = run.form?.fields ?? [];
    expect(fields).toHaveLength(62);
    for (const each of fields) expect(each.result).toMatchObject(UNSUPPORTED);
    const reason = (run.field("0.line.2_citizenship_countries") as { reason: string }).reason;
    expect(reason).toContain("Form 1040-NR");
  });

  it("while the federal return is not decided, the addresses wait and the decision is asked", () => {
    const run = evaluate(base.facts, withoutDecision("decisions.scope.must_file_federal"));
    expect(run.files).toBe(true);
    expect(run.form?.missingInputs).toContain("decisions.scope.must_file_federal");
    expect(run.value("0.header.address_country_of_residence")).toBeUndefined();
    expect(run.value("0.line.2_citizenship_countries")).toBe("Canada");
  });
});

describe("Form 8840 Parts II and III", () => {
  it("one country: Part II prints and Part III is blank", () => {
    const run = evaluate(
      withClaim({
        taxHomeChanged: false,
        taxHome: "Lyon, France",
        closerConnectionCountry: "France",
      }),
    );
    expect(run.form?.missingInputs).toEqual([]);
    expect(run.value("0.line.7_tax_home_2025")).toBe("Lyon, France");
    expect(run.value("0.line.8_closer_connection_country")).toBe("France");
    expect(run.value("0.line.9_tax_home_jan_1")).toBeUndefined();
    expect(run.value("0.line.12_subject_to_resident_tax_yes")).toBeUndefined();
    expect(run.value("0.line.13_explanation")).toBeUndefined();
  });

  it("one country with no tax home stated: the claim is asked again", () => {
    const run = evaluate(withClaim({ taxHomeChanged: false }));
    expect(run.form?.missingInputs).toEqual([TAXPAYER_KEY]);
  });

  it("line 11 No is a gap: the explanation it asks for is an attachment", () => {
    const run = evaluate(withClaim({ closerConnectionToEach: false }));
    expect(run.field("0.line.11_closer_connection_each_country_no")).toMatchObject(UNSUPPORTED);
    expect(run.value("0.line.11_closer_connection_each_country_yes")).toBeUndefined();
  });

  const explanation = "Mexico taxes her only as a nonresident; she files no Mexican return.";

  it("line 12 No disqualifies a two-country claim, but prints the explanation when forced; lines 12 and 13 Yes leave it blank", () => {
    const disqualified = evaluate(
      withClaim({ subjectToResidentTax: false, foreignTaxExplanation: explanation }),
    );
    expect(disqualified.files).toBe(false);
    const forced = evaluate(
      withClaim({ subjectToResidentTax: false, foreignTaxExplanation: explanation }),
      withDecision("decisions.scope.must_file_8840", true),
    );
    expect(forced.files).toBe(true);
    expect(forced.value("0.line.12_subject_to_resident_tax_no")).toBe(true);
    expect(forced.value("0.line.13_filed_tax_returns_yes")).toBe(true);
    expect(forced.value("0.line.13_explanation")).toBe(explanation);
    const bothYes = evaluate(withClaim({ foreignTaxExplanation: explanation }));
    expect(bothYes.value("0.line.13_filed_tax_returns_yes")).toBe(true);
    expect(bothYes.value("0.line.13_explanation")).toBeUndefined();
  });

  it("line 13 No prints the explanation with line 12 Yes", () => {
    const no13 = evaluate(
      withClaim({ filedForeignReturns: false, foreignTaxExplanation: explanation }),
    );
    expect(no13.value("0.line.12_subject_to_resident_tax_yes")).toBe(true);
    expect(no13.value("0.line.13_filed_tax_returns_no")).toBe(true);
    expect(no13.value("0.line.13_filed_tax_returns_yes")).toBeUndefined();
    expect(no13.value("0.line.13_explanation")).toBe(explanation);
  });
});

describe("Form 8840 Part IV", () => {
  it("a fifth bank makes the four boxes of line 20 a gap", () => {
    const run = evaluate(withClaim({ bankLocations: ["A", "B", "C", "D", "E"] }));
    for (const box of ["a", "b", "c", "d"]) {
      expect(run.field(`1.line.20${box}_bank_location`)).toMatchObject(UNSUPPORTED);
    }
  });

  it("two banks fill boxes a and b, the left column", () => {
    const run = evaluate(withClaim({ bankLocations: ["Paris", "Lyon"] }));
    expect(run.value("1.line.20a_bank_location")).toBe("Paris");
    expect(run.value("1.line.20b_bank_location")).toBe("Lyon");
    expect(run.value("1.line.20c_bank_location")).toBeUndefined();
  });

  it("each follow-up prints only with the answer that asks for it", () => {
    const run = evaluate(
      withClaim({
        businessElsewhere: false,
        completedOtherUsForms: false,
        usSourceIncome: false,
        foreignHealthPlan: false,
        noHealthPlanExplanation: "Mexico's plan covers residents after two years.",
      }),
    );
    expect(run.form?.missingInputs).toEqual([]);
    expect(run.value("1.line.21_business_elsewhere_no")).toBe(true);
    expect(run.value("1.line.21_business_location")).toBeUndefined();
    expect(run.value("1.line.25c_other_us_forms_listed")).toBeUndefined();
    expect(run.value("1.line.28_us_income_type")).toBeUndefined();
    expect(run.value("1.line.30_health_plan_country")).toBeUndefined();
    expect(run.value("1.line.30_no_health_plan_explanation")).toContain("two years");
  });
});

describe("Form 8840 copies", () => {
  const spec = getFormSpec("form-8840");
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

  it("a spouse's claim sent with the taxpayer's prints on a second copy", () => {
    const spouseName = (key: string, value: string): TaxFactRow => ({
      ...template,
      id: `f-${key}`,
      category: "identity",
      key,
      value,
    });
    const forms = copies([
      ...otherFacts,
      spouseName(SPOUSE_KEYS.firstName, "Tomas"),
      spouseName(SPOUSE_KEYS.lastName, "Brannagh"),
      claim(),
      claim({ passportNumbers: "AX401883" }, "spouse"),
    ]);
    expect(forms.map((form) => form.get("form-8840.0.header.first_name"))).toEqual([
      "Ila R",
      "Tomas",
    ]);
    expect(forms[1]!.get("form-8840.0.line.4_passport_numbers")).toBe("AX401883");
  });
});

describe("Form 8840 changes nothing else", () => {
  it("a return with no claim does not file the form", () => {
    const run = evaluateScenario({
      filing: { id: "wren", taxYear: wrenScenario.taxYear },
      facts: wrenScenario.facts,
      decisions: wrenScenario.decisions,
      authEmail: null,
    });
    expect(run.forms.get("form-8840")?.mustFile).toMatchObject({ ok: true, value: false });
  });
});
