/*
 * Form 8867 on a whole return: who files, what it asks, the boxes the return
 * settles (Part I, lines 2, 7, 7a, 8 and 11) and "no facts, nothing
 * changes". The synthetic maigan scenario is the base: a paid preparer
 * claims the EIC, the child tax credits, the AOTC and head of household for
 * a widow with a son and a daughter in college, after an earlier EIC denial.
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  CA_EITC_DUE_DILIGENCE_KEYS,
  EIC_KEYS,
  FORM_8867_KEYS,
  makeBusinessFactKey,
  makeDependentFactKey,
  makeEducationCreditStudentFactKey,
  type BusinessFactValue,
  type Form8867AnswersFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { maiganScenario as base } from "../../../scenarios/synthetic/maigan/index.js";

/* Each case evaluates whole returns synchronously: yield to the event loop first. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const { preparer: PREPARER_KEY, answers: ANSWERS_KEY } = FORM_8867_KEYS;
const ANSWERS = base.facts.find((fact) => fact.key === ANSWERS_KEY)!
  .value as Form8867AnswersFactValue;
const TAVI = makeDependentFactKey("tavi");
const RHEA_STUDENT = makeEducationCreditStudentFactKey("rhea");

const row = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The base facts with some replaced (in their own category); null leaves a key unstated. */
function withFacts(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts.filter((fact) => !(fact.key in changes));
  const categoryOf = (key: string) =>
    base.facts.find((fact) => fact.key === key)?.category ?? "other";
  const added = Object.entries(changes)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => row(key, value, categoryOf(key)));
  return [...kept, ...added, ...extra];
}

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8867-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-8867");
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const field = (id: string) => form?.fields.find((each) => each.fieldId === `form-8867.${id}`);
  const line = (id: string) => {
    const found = field(id);
    return found?.result.ok ? found.result.value : undefined;
  };
  /* The checked box of a question, by its suffix; undefined when none is checked. */
  const checked = (prefix: string) =>
    ["yes", "no", "na"].find((choice) => line(`${prefix}_${choice}`) === true);
  const valuesOf = () =>
    [...result.forms]
      .filter(([formId]) => formId !== "form-8867")
      .map(([formId, each]) => [
        formId,
        each.mustFile.ok && each.mustFile.value,
        each.fields.map((one) => [one.fieldId, JSON.stringify(one.result)]),
      ]);
  return { files, line, checked, field, missing: form?.missingInputs ?? [], valuesOf };
}

describe("Form 8867 who files (irs-8867-inst-2025::sec::general-instructions::b01)", () => {
  it("files for a paid preparer's return that claims all four benefits", () => {
    const { files, missing, line } = evaluate(base.facts);
    expect(files).toBe(true);
    expect(missing).toEqual([]);
    expect(line("0.header.taxpayer_name")).toBe("Maigan Harrowmere");
    expect(line("0.header.preparer_tin")).toBe("P00088671");
  });

  it("files no Form 8867 for a self-prepared return, and nothing else changes", () => {
    const self = evaluate(withFacts({ [PREPARER_KEY]: null, [ANSWERS_KEY]: null }));
    expect(self.files).toBe(false);
    expect(self.valuesOf()).toEqual(evaluate(base.facts).valuesOf());
  });

  it("follows the explicit decision", () => {
    const decided = evaluate(base.facts, withDecision("decisions.scope.must_file_8867", false));
    expect(decided.files).toBe(false);
  });

  it("leaves the return when no box ends up checked (single, no credit)", () => {
    const facts = withFacts({
      [TAVI]: null,
      [makeDependentFactKey("rhea")]: null,
      [RHEA_STUDENT]: null,
    });
    const { files, missing } = evaluate(
      facts.filter((fact) => fact.category !== "education"),
      withDecision("decisions.scope.filing_status", "single"),
    );
    expect(files).toBe(false);
    expect(missing).toEqual([]);
  });
});

