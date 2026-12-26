/*
 * Whose education credit it is: "you, your spouse, or a dependent you claim on
 * your tax return" (irs-8863-inst-2025::sec::who-can-claim-an-education-credit::b01).
 * The bases are lini, a head of household who claims Dara, a student, and
 * perrin, a couple who both study. Soren is Lini's grown son: 24, moved out,
 * claimed by no one here.
 */

import { describe, expect, it } from "vitest";
import {
  FEDERAL_RETURN_KEYS,
  makeDependentFactKey,
  makeEducationCreditStudentFactKey,
  makeForm1098TFactKey,
  STUDENT_LOAN_KEYS,
  type DependentFactValue,
  type EducationCreditStudentFactValue,
  type Form1098TFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs, readyToFile } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { COLLEGE_1098T_KEY } from "../../../scenarios/synthetic/lini/facts.js";
import { liniScenario as lini } from "../../../scenarios/synthetic/lini/index.js";
import { perrinScenario as perrin } from "../../../scenarios/synthetic/perrin/index.js";
import type { Scenario } from "../../../types.js";

const DARA = makeDependentFactKey("dara");
const DARA_STUDENT = makeEducationCreditStudentFactKey("dara");
const SOREN_STUDENT = makeEducationCreditStudentFactKey("soren");
const SOREN_1098T = makeForm1098TFactKey("marion-state-college", "soren");
const MARISOL_STUDENT = makeEducationCreditStudentFactKey("marisol");

const valueIn = <T>(base: Scenario, key: string) =>
  base.facts.find((fact) => fact.key === key)!.value as T;
const dara = valueIn<DependentFactValue>(lini, DARA);
const daraStudent = valueIn<EducationCreditStudentFactValue>(lini, DARA_STUDENT);
const dara1098T = valueIn<Form1098TFactValue>(lini, COLLEGE_1098T_KEY);

const soren1098T: Form1098TFactValue = {
  ...dara1098T,
  studentName: "Soren Thornbury",
  studentTin: "XXX-XX-9502",
};
const sorenStudent: EducationCreditStudentFactValue = {
  ...daraStudent,
  studentName: "Soren Thornbury",
  studentSsn: "400-00-9502",
  institutions: [{ form1098TKey: SOREN_1098T, received2024Form1098TBox7: false }],
};

/* The base return with facts added, replaced, or taken out (undefined). */
function evaluate(
  changes: Record<string, unknown> = {},
  { base = lini, status }: { base?: Scenario; status?: string } = {},
) {
  const row = (key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category: key.startsWith("dependent.") ? "dependents" : "education",
    key,
    value,
  });
  const decisions =
    status === undefined
      ? base.decisions
      : [
          ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
          decisionRow({
            userId: base.userId,
            taxYear: base.taxYear,
            key: "decisions.scope.filing_status",
            decision: status,
            rationale: "test",
          }),
        ];
  const result = evaluateScenario({
    filing: { id: "form-8863-students-on-return", taxYear: base.taxYear },
    facts: [
      ...base.facts
        .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
        .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact)),
      ...Object.keys(changes)
        .filter((key) => changes[key] !== undefined)
        .filter((key) => base.facts.every((fact) => fact.key !== key))
        .map((key) => row(key, changes[key])),
    ],
    decisions,
    authEmail: null,
  });
  const value = (fieldId: string) => {
    for (const form of result.forms.values()) {
      const found = form.fields.find((each) => each.fieldId === fieldId)?.result;
      if (found?.ok) return found.value;
    }
    return undefined;
  };
  const form = result.forms.get("form-8863");
  const pending = pendingInputs(result);
  return {
    files: form?.mustFile.ok && form.mustFile.value,
    credits: [value("form-1040.line.29"), value("schedule-3.0.line.3")],
    ssn: [1, 2, 3].map((part) => value(`form-8863.1.line.21_student_ssn_part${part}`)).join("-"),
    pending: pending.pendingFacts,
    ready: readyToFile(pending),
  };
}

/* Dara alone: 2,500, of which 1,000 is refundable. */
const DARA_ALONE = [1000, 1500];
const WAITS = [undefined, undefined];

