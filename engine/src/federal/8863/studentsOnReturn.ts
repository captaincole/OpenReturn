/*
 * The students this return can take a credit for: "you, your spouse, or a
 * dependent you claim on your tax return"
 * (irs-8863-inst-2025::sec::who-can-claim-an-education-credit::b01; 26 U.S.C.
 * 25A(f)(1)(A)). For anyone else "only the student can claim the credit", or
 * the person who claims the student.
 */

import {
  claimantOf,
  form1098TStudentSlug,
  getClaimedDependentFacts,
  getEducationCreditStudentFacts,
  getForm1098TFactKeys,
  makeEducationCreditStudentFactKey,
  readForm1098TFact,
  SPOUSE_KEYS,
  type EducationCreditStudentFact,
} from "../../facts/index.js";
import { text, type ResolverInputs } from "../../resolverInputs.js";
import { ssnOf, type SSN } from "../../values.js";

const TAX_YEAR = 2025;
/* A payer may print only the last four digits of a number ("XXX-XX-8873"). */
const PRINTED_DIGITS = 4;

/* A student on the return, with the number page 1 shows. */
export interface StudentOnReturn {
  fact: EducationCreditStudentFact;
  ssn: SSN;
}

/* The SSNs or other TINs on page 1: the filer, the spouse on a joint return, the dependents claimed. */
function numbersOnReturn(inputs: ResolverInputs, joint: boolean): SSN[] {
  const dependents = getClaimedDependentFacts(inputs.facts, TAX_YEAR, claimantOf(inputs));
  const numbers = [
    text(inputs, "identity.ssn"),
    joint ? text(inputs, SPOUSE_KEYS.ssn) : undefined,
    ...dependents.map(({ dependent }) => dependent.ssn ?? dependent.tin),
  ];
  return [...new Set(numbers.map(ssnOf).filter((number) => number !== undefined))];
}

/* A blank, all zeros or fewer than four digits cannot identify a student. */
function studentDigits(stated: unknown): string | undefined {
  const digits = String(stated ?? "").replace(/\D/g, "");
  return digits.length >= PRINTED_DIGITS && /[1-9]/.test(digits) ? digits : undefined;
}

/*
 * The one number on the return that is the student's: line 21 is the number "as
 * shown on page 1 of your tax return" (line-21::b01). A whole number must be the
 * same; a masked one needs its last four digits. A name does not decide: a
 * parent and a child can share one.
 */
function numberOnReturn(numbers: ReadonlyArray<SSN>, stated: unknown): SSN | undefined {
  const digits = studentDigits(stated);
  if (digits === undefined) return undefined;
  const found = numbers.filter((number) => number.endsWith(digits));
  return found.length === 1 ? found[0] : undefined;
}

/*
 * A mismatch asks whose statement it is. Line 21 takes the number on the
 * return (irs-8863-inst-2025::sec::line-21::b01), so the filer can confirm
 * the link without changing the statement. Ask again if either number changes.
 */
function conflictsWithStatement(
  inputs: ResolverInputs,
  fact: EducationCreditStudentFact,
  ssn: SSN,
): boolean {
  return fact.value.institutions.some(({ form1098TKey }) => {
    if (!form1098TKey) return false;
    const printed = readForm1098TFact(inputs.factByKey, form1098TKey)?.studentTin;
    const digits = studentDigits(printed);
    if (digits === undefined || ssn.endsWith(digits)) return false;
    const confirmed = fact.value.confirmedTinMismatches?.[form1098TKey];
    return studentDigits(confirmed?.studentTin) !== digits || ssnOf(confirmed?.studentSsn) !== ssn;
  });
}

/*
 * `onReturn` earns a credit. `unplaced` holds the student fact keys the return
 * still asks for, so a credit is neither given nor lost in silence: a student
 * whose number is not on page 1 (someone else's student, a dependent not
 * recorded yet, a misread number), and one whose Form 1098-T no student fact
 * names. The answer false says the student is not on this return and settles
 * both, until the Form 1098-T shows a number that is.
 */
export function studentsOnReturn(
  inputs: ResolverInputs,
  joint: boolean,
): { onReturn: StudentOnReturn[]; unplaced: string[] } {
  const numbers = numbersOnReturn(inputs, joint);
  const facts = getEducationCreditStudentFacts(inputs.facts);
  const onReturn: StudentOnReturn[] = [];
  const unplaced = new Set<string>();
  for (const fact of facts) {
    const ssn = numberOnReturn(numbers, fact.value.studentSsn);
    // One Part III per student. Two students cannot claim the same statement.
    const statements = fact.value.institutions.map((each) => each.form1098TKey);
    const previous = onReturn.find(
      (student) =>
        student.ssn === ssn ||
        student.fact.value.institutions.some(
          ({ form1098TKey }) => form1098TKey !== undefined && statements.includes(form1098TKey),
        ),
    );
    if (ssn === undefined || conflictsWithStatement(inputs, fact, ssn)) {
      unplaced.add(fact.key);
    } else if (previous) {
      // Database rows arrive newest first. Neither row's position tells us which one to keep.
      unplaced.add(previous.fact.key);
      unplaced.add(fact.key);
    } else {
      onReturn.push({ fact, ssn });
    }
  }
  const named = new Set(
    facts.flatMap((fact) => fact.value.institutions.map((each) => each.form1098TKey)),
  );
  for (const key of getForm1098TFactKeys(inputs.facts)) {
    if (named.has(key)) continue;
    const student = makeEducationCreditStudentFactKey(form1098TStudentSlug(key) ?? "");
    const printed = readForm1098TFact(inputs.factByKey, key)?.studentTin;
    const settled =
      inputs.factByKey.get(student) === false && numberOnReturn(numbers, printed) === undefined;
    if (!settled) unplaced.add(student);
  }
  return { onReturn, unplaced: [...unplaced] };
}