describe("Form 8867 asks for the preparer's answers, never defaults them", () => {
  it("asks for the answers while they are not stated, and leaves every question blank", () => {
    const { missing, line, checked } = evaluate(withFacts({ [ANSWERS_KEY]: null }));
    expect(missing).toEqual([ANSWERS_KEY]);
    expect(checked("0.line.1_info_from_taxpayer")).toBeUndefined();
    expect(line("0.line.1_info_from_taxpayer_yes")).toBeUndefined();
    expect(checked("1.line.15_certify_answers_true")).toBeUndefined();
    // Part I's boxes are the return's, not the preparer's.
    expect(line("0.line.credit_claimed_eic")).toBe(true);
  });

  it("asks again while a question this return reaches is not answered", () => {
    const { missing, checked } = evaluate(
      withFacts({ [ANSWERS_KEY]: { ...ANSWERS, aotcSubstantiationProvided: undefined } }),
    );
    expect(missing).toEqual([ANSWERS_KEY]);
    expect(checked("1.line.13_aotc_substantiation_provided")).toBeUndefined();
  });

  it("asks for the preparer while neither preparer fact is stated", () => {
    const { missing, line } = evaluate(withFacts({ [PREPARER_KEY]: null }));
    expect(missing).toEqual([PREPARER_KEY]);
    expect(line("0.header.preparer_name")).toBeUndefined();
  });

  it("reads FTB 3596's preparer when Form 8867's is not stated, so a preparer is stated once", () => {
    const caPreparer = {
      name: "Joren Aldwick",
      ptin: "P00088671",
      licenseType: "ea",
      licenseNumber: "EA-1",
    };
    const { missing, line } = evaluate(
      withFacts({ [PREPARER_KEY]: null, [CA_EITC_DUE_DILIGENCE_KEYS.preparer]: caPreparer }),
    );
    expect(missing).toEqual([]);
    expect(line("0.header.preparer_name")).toBe("Joren Aldwick");
  });

  it("prints a No as the preparer states it", () => {
    const { checked } = evaluate(
      withFacts({ [ANSWERS_KEY]: { ...ANSWERS, satisfiedKnowledge: false } }),
    );
    expect(checked("0.line.3_knowledge_requirement")).toBe("no");
  });
});