describe("a student who is not on the return", () => {
  it("gives no credit with every answer in: the return asks whose student it is", () => {
    const run = evaluate({ [SOREN_1098T]: soren1098T, [SOREN_STUDENT]: sorenStudent });
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toEqual([SOREN_STUDENT]);
  });

  it("false settles it: Dara's credit is the same as without him, and nothing waits", () => {
    const run = evaluate({ [SOREN_1098T]: soren1098T, [SOREN_STUDENT]: false });
    expect(run.credits).toEqual(DARA_ALONE);
    expect([run.files, run.ready]).toEqual([true, true]);
  });

  it("false for the only student: the form does not file, and nothing waits", () => {
    const run = evaluate({
      [COLLEGE_1098T_KEY]: undefined,
      [DARA_STUDENT]: undefined,
      [SOREN_1098T]: soren1098T,
      [SOREN_STUDENT]: false,
    });
    expect([run.files, run.ready]).toEqual([false, true]);
    expect(run.credits).toEqual(WAITS);
  });

  it("false leaves the recapture question: the refund may be of tuition claimed in an earlier year", () => {
    const run = evaluate({
      [SOREN_1098T]: { ...soren1098T, box4: 900 },
      [SOREN_STUDENT]: false,
    });
    expect(run.pending).toEqual([FEDERAL_RETURN_KEYS.educationCreditRecapture]);
  });
});

describe("a dependent student counts while the return claims the dependent", () => {
  it("recorded after the student: the credit waits, then comes in", () => {
    const run = evaluate({ [DARA]: undefined });
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toContain(DARA_STUDENT);
    expect(evaluate().credits).toEqual(DARA_ALONE);
  });

  it("claimed after a false: the answer is out of date, and the student is asked again", () => {
    const run = evaluate({ [DARA_STUDENT]: false });
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toEqual([DARA_STUDENT]);
  });

  it.each([
    ["released to the other parent on Form 8332", { releasedToNoncustodialParent: true }],
    [
      "24 with an income over the limit, so no dependent",
      { dob: "09/30/2001", fullTimeStudent: false, grossIncome: 31000 },
    ],
  ])("%s: no credit in silence, and none lost in silence", (_, change) => {
    const run = evaluate({ [DARA]: { ...dara, ...change } });
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toContain(DARA_STUDENT);
    const settled = evaluate({ [DARA]: { ...dara, ...change }, [DARA_STUDENT]: false });
    expect(settled.files).toBe(false);
    expect(settled.pending).not.toContain(DARA_STUDENT);
  });
});

describe("the student's number, as shown on page 1 of the return (line 21)", () => {
  const withNumber = (studentSsn: string | undefined, dependent = dara) =>
    evaluate({ [DARA]: dependent, [DARA_STUDENT]: { ...daraStudent, studentSsn } });

  it("the last four digits of a masked number are enough, and line 21 prints page 1's number", () => {
    const run = withNumber("XXX-XX-8873");
    expect(run.credits).toEqual(DARA_ALONE);
    expect(run.ssn).toBe("400-00-8873");
    expect(run.ready).toBe(true);
  });

  it("an ITIN counts as well as an SSN", () => {
    const itin = "900-70-8873";
    expect(withNumber(itin, { ...dara, ssn: undefined, tin: itin }).ssn).toBe(itin);
  });

  it.each([
    ["one digit off", "400-00-8878", dara],
    ["missing", undefined, dara],
    ["too short to tell", "73", dara],
    ["not on the dependent's record", daraStudent.studentSsn, { ...dara, ssn: undefined }],
  ])("%s: the student is asked again", (_, studentSsn, dependent) => {
    const run = withNumber(studentSsn, dependent);
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toContain(DARA_STUDENT);
  });
});

describe("the student and the linked tuition statements", () => {
  it("asks when the statement names a different taxpayer, even with matching last four", () => {
    const run = evaluate({
      [COLLEGE_1098T_KEY]: { ...dara1098T, studentTin: "666-01-8873" },
    });
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toContain(DARA_STUDENT);

    expect(evaluate().credits).toEqual(DARA_ALONE);
  });

  it("asks for one set of answers when two records name the same person", () => {
    const second = makeEducationCreditStudentFactKey("dara-second");
    const run = evaluate({ [second]: daraStudent });
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toEqual(expect.arrayContaining([DARA_STUDENT, second]));

    expect(evaluate({ [second]: false }).credits).toEqual(DARA_ALONE);
  });

  it("does not attach a masked number to either of two possible students", () => {
    const run = evaluate({
      "identity.ssn": "666-02-8873",
      [DARA_STUDENT]: { ...daraStudent, studentSsn: "XXX-XX-8873" },
    });
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toContain(DARA_STUDENT);
  });
});

