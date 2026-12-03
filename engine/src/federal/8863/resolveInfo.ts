import {
  EDUCATION_CREDIT_KEYS,
  form1098TStudentSlug,
  FORM_8862_KEYS,
  getEducationCreditStudentFacts,
  getForm1098TFactKeys,
  getPuertoRicoResidence,
  makeEducationCreditStudentFactKey,
  PUERTO_RICO_RESIDENCE_KEY,
  STUDENT_LOAN_KEYS,
  type EducationCreditStudentFact,
  type EducationRefundAnswersFactValue,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { ssnOf } from "../../values.js";
import { agiFloor } from "../schedule-eic/possible.js";
import type { Form8863Figured, Form8863FilingInfo, StudentPartIII } from "./filingInfo.js";
import { magiLimit } from "./lines.js";
import { refundOutcome, type RefundOutcome } from "./refund.js";
import { partIIIPages, partIIITotals, studentPartIII } from "./students.js";

const DOB_KEY = "identity.dob";

/*
 * The student fact keys that a Form 1098-T asks for: a Form 1098-T that no
 * student fact's line 22 names is for a student whose answers are missing.
 */
function unnamedStudents(
  inputs: ResolverInputs,
  facts: ReadonlyArray<EducationCreditStudentFact>,
): string[] {
  const named = new Set(
    facts.flatMap((fact) => fact.value.institutions.map((each) => each.form1098TKey)),
  );
  const keys = getForm1098TFactKeys(inputs.facts)
    .filter((key) => !named.has(key))
    .map((key) => makeEducationCreditStudentFactKey(form1098TStudentSlug(key) ?? ""));
  return [...new Set(keys)];
}

/*
 * "You cannot claim an education credit ... if ... You're claimed as a
 * dependent on another person's tax return, such as your parent's return"
 * (irs-8863-inst-2025::sec::who-can-claim-an-education-credit::b03; 26 U.S.C.
 * 25A(g)(3); Treas. Reg. 1.25A-1(f)(1)). The question is Schedule 1 line 21's,
 * the same test in the same words (STUDENT_LOAN_KEYS.claimedAsDependent), so a
 * student with a Form 1098-E answers it once. Asked only when the taxpayer is
 * one of the students and the return is not joint: a filer claimed by another
 * has no dependents of their own (26 U.S.C. 152(b)(1)), so a credit for a
 * dependent student means the filer is not claimed, and a joint return that
 * claims a credit is not one filed only for a refund (152(b)(2)). Undefined
 * when not asked; "waits" while the answer is missing.
 */
function claimedAsDependent(
  inputs: ResolverInputs,
  facts: ReadonlyArray<EducationCreditStudentFact>,
  joint: boolean,
): boolean | "waits" | undefined {
  const taxpayer = ssnOf(text(inputs, "identity.ssn"));
  const ownStudent =
    taxpayer !== undefined && facts.some((fact) => ssnOf(fact.value.studentSsn) === taxpayer);
  if (joint || !ownStudent) return undefined;
  const answer = inputs.factByKey.get(STUDENT_LOAN_KEYS.claimedAsDependent);
  return typeof answer === "boolean" ? answer : "waits";
}

/*
 * Lines 3 and 14: "if you're ... excluding income from Puerto Rico, you must
 * include on line 3 the amount of income you excluded"
 * (irs-8863-inst-2025::sec::line-3::b01; 26 U.S.C. 25A(d)(3), section 933):
 * the excluded income of the puerto_rico.residence fact, the Schedule 8812
 * line 2a amount, as Form 8815 line 9 reads it.
 */
function puertoRicoExcluded(inputs: ResolverInputs): number | "waits" | undefined {
  const residence = getPuertoRicoResidence(inputs.facts);
  if (residence === undefined) return undefined;
  return residence.excludedIncome === undefined ? "waits" : roundDollars(residence.excludedIncome);
}

/* The answers the form reads and still waits for: a student's line 22, the line 7 questions. */
function requiredAnswers(
  students: ReadonlyArray<StudentPartIII>,
  unnamed: ReadonlyArray<string>,
  refund: RefundOutcome,
  answers: EducationRefundAnswersFactValue | undefined,
  dependent: boolean | "waits" | undefined,
  puertoRico: number | "waits" | undefined,
): Record<string, unknown> {
  const required: Record<string, unknown> = {};
  if (dependent !== undefined) {
    required[STUDENT_LOAN_KEYS.claimedAsDependent] = dependent === "waits" ? undefined : dependent;
  }
  for (const student of students) required[student.factKey] = student.waits ? undefined : true;
  for (const key of unnamed) required[key] = undefined;
  if (refund.kind === "waits" && refund.for === "date_of_birth") required[DOB_KEY] = undefined;
  if (puertoRico === "waits") required[PUERTO_RICO_RESIDENCE_KEY] = undefined;
  if (refund.kind === "waits" && refund.for !== "date_of_birth") {
    required[EDUCATION_CREDIT_KEYS.refundAnswers] = undefined;
  } else if (answers !== undefined) {
    required[EDUCATION_CREDIT_KEYS.refundAnswers] = answers;
  }
  return required;
}

function figure(
  inputs: ResolverInputs,
  students: StudentPartIII[],
  unnamed: string[],
  joint: boolean,
  dependent: boolean | "waits" | undefined,
) {
  const answers = inputs.factByKey.get(EDUCATION_CREDIT_KEYS.refundAnswers) as
    EducationRefundAnswersFactValue | undefined;
  const americanOpportunity = students.some((each) => each.credit === "american_opportunity");
  const refund: RefundOutcome = americanOpportunity
    ? refundOutcome(joint, text(inputs, DOB_KEY), answers)
    : { kind: "refundable" };
  const figured: Form8863Figured = {
    students,
    pages: partIIIPages(students),
    ...partIIITotals(students),
    americanOpportunity,
    refund,
    studentsMissing: unnamed.length > 0,
    aotcBarred: inputs.factByKey.get(FORM_8862_KEYS.aotcBarredByIrs) === true,
    claimedAsDependent: dependent,
    puertoRicoExcluded: puertoRicoExcluded(inputs),
    totalsWait:
      unnamed.length > 0 ||
      dependent === "waits" ||
      students.some((student) => student.form1098TWaits),
  };
  const required = requiredAnswers(
    students,
    unnamed,
    refund,
    answers,
    dependent,
    figured.puertoRicoExcluded,
  );
  return { figured, required };
}

/*
 * Who files (irs-8863-inst-2025::sec::who-can-claim-an-education-credit::b01,
 * b03; irs-1040-inst-2025::sec::line-3-2::b01): a filer who claims a credit for
 * a student. A student fact, or a Form 1098-T ("To be eligible ... the law
 * requires a taxpayer (or a dependent) to have received Form 1098-T",
 * future-developments::b01), files the form unless the return is married filing
 * separately, or the least AGI the facts allow (agiFloor, as Form 8880 does) is
 * already at the MAGI limit. A Form 1098-T with no student fact asks for one. With no floor (an open business, rental or HSA
 * amount) the student fact files it, and line 4 stops a filer over the limit.
 * A filer claimed as a dependent does not file it (claimedAsDependent). The
 * explicit decision still wins. Who was a nonresident alien is Cade's
 * question before a student fact (QUESTIONS.md).
 */
export function resolve8863Info(inputs: ResolverInputs): Form8863FilingInfo {
  const status = filingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  const facts = getEducationCreditStudentFacts(inputs.facts);
  const unnamed = unnamedStudents(inputs, facts);
  const floor = agiFloor(inputs, status === undefined || joint);
  const underLimit = floor === undefined || floor < magiLimit(status === undefined || joint);
  const dependent = claimedAsDependent(inputs, facts, joint);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8863",
    fallbacks: [
      {
        rule: `fallback: ${facts.length} education credit student(s), ${unnamed.length} more with a Form 1098-T, not married filing separately, not claimed as a dependent, AGI may be under the limit`,
        value:
          facts.length + unnamed.length > 0 &&
          status !== "married_filing_separately" &&
          dependent !== true &&
          underLimit,
        triggeredByFactKeys: [
          ...facts.map((each) => each.key),
          ...getForm1098TFactKeys(inputs.facts),
        ],
      },
    ],
  });
  const filed = { mustFile: { "form-8863": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8863": [] } };
  const students = facts.map((fact) => studentPartIII(fact, inputs.factByKey));
  const { figured, required } = figure(inputs, students, unnamed, joint, dependent);
  return { ...filed, missingInputs: { "form-8863": missingInputs(required) }, form8863: figured };
}