describe("Form 8867 lines the return settles", () => {
  it("checks every Part I box the return claims, and prints the TIN with dashes on the PDF", () => {
    const { line } = evaluate(base.facts);
    expect(line("0.line.credit_claimed_eic")).toBe(true);
    expect(line("0.line.credit_claimed_ctc_actc_odc")).toBe(true);
    expect(line("0.line.credit_claimed_aotc")).toBe(true);
    expect(line("0.line.credit_claimed_hoh")).toBe(true);
    expect(line("0.header.taxpayer_tin")).toBe("400008867");
  });

  it("checks line 7a Yes when Form 8862 is attached, and skips it with no denial", () => {
    expect(evaluate(base.facts).checked("0.line.7a_completed_form_8862")).toBe("yes");
    const noDenial = evaluate(withFacts({ [EIC_KEYS.deniedInEarlierYear]: false }));
    expect(noDenial.checked("0.line.7a_completed_form_8862")).toBeUndefined();
    expect(noDenial.line("0.line.7a_completed_form_8862_yes")).toBeUndefined();
  });

  it("checks line 8's N/A with no Schedule C, and the preparer's answer with one", () => {
    expect(evaluate(base.facts).checked("0.line.8_schedule_c_questions")).toBe("na");
    const business: BusinessFactValue = {
      owner: "taxpayer",
      activity: "House cleaning",
      code: "561720",
      name: "Harrowmere Cleaning",
      address: { street: "1912 Sagebrush Court", city: "Amarillo", state: "TX", zip: "79106" },
      accountingMethod: "cash",
      materiallyParticipated: true,
      startedThisYear: false,
      paymentsRequire1099: false,
      sellsGoods: false,
      grossReceipts: 3000,
      expenses: { supplies: 400 },
      allInvestmentAtRisk: true,
      specifiedService: false,
      w2WagesPaid: 0,
      qualifiedPropertyUbia: 0,
    };
    const businessRow = row(
      makeBusinessFactKey("harrowmere-cleaning"),
      business,
      "self_employment",
    );
    const withBusiness = evaluate(withFacts({}, [businessRow]));
    expect(withBusiness.missing).toEqual([ANSWERS_KEY]);
    const answered = evaluate(
      withFacts({ [ANSWERS_KEY]: { ...ANSWERS, askedScheduleCQuestions: true } }, [businessRow]),
    );
    expect(answered.missing).toEqual([]);
    expect(answered.checked("0.line.8_schedule_c_questions")).toBe("yes");
  });

  it("skips Part III when the credit for other dependents is limited to 0", () => {
    // With Tavi gone, Rhea's $500 is limited to the tax the AOTC leaves: nothing.
    const { checked, line } = evaluate(withFacts({ [TAVI]: null }));
    expect(line("0.line.credit_claimed_ctc_actc_odc")).toBe(false);
    expect(checked("1.line.10_qualifying_person_dependent")).toBeUndefined();
    expect(checked("1.line.11_explained_ctc_residency_rule")).toBeUndefined();
  });

  it("checks line 11's N/A when the return claims only the credit for other dependents", () => {
    const wages = { box1: 60000, box3: 60000, box5: 60000 };
    const facts = withFacts({ [TAVI]: null }).map((fact) =>
      fact.category === "wages"
        ? { ...fact, value: { ...(fact.value as object), ...wages } }
        : fact,
    );
    const { checked, line } = evaluate(facts);
    expect(line("0.line.credit_claimed_ctc_actc_odc")).toBe(true);
    expect(checked("1.line.10_qualifying_person_dependent")).toBe("yes");
    expect(checked("1.line.11_explained_ctc_residency_rule")).toBe("na");
  });

  it("checks lines 2, 7 and 7a N/A and skips Parts II to IV for head of household alone", () => {
    // Tavi stays her qualifying person for head of household; she released his credits to his father.
    const tavi = base.facts.find((fact) => fact.key === TAVI)!.value as object;
    const released = { ...tavi, releasedToNoncustodialParent: true };
    const wages = { box1: 150000, box3: 150000, box5: 150000 };
    const changes = {
      [TAVI]: released,
      [makeDependentFactKey("rhea")]: null,
      [RHEA_STUDENT]: null,
    };
    const hohOnly = (extra: Record<string, unknown>) =>
      withFacts({ ...changes, ...extra })
        .map((fact) =>
          fact.key.startsWith("employer.") || fact.category === "wages"
            ? { ...fact, value: { ...(fact.value as object), ...wages } }
            : fact,
        )
        .filter((fact) => fact.category !== "education");
    const { files, checked, line } = evaluate(hohOnly({}));
    // With no earlier denial, the face's arrow skips line 7a although line 7 is N/A.
    const noDenial = evaluate(hohOnly({ [EIC_KEYS.deniedInEarlierYear]: false }));
    expect(noDenial.checked("0.line.7_credits_previously_disallowed")).toBe("na");
    expect(noDenial.checked("0.line.7a_completed_form_8862")).toBeUndefined();
    expect(files).toBe(true);
    expect(line("0.line.credit_claimed_hoh")).toBe(true);
    expect(line("0.line.credit_claimed_eic")).toBe(false);
    expect(checked("0.line.2_completed_credit_worksheets")).toBe("na");
    expect(checked("0.line.7_credits_previously_disallowed")).toBe("na");
    expect(checked("0.line.7a_completed_form_8862")).toBe("na");
    expect(checked("1.line.9a_eic_eligibility_determined")).toBeUndefined();
    expect(checked("1.line.13_aotc_substantiation_provided")).toBeUndefined();
    expect(checked("1.line.14_hoh_eligibility_determined")).toBe("yes");
  });
});