describe("the school printed a different number for Dara", () => {
  const studentSsn = "666-01-8873";
  const studentTin = "666-01-8874";
  const answers = { ...daraStudent, studentSsn };
  const changes = {
    [DARA]: { ...dara, ssn: studentSsn },
    [DARA_STUDENT]: answers,
    [COLLEGE_1098T_KEY]: { ...dara1098T, studentTin },
  };
  const confirmed = {
    ...answers,
    confirmedTinMismatches: { [COLLEGE_1098T_KEY]: { studentTin, studentSsn } },
  };

  it("waits for one answer, then uses page 1 for line 21 once the filer confirms", () => {
    expect(evaluate(changes)).toMatchObject({
      pending: [DARA_STUDENT],
      credits: WAITS,
      ready: false,
    });
    const run = evaluate({ ...changes, [DARA_STUDENT]: confirmed });
    expect(run).toMatchObject({ pending: [], credits: DARA_ALONE, ready: true, ssn: studentSsn });
  });

  it("can confirm a mismatch in just the four digits the school printed", () => {
    const printed = "XXX-XX-8874";
    const facts = { ...changes, [COLLEGE_1098T_KEY]: { ...dara1098T, studentTin: printed } };
    expect(evaluate(facts).pending).toEqual([DARA_STUDENT]);
    const answer = {
      ...answers,
      confirmedTinMismatches: { [COLLEGE_1098T_KEY]: { studentTin: printed, studentSsn } },
    };
    expect(evaluate({ ...facts, [DARA_STUDENT]: answer }).credits).toEqual(DARA_ALONE);
  });

  it("treats all zeros as no printed number, without asking for confirmation", () => {
    const run = evaluate({
      ...changes,
      [COLLEGE_1098T_KEY]: { ...dara1098T, studentTin: "000-00-0000" },
    });
    expect(run).toMatchObject({ pending: [], credits: DARA_ALONE, ready: true, ssn: studentSsn });
  });

  it("false still leaves out a statement for a student the filer does not claim", () => {
    const run = evaluate({ ...changes, [DARA_STUDENT]: false });
    expect(run).toMatchObject({ files: false, pending: [], credits: WAITS, ready: true });
  });

  it("asks again if either number changes or the student leaves the return", () => {
    const facts = { ...changes, [DARA_STUDENT]: confirmed };
    const corrected = "666-01-8875";
    for (const change of [
      { [COLLEGE_1098T_KEY]: { ...dara1098T, studentTin: corrected } },
      {
        [DARA]: { ...dara, ssn: corrected },
        [DARA_STUDENT]: { ...confirmed, studentSsn: corrected },
      },
      { [DARA]: undefined },
    ]) {
      const run = evaluate({ ...facts, ...change });
      expect(run.credits).toEqual(WAITS);
      expect(run.pending).toContain(DARA_STUDENT);
    }
  });

  it("never credits the same statement twice if the school printed the parent's number", () => {
    const duplicate = makeEducationCreditStudentFactKey("dara-copy");
    const facts = {
      ...changes,
      "identity.ssn": studentTin,
      [STUDENT_LOAN_KEYS.claimedAsDependent]: false,
      [DARA_STUDENT]: confirmed,
    };
    const run = evaluate({ ...facts, [duplicate]: { ...answers, studentSsn: studentTin } });
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toEqual(expect.arrayContaining([DARA_STUDENT, duplicate]));
    expect(evaluate({ ...facts, [duplicate]: false }).credits).toEqual(DARA_ALONE);
  });

  it("one school's confirmation cannot clear another's mismatch", () => {
    const second = makeForm1098TFactKey("second-college", "dara");
    const run = evaluate({
      ...changes,
      [second]: { ...dara1098T, filerName: "Second College", studentTin },
      [DARA_STUDENT]: {
        ...confirmed,
        institutions: [
          ...confirmed.institutions,
          { form1098TKey: second, received2024Form1098TBox7: false },
        ],
      },
    });
    expect(run).toMatchObject({ credits: WAITS, pending: [DARA_STUDENT] });
  });
});

describe("the spouse", () => {
  it("counts on a joint return", () => {
    expect(evaluate({}, { base: perrin }).ready).toBe(true);
  });

  it("does not count on the return of one spouse alone", () => {
    const run = evaluate(
      { "employer.tularosa-basin": undefined },
      { base: perrin, status: "head_of_household" },
    );
    expect(run.credits).toEqual(WAITS);
    expect(run.pending).toContain(MARISOL_STUDENT);
  });

  it("nobody is asked on a married filing separately return, which takes no credit", () => {
    const run = evaluate({}, { base: perrin, status: "married_filing_separately" });
    expect(run.files).toBe(false);
    expect(run.pending).not.toContain(MARISOL_STUDENT);
  });
});
