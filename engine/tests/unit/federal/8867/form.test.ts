/*
 * Form 8867 on a whole return: who files, what it asks, the boxes the return
 * settles (Part I, lines 2, 7, 7a, 8 and 11) and "no facts, nothing
 * changes". The synthetic maigan scenario is the base: a paid preparer
 * claims the EIC, the child tax credits, the AOTC and head of household for
 * a widow with a son and a daughter in college, after an earlier EIC denial.
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_EITC_DUE_DILIGENCE_KEYS,
  EDUCATION_CREDIT_KEYS,
  EIC_KEYS,
  FORM_8862_KEYS,
  FORM_8867_KEYS,
  GAMBLING_KEYS,
  makeBusinessFactKey,
  makeDependentFactKey,
  makeDividendFactKey,
  makeEducationCreditStudentFactKey,
  makeForeignEarnedIncomeFactKey,
  makeInterestFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type ForeignEarnedIncomeFactValue,
  type Form8867AnswersFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { bairScenario } from "../../../scenarios/synthetic/bair/index.js";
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

  it("asks for the preparer even when FTB 3596's preparer is stated (8867-F10)", () => {
    const caPreparer = {
      name: "Joren Aldwick",
      ptin: "P00088671",
      licenseType: "ea",
      licenseNumber: "EA-1",
    };
    const { missing, line } = evaluate(
      withFacts({ [PREPARER_KEY]: null, [CA_EITC_DUE_DILIGENCE_KEYS.preparer]: caPreparer }),
    );
    expect(missing).toEqual([PREPARER_KEY]);
    expect(line("0.header.preparer_name")).toBeUndefined();
    expect(line("0.header.preparer_tin")).toBeUndefined();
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

  it("unchecks AOTC and settles HOH-only N/A / form exit when MAGI phases out AOTC at line 4 = 0 (8867-F1)", () => {
    const tavi = base.facts.find((fact) => fact.key === TAVI)!.value as object;
    const hohFacts = withFacts(
      {
        [TAVI]: { ...tavi, releasedToNoncustodialParent: true },
        [makeDependentFactKey("rhea")]: null,
      },
      [row(GAMBLING_KEYS.winningsNotOnW2G, 60_000)],
    );
    const hohRun = evaluate(hohFacts);
    expect(hohRun.files).toBe(true);
    expect(hohRun.line("0.line.credit_claimed_aotc")).toBe(false);
    expect(hohRun.checked("0.line.2_completed_credit_worksheets")).toBe("na");
    expect(hohRun.checked("0.line.7_credits_previously_disallowed")).toBe("na");
    expect(hohRun.checked("0.line.7a_completed_form_8862")).toBe("na");
    expect(hohRun.checked("1.line.13_aotc_substantiation_provided")).toBeUndefined();

    const singleFacts = withFacts(
      {
        [TAVI]: null,
        [makeDependentFactKey("rhea")]: null,
      },
      [row(GAMBLING_KEYS.winningsNotOnW2G, 60_000)],
    );
    const singleRun = evaluate(
      singleFacts,
      withDecision("decisions.scope.filing_status", "single"),
    );
    expect(singleRun.files).toBe(false);
    expect(singleRun.missing).toEqual([]);
  });

  it("unchecks AOTC when an under-24 filer has no refundable AOTC and $0 tax liability (8867-F2)", () => {
    const wages = { box1: 15_000, box3: 15_000, box5: 15_000 };
    const refundAnswers = row(
      EDUCATION_CREDIT_KEYS.refundAnswers,
      {
        fullTimeStudent: true,
        earnedIncomeLessThanHalfOfSupport: true,
        parentAlive: true,
      },
      "education",
    );
    const zeroTaxFacts = withFacts(
      {
        "identity.dob": "05/10/2004",
        [TAVI]: null,
        [EIC_KEYS.barredByIrs]: true,
      },
      // At 21 Form 1040 asks whether someone can claim the filer (claimable-1); no one can.
      [refundAnswers, row(CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false, "other")],
    ).map((fact) =>
      fact.category === "wages"
        ? { ...fact, value: { ...(fact.value as object), ...wages } }
        : fact,
    );
    const hohRun = evaluate(zeroTaxFacts);
    expect(hohRun.files).toBe(true);
    expect(hohRun.line("0.line.credit_claimed_aotc")).toBe(false);
    expect(hohRun.checked("0.line.2_completed_credit_worksheets")).toBe("na");
    expect(hohRun.checked("0.line.7_credits_previously_disallowed")).toBe("na");
    expect(hohRun.checked("1.line.13_aotc_substantiation_provided")).toBeUndefined();

    const singleRun = evaluate(
      zeroTaxFacts,
      withDecision("decisions.scope.filing_status", "single"),
    );
    expect(singleRun.files).toBe(false);
    expect(singleRun.missing).toEqual([]);
  });

  it("unchecks CTC and leaves the return when Form 2555 bars ACTC and line 14 is 0 (8867-F3)", () => {
    const w2Key = makeW2FactKey("brightwater-freight");
    const feieKey = makeForeignEarnedIncomeFactKey("taxpayer");
    const feie = bairScenario.facts.find((fact) => fact.key === feieKey)!
      .value as ForeignEarnedIncomeFactValue;
    const {
      noncash: _noncash,
      allowances: _allowances,
      otherIncome: _otherIncome,
      excludableMealsAndLodging: _meals,
      housing: _housing,
      ...baseFeie
    } = feie;
    const w2 = bairScenario.facts.find((fact) => fact.key === w2Key)!.value as object;
    const interestKey = makeInterestFactKey("gulfline-savings");
    const dividendKey = makeDividendFactKey("harborview-index");
    const preparerFact = base.facts.find((fact) => fact.key === PREPARER_KEY)!;
    const answersFact = base.facts.find((fact) => fact.key === ANSWERS_KEY)!;
    const bairFacts: TaxFactRow[] = [
      ...bairScenario.facts
        .filter((fact) => fact.key !== interestKey && fact.key !== dividendKey)
        .map((fact) => {
          if (fact.key === w2Key)
            return { ...fact, value: { ...w2, box1: 80_000, box3: 80_000, box5: 80_000 } };
          if (fact.key === feieKey) return { ...fact, value: { ...baseFeie, wages: 80_000 } };
          return fact;
        }),
      preparerFact,
      answersFact,
    ];
    const singleBairDecisions = [
      ...bairScenario.decisions.filter(
        (each) => each.decisionKey !== "decisions.scope.filing_status",
      ),
      decisionRow({
        userId: bairScenario.userId,
        taxYear: bairScenario.taxYear,
        key: "decisions.scope.filing_status",
        decision: "single",
        rationale: "t",
      }),
    ];
    const result = evaluateScenario({
      filing: { id: "form-8867-bair-test", taxYear: bairScenario.taxYear },
      facts: bairFacts,
      decisions: singleBairDecisions,
      authEmail: null,
    });
    const form = result.forms.get("form-8867");
    expect(form?.mustFile.ok ? form.mustFile.value : undefined).toBe(false);
    expect(form?.missingInputs ?? []).toEqual([]);

    const hohResult = evaluateScenario({
      filing: { id: "form-8867-bair-hoh-test", taxYear: bairScenario.taxYear },
      facts: bairFacts,
      decisions: bairScenario.decisions,
      authEmail: null,
    });
    const hohForm = hohResult.forms.get("form-8867");
    const hohLine = (id: string) => {
      const found = hohForm?.fields.find((each) => each.fieldId === `form-8867.${id}`);
      return found?.result.ok ? found.result.value : undefined;
    };
    expect(hohForm?.mustFile.ok ? hohForm.mustFile.value : undefined).toBe(true);
    expect(hohLine("0.line.credit_claimed_ctc_actc_odc")).toBe(false);
    expect(hohLine("0.line.2_completed_credit_worksheets_na")).toBe(true);
    expect(hohLine("0.line.7_credits_previously_disallowed_na")).toBe(true);
  });

  it("handles Schedule 8812 line 18a partnership SE gap cleanly on Part I, lines 2/7, and line 7a (8867-F4)", () => {
    const k1: PartnershipK1FactValue = {
      form: "1065",
      entityName: "Harrowmere Partners LP",
      entityEin: "88-1000412",
      finalK1: false,
      amendedK1: false,
      boxes: [
        { box: "1", amount: 2_600 },
        { box: "14", code: "A", amount: 2_600 },
      ],
    };
    const holding: K1HoldingFactValue = {
      owner: "taxpayer",
      materiallyParticipated: true,
      allInvestmentAtRisk: true,
      partnershipBasisAtStart: 5_000,
    };
    const k1Rows = [
      row(makePartnershipK1FactKey("harrowmere-lp"), k1, "k1"),
      row(makeK1HoldingFactKey("harrowmere-lp"), holding, "k1"),
    ];
    const singleDecisions = withDecision("decisions.scope.filing_status", "single");

    // 1. Line 14 > 0 with line 12 > line 14 and line 18a unsupported: CTC box and line 7a still settle as claimed/Yes.
    const positiveLine14Facts = withFacts(
      {
        [ANSWERS_KEY]: ANSWERS,
        [EIC_KEYS.deniedInEarlierYear]: false,
        [FORM_8862_KEYS.ctcDeniedInEarlierYear]: true,
        [makeDependentFactKey("rhea")]: null,
        [RHEA_STUDENT]: null,
      },
      k1Rows,
    ).filter((fact) => fact.category !== "education");
    const positiveRun = evaluate(positiveLine14Facts, singleDecisions);
    expect(positiveRun.line("0.line.credit_claimed_ctc_actc_odc")).toBe(true);
    expect(positiveRun.checked("0.line.7a_completed_form_8862")).toBe("yes");
    expect(positiveRun.checked("0.line.2_completed_credit_worksheets")).toBe("yes");
    expect(positiveRun.checked("0.line.7_credits_previously_disallowed")).toBe("yes");

    // 2. Line 14 === 0 with line 18a unsupported and only CTC denied: credit box and line 7a propagate behindGap; lines 2 and 7 stay Yes.
    const lowWages = { box1: 10_000, box3: 10_000, box5: 10_000 };
    const zeroLine14Facts = positiveLine14Facts.map((fact) =>
      fact.category === "wages"
        ? { ...fact, value: { ...(fact.value as object), ...lowWages } }
        : fact,
    );
    const zeroRun = evaluate(zeroLine14Facts, singleDecisions);
    expect(zeroRun.field("0.line.credit_claimed_ctc_actc_odc")?.result).toMatchObject({
      ok: false,
      behindGap: { fieldId: "schedule-8812.1.line.18a_earned_income" },
    });
    expect(zeroRun.field("0.line.7a_completed_form_8862_yes")?.result).toMatchObject({
      ok: false,
      behindGap: { fieldId: "schedule-8812.1.line.18a_earned_income" },
    });
    expect(zeroRun.checked("0.line.2_completed_credit_worksheets")).toBe("yes");
    expect(zeroRun.checked("0.line.7_credits_previously_disallowed")).toBe("yes");
    expect(zeroRun.missing).toEqual([]);

    // 3. Line 14 === 0 with line 18a unsupported, when EIC also triggers Form 8862: line 7a is Yes, not masked by CTC behindGap.
    const eicAlsoFacts = withFacts(
      {
        [ANSWERS_KEY]: ANSWERS,
        [EIC_KEYS.deniedInEarlierYear]: true,
        [FORM_8862_KEYS.ctcDeniedInEarlierYear]: true,
        [makeDependentFactKey("rhea")]: null,
        [RHEA_STUDENT]: null,
      },
      k1Rows,
    )
      .filter((fact) => fact.category !== "education")
      .map((fact) =>
        fact.category === "wages"
          ? { ...fact, value: { ...(fact.value as object), ...lowWages } }
          : fact,
      );
    const eicAlsoRun = evaluate(eicAlsoFacts, singleDecisions);
    expect(eicAlsoRun.checked("0.line.7a_completed_form_8862")).toBe("yes");
    expect(eicAlsoRun.checked("0.line.2_completed_credit_worksheets")).toBe("yes");
    expect(eicAlsoRun.checked("0.line.7_credits_previously_disallowed")).toBe("yes");
  });
});
