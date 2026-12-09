/*
 * Form 8843 on a whole return: who files, the part each claim fills, the
 * limits, the gap for a return the engine does not prepare, the copies, and
 * that a return with no claim is unchanged. The synthetic easar scenario is
 * the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  EXEMPT_INDIVIDUAL_FACT_KEYS,
  type ExemptIndividualFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { easarScenario as base } from "../../../scenarios/synthetic/easar/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const TAXPAYER = EXEMPT_INDIVIDUAL_FACT_KEYS.taxpayer;
const SPOUSE = EXEMPT_INDIVIDUAL_FACT_KEYS.spouse;
const template = base.facts.find((fact) => fact.key === TAXPAYER)!;
const baseValue = template.value as ExemptIndividualFactValue;
const otherFacts = base.facts.filter((fact) => fact.key !== TAXPAYER);

/* The base claim with answers changed; an answer set to undefined is dropped. */
const claim = (changes: Partial<ExemptIndividualFactValue> = {}, key: string = TAXPAYER) => ({
  ...template,
  id: `f-${key}`,
  key,
  value: JSON.parse(JSON.stringify({ ...baseValue, ...changes })) as ExemptIndividualFactValue,
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((row) => row.decisionKey !== key),
  decision(key, value),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8843-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-8843");
  const field = (id: string, formId = "form-8843") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-8843") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  const gap = (id: string) => {
    const found = field(id) as { unsupported?: boolean; reason?: string } | undefined;
    return found?.unsupported === true ? found.reason : undefined;
  };
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  return { files, value, gap, missing: form?.missingInputs ?? [] };
}

/* A nonresident: 100 days counted in 2025, nothing earlier. */
const NONRESIDENT_DAYS: Partial<ExemptIndividualFactValue> = {
  daysPresent2025: 314,
  daysExcluded2025: 214,
  daysNotCounted2024: 352,
  daysNotCounted2023: 361,
};

describe("Form 8843 who files", () => {
  it("files for the easar claim, with nothing missing", () => {
    const run = evaluate(base.facts);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("files no form with no claim, or a claim of 0 days", () => {
    expect(evaluate(otherFacts).files).toBe(false);
    expect(evaluate([...otherFacts, claim({ daysExcluded2025: 0 })]).files).toBe(false);
  });

  it("the decision wins both ways; filed with no claim, every line is a gap", () => {
    const off = evaluate(base.facts, withDecision("decisions.scope.must_file_8843", false));
    expect(off.files).toBe(false);
    const on = evaluate(otherFacts, withDecision("decisions.scope.must_file_8843", true));
    expect(on.files).toBe(true);
    expect(on.gap("0.line.2_citizenship_countries")).toContain("no exempt individual fact");
  });

  it("a claim missing a Part I answer files and is listed again", () => {
    const run = evaluate([...otherFacts, claim({ passportNumbers: undefined })]);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([TAXPAYER]);
    expect(run.value("0.line.3b_passport_numbers")).toBeUndefined();
  });

  it("a date that is not YYYY-MM-DD is left out and asked again", () => {
    const run = evaluate([...otherFacts, claim({ entryDate: "March 16" })]);
    expect(run.missing).toEqual([TAXPAYER]);
    expect(run.value("0.line.1a_visa_type_entry_date")).toBeUndefined();
  });

  it("a spouse's claim counts on a joint return only", () => {
    const spouse = claim({}, SPOUSE);
    expect(evaluate([...otherFacts, spouse]).files).toBe(false);
  });
});

describe("Form 8843 the return it goes with", () => {
  it("a resident all year files it with Form 1040: the addresses stay blank", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.header.address_united_states")).toBeUndefined();
    expect(run.gap("0.header.address_united_states")).toBeUndefined();
  });

  it("a nonresident: the addresses name the gap, Form 1040-NR or the form alone", () => {
    const run = evaluate([...otherFacts, claim(NONRESIDENT_DAYS)]);
    expect(run.files).toBe(true);
    expect(run.gap("0.header.address_united_states")).toContain("nonresident alien");
    expect(run.gap("0.header.address_country_of_residence")).toContain("Form 1040-NR");
    expect(run.value("0.line.4b_days_excluded_2025")).toBe(214);
  });

  it("met but not a resident in 2024 from a later starting date, or residency ends in 2025: a dual-status gap", () => {
    const first = evaluate([
      ...otherFacts,
      claim({ residentDuring2024: false, residencyStartingDate: "2025-03-16" }),
    ]);
    expect(first.missing).toEqual([]);
    expect(first.gap("0.header.address_united_states")).toContain("dual-status");
    const last = evaluate([...otherFacts, claim({ residencyEndsIn2025: true })]);
    expect(last.gap("0.header.address_united_states")).toContain("dual-status");
  });

  /*
   * The review's case: H-1B from September 1, 2024 (122 days, not a resident in
   * 2024), H-1B to June 30, 2025, then F-1 (184 days on line 4b). 181 + 122/3 is
   * 221.7 days, and the first counted day of 2025 is January 1: a resident all
   * year (irs-pub-519-2025::sec::first-year-of-residency::b01).
   */
  const FIRST_YEAR: Partial<ExemptIndividualFactValue> = {
    daysPresent2025: 365,
    daysExcluded2025: 184,
    daysPresent2024: 122,
    daysPresent2023: 0,
    residentDuring2024: false,
  };

  it("a first year with a residency starting date of January 1: a resident all year, no gap", () => {
    const run = evaluate([
      ...otherFacts,
      claim({ ...FIRST_YEAR, residencyStartingDate: "2025-01-01" }),
    ]);
    expect(run.missing).toEqual([]);
    expect(run.gap("0.header.address_united_states")).toBeUndefined();
    expect(run.gap("0.header.address_country_of_residence")).toBeUndefined();
  });

  it("a first year with no starting date: the claim is listed until it is given", () => {
    const run = evaluate([...otherFacts, claim(FIRST_YEAR)]);
    expect(run.missing).toEqual([TAXPAYER]);
    expect(run.gap("0.header.address_united_states")).toBeUndefined();
  });

  it("met with no 2024 answer: the claim is listed until it is given", () => {
    const run = evaluate([...otherFacts, claim({ residentDuring2024: undefined })]);
    expect(run.missing).toEqual([TAXPAYER]);
    expect(run.gap("0.header.address_united_states")).toBeUndefined();
  });

  it("more days excluded than present: line 4b is a gap", () => {
    const run = evaluate([...otherFacts, claim({ daysExcluded2025: 400 })]);
    expect(run.gap("0.line.4b_days_excluded_2025")).toContain("more days excluded");
  });
});

describe("Form 8843 the parts", () => {
  const teacher: Partial<ExemptIndividualFactValue> = {
    basis: "teacher",
    currentStatus: "J-1",
    statusChange: undefined,
    visaClassByYear: { 2023: "J", 2024: "J", 2022: "F" },
    priorExemptYears: [2024],
    institution: "Harbor Point College, 10 Quay Road, Tacoma, WA 98402",
    programDirector: "Program office, Harbor Point College",
  };

  it("a teacher fills Part II: line 5, the J years on line 7, line 8 No; Part III is blank", () => {
    const run = evaluate([...otherFacts, claim(teacher)]);
    expect(run.value("0.line.5_teacher_institution")).toContain("Harbor Point College");
    expect(run.value("0.line.6_trainee_program_director")).toBeUndefined();
    expect(run.value("0.line.7_visa_type_2024")).toBe("J");
    expect(run.value("0.line.7_visa_type_2022")).toBeUndefined();
    expect(run.value("0.line.8_exempt_prior_6_years_no")).toBe(true);
    expect(run.value("0.line.8_exempt_prior_6_years_yes")).toBeUndefined();
    expect(run.value("0.line.9_student_institution")).toBeUndefined();
    expect(run.value("0.line.12_exempt_more_than_5_years_no")).toBeUndefined();
  });

  it("a trainee, or a teacher with a Q visa, fills line 6 and not line 5", () => {
    const trainee = evaluate([...otherFacts, claim({ ...teacher, basis: "trainee" })]);
    expect(trainee.value("0.line.6_trainee_program_director")).toContain("Program office");
    expect(trainee.value("0.line.5_teacher_institution")).toBeUndefined();
    const qVisa = evaluate([...otherFacts, claim({ ...teacher, currentStatus: "Q-1" })]);
    expect(qVisa.value("0.line.5_teacher_institution")).toBeUndefined();
    expect(qVisa.value("0.line.6_trainee_program_director")).toContain("Program office");
  });

  it("a teacher exempt in 4 of the 6 years files no form; the decision prints line 4b as 0", () => {
    const limited = claim({ ...teacher, priorExemptYears: [2021, 2022, 2023, 2024] });
    expect(evaluate([...otherFacts, limited]).files).toBe(false);
    const forced = evaluate(
      [...otherFacts, limited],
      withDecision("decisions.scope.must_file_8843", true),
    );
    expect(forced.value("0.line.4b_days_excluded_2025")).toBe(0);
    expect(forced.value("0.line.8_exempt_prior_6_years_yes")).toBe(true);
  });

  it("a teacher with line 8 Yes waits for the Exception answer", () => {
    const run = evaluate([...otherFacts, claim({ ...teacher, priorExemptYears: [2023, 2024] })]);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([TAXPAYER]);
  });

  it("a student in the 6th year: line 12 Yes, and the form waits for the statement answer", () => {
    const sixth = { priorExemptYears: [2020, 2021, 2022, 2023, 2024] };
    const waiting = evaluate([...otherFacts, claim(sixth)]);
    expect(waiting.missing).toEqual([TAXPAYER]);
    expect(waiting.value("0.line.12_exempt_more_than_5_years_yes")).toBe(true);
    const stated = evaluate([
      ...otherFacts,
      claim({ ...sixth, noIntentToResidePermanently: true }),
    ]);
    expect(stated.missing).toEqual([]);
    const refused = evaluate([
      ...otherFacts,
      claim({ ...sixth, noIntentToResidePermanently: false }),
    ]);
    expect(refused.files).toBe(false);
  });

  it("a student with a Q visa leaves line 9 blank; line 13 No leaves line 14 blank", () => {
    const run = evaluate([
      ...otherFacts,
      claim({ currentStatus: "Q-1", appliedForPermanentResidence: false }),
    ]);
    expect(run.value("0.line.9_student_institution")).toBeUndefined();
    expect(run.value("0.line.10_student_program_director")).toContain("Ostrander");
    expect(run.value("0.line.13_applied_for_residency_no")).toBe(true);
    expect(run.value("0.line.14_explain_residency_application")).toBeUndefined();
  });

  it("an athlete fills Part IV; a medical condition fills lines 17a to 17c and leaves line 18 to the physician", () => {
    const athlete = evaluate([
      ...otherFacts,
      claim({
        basis: "professional_athlete",
        sportsEvents: "Coastline Charity Open, 05/02/2025",
        charities: "Tide Fund, 00-0000001",
      }),
    ]);
    expect(athlete.value("1.part4.15_sports_events_and_dates")).toContain("Coastline");
    expect(athlete.value("1.part4.16_charity_names_eins")).toContain("Tide Fund");
    expect(athlete.value("0.line.9_student_institution")).toBeUndefined();
    const medical = evaluate([
      ...otherFacts,
      claim({
        basis: "medical_condition",
        medicalCondition: "Broken leg in a fall on 04/02/2025",
        intendedDepartureDate: "2025-04-05",
        actualDepartureDate: "2025-05-20",
        daysExcluded2025: 45,
        knownPreexistingCondition: false,
      }),
    ]);
    expect(medical.missing).toEqual([]);
    expect(medical.value("0.line.4b_days_excluded_2025")).toBe(45);
    expect(medical.gap("0.line.4b_days_excluded_2025")).toBeUndefined();
    expect(medical.value("1.part5.17b_intended_departure_date")).toBe("04/05/2025");
    expect(medical.value("1.part5.17c_actual_departure_date")).toBe("05/20/2025");
    expect(medical.value("1.part5.18_physician_name")).toBeUndefined();
  });

  it("teacher, trainee, and student claims require a qualifying 2025 visa class", () => {
    const h1bTeacher = claim({
      ...teacher,
      visaType: "H-1B",
      currentStatus: "H-1B",
      statusChange: undefined,
    });
    expect(evaluate([...otherFacts, h1bTeacher]).files).toBe(false);
    const forcedTeacher = evaluate(
      [...otherFacts, h1bTeacher],
      withDecision("decisions.scope.must_file_8843", true),
    );
    expect(forcedTeacher.value("0.line.4b_days_excluded_2025")).toBe(0);

    const f1Teacher = claim({
      ...teacher,
      visaType: "F-1",
      currentStatus: "F-1",
      statusChange: undefined,
    });
    expect(evaluate([...otherFacts, f1Teacher]).files).toBe(false);

    const b2Student = claim({
      visaType: "B-2",
      currentStatus: "B-2",
      statusChange: undefined,
    });
    expect(evaluate([...otherFacts, b2Student]).files).toBe(false);

    const changedIn2025 = claim({
      visaType: "F-1",
      currentStatus: "H-1B",
      statusChange: { date: "2025-10-01", previousStatus: "F-1" },
    });
    const active2025 = evaluate([...otherFacts, changedIn2025]);
    expect(active2025.files).toBe(true);
    expect(active2025.value("0.line.4b_days_excluded_2025")).toBe(214);

    const changedBefore2025 = claim({
      visaType: "F-1",
      entryDate: "2021-09-01",
      currentStatus: "H-1B",
      statusChange: { date: "2024-10-01", previousStatus: "F-1" },
    });
    expect(evaluate([...otherFacts, changedBefore2025]).files).toBe(false);
    const forcedPre2025 = evaluate(
      [...otherFacts, changedBefore2025],
      withDecision("decisions.scope.must_file_8843", true),
    );
    expect(forcedPre2025.value("0.line.4b_days_excluded_2025")).toBe(0);

    const missingVisaType = evaluate([
      ...otherFacts,
      claim({ visaType: undefined, currentStatus: "H-1B" }),
    ]);
    expect(missingVisaType.files).toBe(true);
    expect(missingVisaType.missing).toEqual([TAXPAYER]);
    expect(missingVisaType.value("0.line.4b_days_excluded_2025")).toBeUndefined();

    const missingCurrent = evaluate([
      ...otherFacts,
      claim({ visaType: "H-1B", currentStatus: undefined }),
    ]);
    expect(missingCurrent.files).toBe(true);
    expect(missingCurrent.missing).toEqual([TAXPAYER]);
    expect(missingCurrent.value("0.line.4b_days_excluded_2025")).toBeUndefined();
  });

  it("medical condition checks knownPreexistingCondition, departure-date window, and line 4b cap", () => {
    const baseMedical = {
      basis: "medical_condition" as const,
      medicalCondition: "Broken leg in a fall on 04/02/2025",
      intendedDepartureDate: "2025-04-05",
      actualDepartureDate: "2025-05-20",
      daysExcluded2025: 45,
    };

    const waiting = evaluate([...otherFacts, claim(baseMedical)]);
    expect(waiting.files).toBe(true);
    expect(waiting.missing).toEqual([TAXPAYER]);
    expect(waiting.value("0.line.4b_days_excluded_2025")).toBeUndefined();

    const preexisting = claim({
      ...baseMedical,
      knownPreexistingCondition: true,
    });
    expect(evaluate([...otherFacts, preexisting]).files).toBe(false);
    const forcedPreexisting = evaluate(
      [...otherFacts, preexisting],
      withDecision("decisions.scope.must_file_8843", true),
    );
    expect(forcedPreexisting.value("0.line.4b_days_excluded_2025")).toBe(0);

    const example2 = claim({
      ...baseMedical,
      intendedDepartureDate: "2025-05-31",
      actualDepartureDate: "2025-05-31",
      daysExcluded2025: 61,
      knownPreexistingCondition: false,
    });
    expect(evaluate([...otherFacts, example2]).files).toBe(false);
    const forcedExample2 = evaluate(
      [...otherFacts, example2],
      withDecision("decisions.scope.must_file_8843", true),
    );
    expect(forcedExample2.value("0.line.4b_days_excluded_2025")).toBe(0);

    const overWindow = evaluate([
      ...otherFacts,
      claim({
        ...baseMedical,
        daysExcluded2025: 46,
        knownPreexistingCondition: false,
      }),
    ]);
    expect(overWindow.gap("0.line.4b_days_excluded_2025")).toBeDefined();

    const crossYearOk = evaluate([
      ...otherFacts,
      claim({
        ...baseMedical,
        intendedDepartureDate: "2024-12-20",
        actualDepartureDate: "2025-01-10",
        daysExcluded2025: 10,
        knownPreexistingCondition: false,
      }),
    ]);
    expect(crossYearOk.value("0.line.4b_days_excluded_2025")).toBe(10);
    expect(crossYearOk.gap("0.line.4b_days_excluded_2025")).toBeUndefined();

    const crossYearOver = evaluate([
      ...otherFacts,
      claim({
        ...baseMedical,
        intendedDepartureDate: "2024-12-20",
        actualDepartureDate: "2025-01-10",
        daysExcluded2025: 11,
        knownPreexistingCondition: false,
      }),
    ]);
    expect(crossYearOver.gap("0.line.4b_days_excluded_2025")).toBeDefined();
  });
});

describe("Form 8843 copies and the rest of the return", () => {
  const spec = getFormSpec("form-8843");
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  const spouseIdentity = [
    ["spouse.name.first", "Liora"],
    ["spouse.name.last", "Kandiyar"],
    ["spouse.ssn", "400-00-8844"],
    ["spouse.occupation", "Researcher"],
  ].map(([suffix, value]) =>
    identityFact({ userId: base.userId, taxYear: base.taxYear, suffix: suffix!, value: value! }),
  );

  it("a joint return prints one form for each spouse, the taxpayer first", () => {
    const facts = [
      ...base.facts,
      ...spouseIdentity,
      claim({ passportNumbers: "M00008844" }, SPOUSE),
    ];
    const decisions = withDecision("decisions.scope.filing_status", "married_filing_jointly");
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: decisions.map(({ decisionKey, decision: answer }) => ({
        decisionKey,
        decision: answer,
      })),
    });
    const count = spec.copies?.count(filingInfo) ?? 1;
    const copies = Array.from({ length: count }, (_, index) =>
      evaluateForm(
        spec.formId,
        {
          taxYear: base.taxYear,
          facts: makeFactsView(facts),
          decisions: makeDecisionsView(decisions),
          filingInfo: spec.copies?.select(filingInfo, index),
        },
        catalog,
      ),
    );
    const valueOf = (copy: number, id: string) => {
      const result = copies[copy]!.fields.find(
        (each) => each.fieldId === `form-8843.${id}`,
      )?.result;
      return result?.ok ? result.value : undefined;
    };
    expect(count).toBe(2);
    expect(valueOf(0, "0.header.first_name")).toBe("Easar T");
    expect(valueOf(1, "0.header.first_name")).toBe("Liora");
    expect(valueOf(1, "0.line.3b_passport_numbers")).toBe("M00008844");
  });

  it("with no claim, or a nonresident's claim, every Form 1040 line is the same", () => {
    const withClaim = evaluate(base.facts);
    const without = evaluate(otherFacts);
    const nonresident = evaluate([...otherFacts, claim(NONRESIDENT_DAYS)]);
    for (const line of [
      "line.1a",
      "line.11a",
      "line.12e",
      "line.15",
      "line.16",
      "line.24",
      "line.34",
    ]) {
      expect(without.value(line, "form-1040")).toBe(withClaim.value(line, "form-1040"));
      expect(nonresident.value(line, "form-1040")).toBe(withClaim.value(line, "form-1040"));
    }
  });
});
