/*
 * IRC § 25A, the education credits: checks Form 8863, Form 1040 line 29 and Schedule 3 line 3 of each
 * 2025 scenario with the module IRC_025A_Education compiled to JavaScript.
 *
 *   npx tsx formal/dafny/irs/sweeps/sweep025a.ts
 *
 * Where each field of `Facts` comes from:
 *   - Scenario facts and decisions: filingStatus, filerNumbers (is the number an ITIN), claimedAsDependent,
 *     nonresidentAlien (`eic.nonresident_alien`), barredFromOpportunity, opportunityDeniedBefore,
 *     birthDate, fullTimeStudent, earnedIncome, parentAlive, residentOfPossession,
 *     excludedSamoaIncome, excludedPuertoRicoIncome, deductionsDenied, and each student (`education.credit_student.*` and the Forms 1098-T).
 *   - Engine amounts, because another section computes them:
 *       agi: Form 1040 line 11b (§ 62). No module checks this line.
 *       taxBeforeCredits: Form 1040 line 18 (§§ 1 and 55, and recaptured credits). No module checks all of it.
 *       creditsTakenFirst: Schedule 3 lines 1, 2, 6d and 6l (§§ 901, 21, 22 and 6227). No module checks
 *       lines 6d and 6l.
 *     The last two are also unchecked here on most returns: they set line 19 only when the tax is less
 *     than the credits. The run names the scenarios where an error in them would pass.
 *   - Constants, because no fact states them: each number was issued by the due date of the return;
 *     each student chooses the American opportunity credit; no required nonacademic fee is stated apart from the
 *     tuition; excludedForeignIncome and foreignHousingDeduction are 0, because the engine reports a
 *     gap on a return with Form 2555, and such a return is left out. Each period is at the student's first
 *     school: no fact ties a period to a school. The module's reading of (g)(8) does not use it
 *     (25A-G8-STATEMENT-EACH-SCHOOL).
 *
 * An answer that the scenario does not state is not guessed. The check runs once for each value the
 * answer can have (`READINGS`), and each run must pass. A stated "earned income was not less than
 * half of the support" is read as more than half: the fact does not tell exactly half apart.
 *
 * What is checked (`ReturnSnapshot`) comes from the engine's lines. Few scenarios have a student, so
 * the run prints which limits they reach, and it compares the engine's own functions for this form
 * with the module on many made-up filers.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import type { EducationCreditStudentFactValue } from "../../../../engine/src/facts/index.js";
import factsMod from "../../../../engine/src/facts/index.js";
import type { PhaseOutLines } from "../../../../engine/src/federal/8863/lines.js";
import linesMod from "../../../../engine/src/federal/8863/lines.js";
import filingInfoMod from "../../../../engine/src/filingInfo.js";
import registryMod from "../../../../engine/src/registry.js";
import type { DerivationContext } from "../../../../engine/src/types.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";
import { puertoRicoIncome, samoaIncome } from "./excludedIncome.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getDependentFacts, getEducationCreditStudentFacts, isClaimedDependent, readForm1098TFact } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");
const { creditLimitLines, partILines, partIILines } =
  linesMod as typeof import("../../../../engine/src/federal/8863/lines.js");
const { resolveFilingInfo } =
  filingInfoMod as typeof import("../../../../engine/src/filingInfo.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type FilingInfo = ReturnType<typeof resolveFilingInfo>;
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & {
  filingInfo: FilingInfo;
  ctx: DerivationContext;
};

/*
 * A scenario can leave a form out of its list. With a student, the run adds the forms that this check
 * reads, so that Form 8862 is missing only when the return does not hold it. The run also returns its
 * context, which its type does not show.
 */
const EDUCATION_FORMS = ["form-8863", "schedule-3", "form-8862"];
function evaluate(scenario: Scenario): Promise<Evaluated> {
  const listed = scenario.forms.map((form) => form.formId);
  const more = getEducationCreditStudentFacts(scenario.facts).length > 0 ? EDUCATION_FORMS : [];
  const formIds = [...new Set([...listed, ...more])];
  return evaluateScenarioForms(scenario, formIds) as unknown as Promise<Evaluated>;
}

const here = dirname(fileURLToPath(import.meta.url));
const formalRequire = createRequire(resolve(here, "../../../package.json"));

const { M, T, _dafny, BigNumber } = vm.runInNewContext(
  `${readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8")}
  ;({ M: IRC__025A__Education, T: TaxCore, _dafny, BigNumber })`,
  { require: formalRequire, console, process, Buffer },
);

const seq = (items: unknown[]) => _dafny.Seq.of(...items);

function int(value: number) {
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole number`);
  return new BigNumber(value);
}

/* The module counts expenses in cents. */
function cents(dollars: number) {
  const amount = Math.round(dollars * 100);
  if (Math.abs(amount - dollars * 100) > 1e-6) {
    throw new Error(`${dollars} is not a whole number of cents`);
  }
  return int(amount);
}

/*
 * ---------------------------------------------------------------------------
 * Facts and lines, first as plain values in dollars, then as the module's datatypes
 * ---------------------------------------------------------------------------
 */

interface IdNumber {
  socialSecurity: boolean;
  issuedByDueDate: boolean;
}

interface Institution {
  statementReceived: boolean;
  statementExcused: boolean;
  employerNumberOnReturn: boolean;
}

interface Period {
  /* The place of its school in the student's list; the first one when it is not stated. */
  school?: number;
  tuitionAndFees: number;
  nonacademicFees?: Array<{ personalExpense: boolean; amount: number }>;
  courseMaterials?: number;
  taxFreeAssistance?: number;
  assistanceBeforeFiling?: number;
  refunds?: number;
  endsNextYear?: boolean;
}

interface Student {
  who: "Taxpayer" | "Spouse" | "ClaimedDependent" | "SomeoneElse";
  number?: IdNumber;
  institutions: Institution[];
  creditInFourPriorYears: boolean;
  halfTimeInDegreeProgram: boolean;
  completedFirstFourYears: boolean;
  drugFelony: "NoConviction" | "ConvictedByYearEnd" | "ConvictedNextYear";
  choosesOpportunity: boolean;
  periods: Period[];
}

type Earned = "LessThanHalfOfSupport" | "ExactlyHalfOfSupport" | "MoreThanHalfOfSupport";
type Status = "Single" | "MFJ" | "MFS" | "HOH" | "QSS";

interface CreditFacts {
  filingStatus: Status;
  filerNumbers: IdNumber[];
  claimedAsDependent: boolean;
  nonresidentAlien: boolean;
  barredFromOpportunity: boolean;
  opportunityDeniedBefore: boolean;
  birthDate: [number, number, number];
  fullTimeStudent: boolean;
  earnedIncome: Earned;
  parentAlive: boolean;
  residentOfPossession: boolean;
  agi: number;
  excludedForeignIncome: number;
  foreignHousingDeduction: number;
  excludedSamoaIncome: number;
  excludedPuertoRicoIncome: number;
  deductionsDenied: number;
  taxBeforeCredits: number;
  creditsTakenFirst: number;
  students: Student[];
}

/* Undefined: the lines are blank. No `ratio`: the part stopped at line 4 or 15. */
interface Phase {
  limit: number;
  magi: number;
  ratio?: { room: number; range: number; digits: number; places: number };
}

interface Form8863 {
  /* Lines 27 to 31 of each student. */
  students: number[][];
  partI: {
    line1: number;
    phase?: Phase;
    box: boolean;
    line7: number;
    line8: number;
    line9: number;
  };
  partII: {
    line10: number;
    line11: number;
    line12: number;
    phase?: Phase;
    line18: number;
    line19: number;
  };
}

interface Lines {
  form8863?: Form8863;
  form1040Line29: number;
  schedule3Line3: number;
  form8862: boolean;
}

const idNumber = (number: IdNumber | undefined) =>
  number === undefined
    ? M.IdNumber.create_NoNumber()
    : M.IdNumber.create_IdNumber(number.socialSecurity, number.issuedByDueDate);

const periodOf = (period: Period) =>
  M.AcademicPeriod.create_AcademicPeriod(
    int(period.school ?? 0),
    cents(period.tuitionAndFees),
    seq(
      (period.nonacademicFees ?? []).map((fee) =>
        M.RequiredFee.create_RequiredFee(fee.personalExpense, cents(fee.amount)),
      ),
    ),
    cents(period.courseMaterials ?? 0),
    cents(period.taxFreeAssistance ?? 0),
    cents(period.assistanceBeforeFiling ?? 0),
    cents(period.refunds ?? 0),
    period.endsNextYear === true,
  );

const studentOf = (student: Student) =>
  M.Student.create_Student(
    M.StudentIs[`create_${student.who}`](),
    idNumber(student.number),
    seq(
      student.institutions.map((one) =>
        M.Institution.create_Institution(
          one.statementReceived,
          one.statementExcused,
          one.employerNumberOnReturn,
        ),
      ),
    ),
    student.creditInFourPriorYears,
    student.halfTimeInDegreeProgram,
    student.completedFirstFourYears,
    M.DrugFelony[`create_${student.drugFelony}`](),
    student.choosesOpportunity,
    seq(student.periods.map(periodOf)),
  );

const factsOf = (facts: CreditFacts) =>
  M.Facts.create_Facts(
    T.FilingStatus[`create_${facts.filingStatus}`](),
    seq(facts.filerNumbers.map(idNumber)),
    facts.claimedAsDependent,
    facts.nonresidentAlien,
    facts.barredFromOpportunity,
    facts.opportunityDeniedBefore,
    M.Date.create_Date(...facts.birthDate.map(int)),
    facts.fullTimeStudent,
    M.EarnedIncome[`create_${facts.earnedIncome}`](),
    facts.parentAlive,
    facts.residentOfPossession,
    int(facts.agi),
    int(facts.excludedForeignIncome),
    int(facts.foreignHousingDeduction),
    int(facts.excludedSamoaIncome),
    int(facts.excludedPuertoRicoIncome),
    int(facts.deductionsDenied),
    int(facts.taxBeforeCredits),
    int(facts.creditsTakenFirst),
    seq(facts.students.map(studentOf)),
  );

function phaseOf(phase: Phase | undefined) {
  if (phase === undefined) return M.PhaseOut.create_NotFigured();
  const [limit, magi] = [int(phase.limit), int(phase.magi)];
  if (phase.ratio === undefined) return M.PhaseOut.create_OverTheLimit(limit, magi);
  const { room, range, digits, places } = phase.ratio;
  return M.PhaseOut.create_UnderTheLimit(
    limit,
    magi,
    int(room),
    int(range),
    M.Decimal.create_Decimal(int(digits), int(places)),
  );
}

function formOf(form: Form8863 | undefined) {
  if (form === undefined) return M.Form8863.create_NotFiled();
  const { partI, partII } = form;
  return M.Form8863.create_Filed(
    seq(form.students.map((lines) => M.StudentLines.create_StudentLines(...lines.map(int)))),
    M.PartI.create_PartI(
      int(partI.line1),
      phaseOf(partI.phase),
      partI.box,
      int(partI.line7),
      int(partI.line8),
      int(partI.line9),
    ),
    M.PartII.create_PartII(
      int(partII.line10),
      int(partII.line11),
      int(partII.line12),
      phaseOf(partII.phase),
      int(partII.line18),
      int(partII.line19),
    ),
  );
}

interface Violation {
  clause: string;
  expected: number;
  actual: number;
  text: string;
}

function check(facts: CreditFacts, lines: Lines): Violation[] {
  const snapshot = M.ReturnSnapshot.create_ReturnSnapshot(
    formOf(lines.form8863),
    int(lines.form1040Line29),
    int(lines.schedule3Line3),
    lines.form8862,
  );
  const found = M.__default.Check__IRC__025A(factsOf(facts), snapshot);
  return Array.from({ length: found.length }, (_, index) => {
    const one = found[index];
    const clause = one.dtor_clause.toVerbatimString(false);
    const reason = one.dtor_reason.toVerbatimString(false);
    const [expected, actual] = [one.dtor_expected.toNumber(), one.dtor_actual.toNumber()];
    return {
      clause,
      expected,
      actual,
      text: `${clause} (${reason}): expected ${expected}, actual ${actual}`,
    };
  });
}

/*
 * ---------------------------------------------------------------------------
 * The facts of one return
 * ---------------------------------------------------------------------------
 */

/* One value for each answer that a return can leave unstated. */
interface Reading {
  fullTimeStudent: boolean;
  earnedIncome: Earned;
  parentAlive: boolean;
  /* Each period ends in 2026, and each student was convicted in 2026. */
  nextYear: boolean;
}

const EITHER = [true, false];
const EARNED: Earned[] = ["LessThanHalfOfSupport", "ExactlyHalfOfSupport", "MoreThanHalfOfSupport"];
const READINGS: Reading[] = EITHER.flatMap((fullTimeStudent) =>
  EARNED.flatMap((earnedIncome) =>
    EITHER.flatMap((parentAlive) =>
      EITHER.map((nextYear) => ({ fullTimeStudent, earnedIncome, parentAlive, nextYear })),
    ),
  ),
);

type FactRow = Scenario["facts"][number];

const digitsOf = (text: unknown) =>
  typeof text === "string" ? [...text].filter((char) => char >= "0" && char <= "9").join("") : "";

function dateOf(text: unknown): [number, number, number] {
  const parts = typeof text === "string" ? text.split(/[/-]/).map(Number) : [];
  if (parts.length !== 3) throw new Error("The filer's date of birth is not stated");
  const [first, second, third] = parts;
  return first > 1000 ? [first, second, third] : [third, first, second];
}

/* An ITIN and an ATIN begin with 9; a social security number never does. */
const isOtherNumber = (number: string) => number.startsWith("9");

function studentFrom(
  value: EducationCreditStudentFactValue,
  rows: FactRow[],
  byKey: ReadonlyMap<string, unknown>,
  nextYear: boolean,
): Student {
  const number = digitsOf(value.studentSsn);
  const taxpayer = digitsOf(byKey.get("identity.ssn"));
  const spouse = digitsOf(byKey.get("identity.spouse.ssn"));
  const dependent = getDependentFacts(rows)
    .map((fact) => fact.dependent)
    .filter(isClaimedDependent)
    .find((one) => number !== "" && [digitsOf(one.ssn), digitsOf(one.tin)].includes(number));
  const other =
    isOtherNumber(number) ||
    dependent?.ssnNotValidForEmployment === true ||
    (number === taxpayer && byKey.get("identity.ssn_is_itin") === true) ||
    (number === spouse && byKey.get("identity.spouse.ssn_is_itin") === true);
  /* The fact states one excuse, for a student whose schools all sent no statement. */
  const statementExcused = ["not_required", "requested"].includes(value.form1098TException ?? "");
  const institutions = value.institutions.map((one) => {
    const form = readForm1098TFact(byKey, one.form1098TKey);
    return {
      statementReceived: form !== undefined || one.received2025Form1098T === true,
      statementExcused,
      employerNumberOnReturn: digitsOf(form?.filerEin ?? one.ein).length === 9,
    };
  });
  return {
    who:
      number === taxpayer
        ? "Taxpayer"
        : number === spouse
          ? "Spouse"
          : dependent
            ? "ClaimedDependent"
            : "SomeoneElse",
    number: number === "" ? undefined : { socialSecurity: !other, issuedByDueDate: true },
    institutions,
    creditInFourPriorYears: value.aocClaimedFourPriorYears,
    halfTimeInDegreeProgram: value.enrolledHalfTimeInProgram,
    completedFirstFourYears: value.completedFirstFourYears,
    drugFelony: value.felonyDrugConviction
      ? "ConvictedByYearEnd"
      : nextYear
        ? "ConvictedNextYear"
        : "NoConviction",
    choosesOpportunity: true,
    periods: value.academicPeriods.map((period) => ({
      tuitionAndFees: period.tuitionAndFeesPaid,
      courseMaterials: period.courseMaterialsPaid,
      taxFreeAssistance: period.taxFreeAssistance,
      assistanceBeforeFiling: period.taxFreeAssistanceAfter2025,
      refunds: period.refunds,
      endsNextYear: nextYear,
    })),
  };
}

const STATUSES: Record<string, Status> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

/* The amounts that other sections compute. */
type OtherSections = Pick<CreditFacts, "agi" | "taxBeforeCredits" | "creditsTakenFirst">;

function readFacts(
  rows: FactRow[],
  info: FilingInfo,
  others: OtherSections,
  reading: Reading,
): CreditFacts {
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const status = STATUSES[info.filingStatus ?? ""];
  if (status === undefined) throw new Error("The filing status is not known");
  const answers = (byKey.get("education.aoc_refundable_answers") ?? {}) as Record<
    string,
    boolean | undefined
  >;
  const less = answers.earnedIncomeLessThanHalfOfSupport;
  const puertoRico = puertoRicoIncome(rows);
  const samoa = samoaIncome(rows);
  const filers = status === "MFJ" ? ["identity", "identity.spouse"] : ["identity"];
  return {
    filingStatus: status,
    filerNumbers: filers.map((who) => ({
      socialSecurity:
        byKey.get(`${who}.ssn_is_itin`) !== true &&
        !isOtherNumber(digitsOf(byKey.get(`${who}.ssn`))),
      issuedByDueDate: true,
    })),
    /*
     * The engine asks this only of a filer who is the student, on a return that is not joint. A filer
     * who is claimed has no dependents of his own (§ 152(b)(1)).
     */
    claimedAsDependent: byKey.get("student_loan.claimed_as_dependent") === true,
    nonresidentAlien: byKey.get("eic.nonresident_alien") === true,
    barredFromOpportunity: byKey.get("aotc.barred_by_irs") === true,
    opportunityDeniedBefore: byKey.get("aotc.denied_in_earlier_year") === true,
    birthDate: dateOf(byKey.get("identity.dob")),
    fullTimeStudent: answers.fullTimeStudent ?? reading.fullTimeStudent,
    earnedIncome:
      less === undefined
        ? reading.earnedIncome
        : less
          ? "LessThanHalfOfSupport"
          : "MoreThanHalfOfSupport",
    parentAlive: answers.parentAlive ?? reading.parentAlive,
    residentOfPossession: puertoRico !== undefined || info.mustFile?.["form-4563"]?.value === true,
    excludedForeignIncome: 0,
    foreignHousingDeduction: 0,
    excludedSamoaIncome: samoa?.excluded ?? 0,
    excludedPuertoRicoIncome: puertoRico?.excluded ?? 0,
    deductionsDenied: (samoa?.denied ?? 0) + (puertoRico?.denied ?? 0),
    ...others,
    students: getEducationCreditStudentFacts(rows).map((fact) =>
      studentFrom(fact.value, rows, byKey, reading.nextYear),
    ),
  };
}

/*
 * ---------------------------------------------------------------------------
 * The engine's lines
 * ---------------------------------------------------------------------------
 */

const PART = "form-8863.0.line.";
const PART_III = "form-8863.1.line.";
const AGI = "form-1040.line.11b";
const TAX = "form-1040.line.18";
const LINE_29 = "form-1040.line.29";
const CREDITS_FIRST = ["1", "2", "6d", "6l"].map((line) => `schedule-3.0.line.${line}`);
const STUDENT_LINES = [
  "27_aoc_adjusted_qualified_expenses",
  "28_subtract_2000_from_line27",
  "29_multiply_line28_by_25_percent",
  "30_aoc_tentative_credit_student",
  "31_llc_adjusted_qualified_expenses",
].map((name) => PART_III + name);

type Fields = ReadonlyMap<string, { ok: boolean; value?: unknown; reason?: string }>;

const fieldsOf = (form: { fields: ReadonlyArray<{ fieldId: string; result: unknown }> }): Fields =>
  new Map(form.fields.map((field) => [field.fieldId, field.result])) as Fields;

const isGap = (result: object | undefined) =>
  result !== undefined && "unsupported" in result && result.unsupported === true;

/* A reader of one form's fields. `must` fails on a blank; `skipped` is 0 for a line the form skips. */
function readerOf(fields: Fields) {
  const read = (id: string): unknown => {
    assertCatalogFieldId(id);
    const result = fields.get(id);
    return result?.ok ? result.value : undefined;
  };
  const must = (id: string): number => {
    const value = read(id);
    if (typeof value !== "number") throw new Error(`${id} is blank`);
    return value;
  };
  const skipped = (id: string): number => (read(id) === undefined ? 0 : must(id));
  return { read, must, skipped };
}

type Reader = ReturnType<typeof readerOf>;

/* Lines 2 to 6 or 13 to 17. A part prints all of them, or stops after line 4 or 15, or none. */
function readPhase({ read, must }: Reader, names: string[]): Phase | undefined {
  const [limit, magi, room, range, whole, fraction] = names.map((name) => PART + name);
  const printed = [limit, magi, room, range, whole, fraction].map((id) => read(id) !== undefined);
  if (printed.every((one) => !one)) return undefined;
  const base = { limit: must(limit), magi: must(magi) };
  if (must(room) <= 0 && printed.slice(3).every((one) => !one)) return base;
  const [before, after] = [String(read(whole)), String(read(fraction))];
  if (!/^\d$/.test(before) || !/^\d+$/.test(after)) throw new Error(`${whole} is not a decimal`);
  return {
    ...base,
    ratio: {
      room: must(room),
      range: must(range),
      digits: Number(before + after),
      places: after.length,
    },
  };
}

/* Part III of each student. A page for a third institution prints no line after 22. */
function readStudents(result: Evaluated): number[][] {
  const spec = getFormSpec("form-8863");
  const pages = result.filingInfo.form8863?.pages ?? [];
  /* A copy reads the lines of the other forms, and starts with none of its own (renderCopies.ts). */
  const others = [...result.forms].filter(([id]) => id !== "form-8863");
  const shared = {
    fieldResults: new Map(others.flatMap(([, form]) => [...fieldsOf(form)])),
    formMustFiles: new Map([...result.forms].map(([id, form]) => [id, form.mustFile])),
    settling: true,
  } as unknown as Parameters<typeof evaluateForm>[3];
  return pages.flatMap((page, index) => {
    if (page.continuation) return [];
    const filingInfo = spec.copies!.select(result.filingInfo, index);
    const copy = evaluateForm(
      "form-8863",
      { ...result.ctx, filingInfo } as DerivationContext,
      result.catalog,
      shared,
    );
    const reader = readerOf(fieldsOf(copy));
    const opportunity = reader.read(STUDENT_LINES[0]) !== undefined;
    return [
      STUDENT_LINES.map((id, line) =>
        (opportunity ? line < 4 : line === 4) ? reader.must(id) : reader.skipped(id),
      ),
    ];
  });
}

function readForm(result: Evaluated): Form8863 {
  const reader = readerOf(fieldsOf(result.forms.get("form-8863")!));
  const { read, must, skipped } = reader;
  const phaseI = readPhase(reader, [
    "2_filing_status_limit",
    "3_modified_agi",
    "4_limit_minus_agi",
    "5_phaseout_range",
    "6_phaseout_decimal_whole",
    "6_phaseout_decimal_fraction",
  ]);
  const phaseII = readPhase(reader, [
    "13_filing_status_limit",
    "14_modified_agi",
    "15_limit_minus_agi",
    "16_phaseout_range",
    "17_phaseout_decimal_whole",
    "17_phaseout_decimal_fraction",
  ]);
  const box = read(`${PART}7_under_24_no_refundable_credit`) === true;
  const line10 = must(`${PART}10_total_part3_line_31`);
  /* Lines 7 to 9 are blank with no Part I and after the stop on line 4; line 8 also with the box. */
  const inPartI = phaseI?.ratio ? must : skipped;
  const inPartII = line10 > 0 ? must : skipped;
  return {
    students: readStudents(result),
    partI: {
      line1: (phaseI ? must : skipped)(`${PART}1_total_part3_line_30`),
      phase: phaseI,
      box,
      line7: inPartI(`${PART}7_tentative_american_opportunity_credit`),
      line8: (box ? skipped : inPartI)(`${PART}8_refundable_american_opportunity_credit`),
      line9: inPartI(`${PART}9_nonrefundable_american_opportunity_credit`),
    },
    partII: {
      line10,
      line11: inPartII(`${PART}11_smaller_of_line_10_or_10000`),
      line12: inPartII(`${PART}12_tentative_lifetime_learning_credit`),
      phase: phaseII,
      line18: must(`${PART}18_lifetime_learning_credit_after_phaseout`),
      line19: must(`${PART}19_nonrefundable_education_credits`),
    },
  };
}

function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile !== undefined && mustFile.ok && mustFile.value === true;
}

function readerFor(result: Evaluated, formId: string): Reader {
  const form = files(result, formId) ? result.forms.get(formId) : undefined;
  return readerOf(form ? fieldsOf(form) : new Map());
}

const readLines = (result: Evaluated): Lines => ({
  form8863: files(result, "form-8863") ? readForm(result) : undefined,
  form1040Line29: readerFor(result, "form-1040").skipped(LINE_29),
  schedule3Line3: readerFor(result, "schedule-3").skipped("schedule-3.0.line.3"),
  form8862: files(result, "form-8862"),
});

function readOtherSections(result: Evaluated): OtherSections {
  const { must } = readerFor(result, "form-1040");
  const { skipped } = readerFor(result, "schedule-3");
  return {
    agi: must(AGI),
    taxBeforeCredits: must(TAX),
    creditsTakenFirst: CREDITS_FIRST.reduce((total, id) => total + skipped(id), 0),
  };
}

/* The first line of the form that the engine does not compute. */
function gapOf(result: Evaluated): string | undefined {
  if (!files(result, "form-8863")) return undefined;
  const results = [...fieldsOf(result.forms.get("form-8863")!).values()];
  return results.find(isGap)?.reason;
}

interface CheckedReturn {
  name: string;
  facts: CreditFacts;
  lines: Lines;
}

/* Every reading of the unstated answers must pass. A blank key line throws, and the run stops. */
function checkReturn(scenario: Scenario, result: Evaluated) {
  const others = readOtherSections(result);
  const lines = readLines(result);
  const facts = READINGS.map((reading) =>
    readFacts(scenario.facts, result.filingInfo, others, reading),
  );
  const problems = new Set(facts.flatMap((one) => check(one, lines)).map(({ text }) => text));
  return { checked: { name: scenario.name, facts: facts[0], lines }, problems: [...problems] };
}

/* A scenario with no student: no form, and no credit on Form 1040 or Schedule 3. No module runs. */
function checkNoStudent(scenario: Scenario, result: Evaluated, tracker: SweepTracker) {
  const lines = readLines(result);
  if (lines.form8863 || lines.form1040Line29 !== 0 || lines.schedule3Line3 !== 0) {
    tracker.recordFail(`${scenario.name}: an education credit with no student`);
  }
}

/*
 * ---------------------------------------------------------------------------
 * Made-up returns: a scenario with other answers, through the whole engine
 * ---------------------------------------------------------------------------
 */

type Changes = Record<string, unknown>;

const puertoRico = (excluded: number) => ({
  excludedIncome: excluded,
  excludedGrossIncome: excluded,
  socialSecurityTaxWithheld: 0,
  medicareTaxWithheld: 0,
});

/* A change to undefined takes the fact away. */
function variantOf(base: Scenario, name: string, changes: Changes): Scenario {
  const rows = base.facts.map((row) =>
    row.key in changes ? { ...row, value: changes[row.key] } : row,
  );
  const known = new Set(base.facts.map((row) => row.key));
  const added = Object.entries(changes)
    .filter(([key]) => !known.has(key))
    .map(([key, value]) => ({
      ...base.facts[0],
      id: `f-${key}`,
      key,
      value,
      category: key.startsWith("puerto_rico") ? "foreign" : key.split(".")[0],
    }));
  return {
    ...base,
    name,
    facts: [...rows, ...added].filter((row) => row.value !== undefined),
    knownMismatches: undefined,
  };
}

const STUDENT = "education.credit_student.bashere";

/*
 * Most use the single filer of the scenario `bashere`, who is the student; receipts move the income.
 * `lini` claims a student and takes the standard deduction. `berylla` lives in American Samoa.
 */
function madeUpReturns(base: Scenario, lini: Scenario, berylla: Scenario) {
  const row = (key: string) => {
    const found = base.facts.find((fact) => fact.key === key);
    if (!found) throw new Error(`The scenario ${base.name} has no fact ${key}`);
    return found.value as Record<string, unknown>;
  };
  const businessKey = base.facts.find((fact) => fact.key.includes("calloway-lights"))?.key;
  if (!businessKey) throw new Error("The business of bashere is missing");
  const receipts = (grossReceipts: number): Changes => ({
    [businessKey]: { ...row(businessKey), grossReceipts },
  });
  const student = (changes: Changes): Changes => ({ [STUDENT]: { ...row(STUDENT), ...changes } });
  const period = { description: "Fall 2025", tuitionAndFeesPaid: 4000, taxFreeAssistance: 0 };
  const young: Changes = {
    "identity.dob": "07/19/2005",
    "education.aoc_refundable_answers": {
      fullTimeStudent: true,
      earnedIncomeLessThanHalfOfSupport: true,
      parentAlive: true,
    },
  };
  const made = (name: string, changes: Changes) => variantOf(base, name, changes);
  const graduate = { ...row(STUDENT), completedFirstFourYears: true };
  const linisStudent = lini.facts.find((fact) => fact.key.startsWith("education.credit_student."))!;
  const samoa = berylla.facts.find((fact) => fact.key.includes("samoa"))!;
  const denied: Changes = { "aotc.denied_in_earlier_year": true };
  /* Berylla as a graduate student, with this income from American Samoa. */
  const inSamoa = (name: string, income: Changes) =>
    variantOf(berylla, name, {
      [samoa.key]: { ...(samoa.value as object), ...income },
      [STUDENT]: {
        ...graduate,
        studentSsn: berylla.facts.find((fact) => fact.key === "identity.ssn")!.value,
        institutions: [COLLEGE],
      },
      "student_loan.claimed_as_dependent": false,
    });
  return {
    addBacks: [
      variantOf(lini, "a resident of Puerto Rico, a graduate student, income in the range", {
        "puerto_rico.residence": puertoRico(35000),
        [linisStudent.key]: { ...(linisStudent.value as object), completedFirstFourYears: true },
      }),
      inSamoa("a resident of American Samoa, a graduate student, income in the range", {
        wages: { amount: 42000, medicareWages: 42000 },
        business: undefined,
        rentalAndRoyalties: undefined,
        farm: undefined,
      }),
    ],
    samoaWithDeductions: inSamoa("a resident of American Samoa with a business", {
      wages: { amount: 37000, medicareWages: 37000 },
    }),
    pass: [
      made("denied before, income in the range", { ...denied, ...receipts(65234) }),
      made("denied before, income over the limit", { ...denied, ...receipts(90000) }),
      made("filer and student with an ITIN", { "identity.ssn_is_itin": true }),
      made("income in the phase-out range", receipts(65234)),
      made("income over the limit", receipts(90000)),
      made("a student aged 20 with little earned income", young),
      made("four years of the credit before", student({ aocClaimedFourPriorYears: true })),
      made("a drug conviction in 2025", student({ felonyDrugConviction: true })),
      made("lifetime learning expenses over $10,000, income in the range", {
        ...receipts(65234),
        ...student({
          completedFirstFourYears: true,
          academicPeriods: [{ ...period, tuitionAndFeesPaid: 12345.67 }],
        }),
      }),
      made("assistance over the expenses of one period", {
        ...student({
          academicPeriods: [
            { ...period, taxFreeAssistance: 5000 },
            { ...period, tuitionAndFeesPaid: 1500.5, courseMaterialsPaid: 300.25, refunds: 100 },
          ],
        }),
      }),
      made("no Form 1098-T, and no excuse", {
        "payer.mission-trail-cc.1098t.bashere": undefined,
        ...student({
          institutions: [
            {
              name: "A college",
              address: "1 Main Street",
              ein: "00-0002212",
              received2025Form1098T: false,
              received2024Form1098TBox7: false,
            },
          ],
          form1098TException: "neither",
        }),
      }),
    ],
    young,
    made,
  };
}

/*
 * Where the engine differs from the module. No scenario reaches them, so no scenario fails. An entry
 * that no longer differs fails: remove it.
 */
interface KnownDifference {
  what: string;
  why: string;
  scenario: Scenario;
  adjust?: (facts: CreditFacts) => CreditFacts;
  /* Every clause that must report a violation: the module's amount, then the engine's. */
  differs: Record<string, [number, number]>;
}

function knownDifferences(
  returns: ReturnType<typeof madeUpReturns>,
  withStandardDeduction: Scenario,
): KnownDifference[] {
  const { made, young, samoaWithDeductions } = returns;
  return [
    {
      what: "a resident of American Samoa whose excluded income has $5,450 of denied deductions",
      why: "25A-D2-DENIED-DEDUCTIONS: section 25A(d)(2) adds the amount excluded, and the engine adds the net income",
      scenario: samoaWithDeductions,
      differs: {
        "8863 Part II income": [89154, 83704],
        "8863 Part II room": [846, 6296],
        "8863 Part II ratio": [85, 630],
        "8863 line 18": [68, 504],
        "8863 line 19": [68, 504],
      },
    },
    {
      what: "a bona fide resident of Puerto Rico with $4,000 of tuition",
      why: "25A-I-POSSESSION-RESIDENT: Pub. L. 111-5 § 1004(c)(2) gives such a filer no refundable part, and Pub. 1321 says that Puerto Rico pays it. The engine makes 40 percent refundable (8863/refund.ts asks no question about it)",
      scenario: variantOf(withStandardDeduction, "Puerto Rico", {
        "puerto_rico.residence": puertoRico(1000),
      }),
      differs: {
        "8863 line 8": [0, 1000],
        "8863 line 9": [2500, 1500],
        "8863 line 19": [2500, 1500],
      },
    },
    {
      what: "a student aged 20 whose earned income is exactly half of the support",
      why: '25A-I-HALF-OF-SUPPORT: section 1(g)(2)(A)(ii)(II) says "does not exceed one-half", and the form asks "less than one-half". The engine follows the form, and its fact does not tell exactly half apart',
      scenario: made("exactly half", {
        ...young,
        "education.aoc_refundable_answers": {
          fullTimeStudent: true,
          earnedIncomeLessThanHalfOfSupport: false,
          parentAlive: true,
        },
      }),
      adjust: (facts) => ({ ...facts, earnedIncome: "ExactlyHalfOfSupport", parentAlive: true }),
      differs: {
        "8863 line 7 box": [1, 0],
        "8863 line 8": [0, 1000],
        "8863 line 9": [2500, 1500],
        "8863 line 19": [2500, 1500],
      },
    },
  ];
}

/* Whose student is it: a decision at intake. The engine takes it as made, and no question checks it. */
function intakeCases({ made }: ReturnType<typeof madeUpReturns>): KnownDifference[] {
  return [
    {
      what: "a student who is not the filer, the spouse or a claimed dependent",
      why: "section 25A(f)(1)(A) counts the filer, the spouse and a claimed dependent. Missing question: no one asks whose student this is, and nothing compares the number on line 21 with page 1 of the return",
      scenario: made("someone else", {
        [STUDENT]: {
          ...(made("x", {}).facts.find((row) => row.key === STUDENT)!.value as object),
          studentSsn: "400-00-9999",
        },
      }),
      differs: {
        "8863 line 27": [0, 4000],
        "8863 line 28": [0, 2000],
        "8863 line 29": [0, 500],
        "8863 line 30": [0, 2500],
        "8863 line 1": [0, 2500],
        "8863 line 7": [0, 2500],
        "8863 line 8": [0, 1000],
        "8863 line 9": [0, 1500],
        "8863 line 19": [0, 1500],
      },
    },
  ];
}

/*
 * ---------------------------------------------------------------------------
 * The engine's functions for this form, on many made-up filers
 * ---------------------------------------------------------------------------
 */

const plainPhase = (phase: PhaseOutLines): Phase => ({
  limit: phase.limit,
  magi: phase.magi,
  ratio:
    phase.range === undefined || phase.decimal === undefined
      ? undefined
      : {
          room: phase.room,
          range: phase.range,
          digits: Math.round(phase.decimal * 1000),
          places: 3,
        },
});

/* As credit.ts joins them: Part I, Part II and the Credit Limit Worksheet. */
function engineLines(info: FilingInfo, others: OtherSections): Lines {
  const figured = info.form8863;
  if (figured === undefined) throw new Error("The engine did not figure Form 8863");
  const joint = info.filingStatus === "married_filing_jointly";
  const one = figured.americanOpportunity
    ? partILines(figured.line1, others.agi, joint, figured.refund.kind === "refundable")
    : undefined;
  const two = partIILines(figured.line10, others.agi, joint);
  const limit = creditLimitLines(two.line18, one?.line9 ?? 0, others.taxBeforeCredits, [
    others.creditsTakenFirst,
  ]);
  return {
    form8863: {
      students: figured.students.map(({ americanOpportunity: lines, line31 }) => [
        lines?.line27 ?? 0,
        lines?.line28 ?? 0,
        lines?.line29 ?? 0,
        lines?.line30 ?? 0,
        line31 ?? 0,
      ]),
      partI: {
        line1: one?.line1 ?? 0,
        phase: one ? plainPhase(one) : undefined,
        box: one?.line7Box === true,
        line7: one?.line7 ?? 0,
        line8: one?.line8 ?? 0,
        line9: one?.line9 ?? 0,
      },
      partII: {
        line10: two.line10,
        line11: two.line11 ?? 0,
        line12: two.line12 ?? 0,
        phase: two.phase ? plainPhase(two.phase) : undefined,
        line18: two.line18,
        line19: limit.line7,
      },
    },
    form1040Line29: one?.line8 ?? 0,
    schedule3Line3: limit.line7,
    form8862: false,
  };
}

const PERIOD = { description: "2025", tuitionAndFeesPaid: 0, taxFreeAssistance: 0 };
const COLLEGE = {
  name: "A college",
  address: "1 Main Street",
  ein: "00-0002212",
  received2025Form1098T: true,
  received2024Form1098TBox7: false,
};
const OWN: EducationCreditStudentFactValue = {
  studentName: "A student",
  studentSsn: "400-00-0001",
  institutions: [COLLEGE],
  aocClaimedFourPriorYears: false,
  enrolledHalfTimeInProgram: true,
  completedFirstFourYears: false,
  felonyDrugConviction: false,
  academicPeriods: [],
};
const CHILD = { ...OWN, studentSsn: "400-00-0002" };
const paid = (...amounts: number[]) =>
  amounts.map((tuitionAndFeesPaid) => ({ ...PERIOD, tuitionAndFeesPaid }));

const STUDENT_SETS: EducationCreditStudentFactValue[][] = [
  ...[0.49, 0.5, 1999.5, 2000, 2001, 2001.99, 3999, 4000, 9000].map((amount) => [
    { ...OWN, academicPeriods: paid(amount) },
  ]),
  ...[12, 13, 2222, 9999.5, 10000, 25000].map((amount) => [
    { ...OWN, completedFirstFourYears: true, academicPeriods: paid(amount) },
  ]),
  [{ ...OWN, aocClaimedFourPriorYears: true, academicPeriods: paid(3000) }],
  [{ ...OWN, enrolledHalfTimeInProgram: false, academicPeriods: paid(3000) }],
  [{ ...OWN, felonyDrugConviction: true, academicPeriods: paid(3000) }],
  [
    {
      ...OWN,
      academicPeriods: [
        {
          ...PERIOD,
          tuitionAndFeesPaid: 1000.4,
          courseMaterialsPaid: 700.35,
          taxFreeAssistance: 9000,
        },
        {
          ...PERIOD,
          tuitionAndFeesPaid: 2500.4,
          courseMaterialsPaid: 700.35,
          taxFreeAssistance: 200.1,
          taxFreeAssistanceAfter2025: 100,
          refunds: 50,
        },
      ],
    },
  ],
  [
    { ...OWN, completedFirstFourYears: true, academicPeriods: paid(8000, 1500) },
    { ...CHILD, academicPeriods: paid(2600) },
  ],
  [
    { ...OWN, academicPeriods: paid(3333) },
    { ...CHILD, enrolledHalfTimeInProgram: false, academicPeriods: paid(7777) },
  ],
  [
    { ...OWN, academicPeriods: paid(5000) },
    { ...CHILD, academicPeriods: paid(1234.56) },
  ],
  [
    {
      ...OWN,
      institutions: [{ ...COLLEGE, received2025Form1098T: false }],
      form1098TException: "neither",
      academicPeriods: paid(4000),
    },
  ],
  /* One of two schools sent the form: the engine asks for no excuse, and all expenses count. */
  [
    {
      ...OWN,
      institutions: [COLLEGE, { ...COLLEGE, received2025Form1098T: false }],
      academicPeriods: paid(2000, 2000),
    },
  ],
  [
    {
      ...OWN,
      institutions: [{ ...COLLEGE, received2025Form1098T: false }],
      form1098TException: "requested",
      academicPeriods: paid(4000),
    },
  ],
];

const answers = (
  fullTimeStudent: boolean,
  earnedIncomeLessThanHalfOfSupport: boolean,
  parentAlive: boolean,
) => ({ fullTimeStudent, earnedIncomeLessThanHalfOfSupport, parentAlive });

/* Each age group of line 7, on both sides of its January 1 birthday, with each answer. */
const FILERS: Array<{ dob: string; answers: ReturnType<typeof answers> }> = [
  "06/15/1980",
  "01/01/2002",
  "01/02/2002",
  "01/01/2007",
  "01/02/2007",
  "01/01/2008",
  "01/02/2008",
].flatMap((dob) =>
  EITHER.flatMap((full) =>
    EITHER.flatMap((less) => EITHER.map((alive) => ({ dob, answers: answers(full, less, alive) }))),
  ),
);

const INCOMES: Record<"joint" | "other", number[]> = {
  other: [0, 50000, 80000, 80001, 81234, 84995, 85000, 87777, 89994, 89999, 90000, 90001, 500000],
  joint: [90000, 160000, 160001, 163333, 171500, 179989, 179999, 180000, 180001, 500000],
};
/* Tax before credits, and the credits that come first. */
const TAXES: Array<[number, number]> = [
  [0, 0],
  [700, 0],
  [2000, 1500],
  [1000, 1200],
  [50000, 0],
];

const ROW = {
  id: "made-up",
  userId: "made-up",
  taxYear: 2025,
  sourceNote: "made up",
  createdAt: "",
};
const row = (key: string, value: unknown, category: string) =>
  ({ ...ROW, key, value, category }) as unknown as FactRow;

/* The facts of one made-up filer with these students, as a scenario states them. */
function madeUpFiler(
  status: string,
  filer: (typeof FILERS)[number],
  students: EducationCreditStudentFactValue[],
) {
  const rows = [
    row("identity.ssn", OWN.studentSsn, "identity"),
    row("identity.dob", filer.dob, "identity"),
    row("student_loan.claimed_as_dependent", false, "education"),
    row("education.aoc_refundable_answers", filer.answers, "education"),
    row(
      "dependent.child",
      { firstName: "A", lastName: "B", ssn: CHILD.studentSsn, relationship: "Son" },
      "dependents",
    ),
    ...students.map((value, index) =>
      row(`education.credit_student.s${index}`, value, "education"),
    ),
  ];
  const info = resolveFilingInfo({
    facts: rows,
    decisions: [
      { decisionKey: "decisions.scope.filing_status", decision: status },
      { decisionKey: "decisions.scope.must_file_8863", decision: true },
    ],
  });
  return { rows, info };
}

/* How many made-up returns reach each limit. */
function manyFilers(tracker: SweepTracker): CheckedReturn[] {
  const reached: CheckedReturn[] = [];
  const failures: string[] = [];
  for (const status of [
    "single",
    "married_filing_jointly",
    "head_of_household",
    "qualifying_surviving_spouse",
  ]) {
    const joint = status === "married_filing_jointly";
    /* Only the refundable part depends on the filer: every filer with one student, one with the others. */
    const cases = [
      ...FILERS.map((filer) => ({ filer, students: STUDENT_SETS[7] })),
      ...STUDENT_SETS.map((students) => ({ filer: FILERS[0], students })),
      ...STUDENT_SETS.map((students) => ({ filer: { ...FILERS[0], dob: "03/03/2006" }, students })),
    ];
    for (const { filer, students } of cases) {
      const { rows, info } = madeUpFiler(status, filer, students);
      const incomes = INCOMES[joint ? "joint" : "other"];
      /* The tax matters to the last line only: each income takes the next pair. */
      for (const [index, agi] of incomes.entries()) {
        for (const [taxBeforeCredits, creditsTakenFirst] of [
          TAXES[index % TAXES.length],
          TAXES[4],
        ]) {
          const others = { agi, taxBeforeCredits, creditsTakenFirst };
          const facts = readFacts(rows, info, others, READINGS[0]);
          const lines = engineLines(info, others);
          const found = check(facts, lines);
          const name = `${status}, born ${filer.dob}, ${JSON.stringify(filer.answers)}, income ${agi}, tax ${taxBeforeCredits} less ${creditsTakenFirst}, expenses ${JSON.stringify(students.map((one) => one.academicPeriods.map((period) => period.tuitionAndFeesPaid)))}`;
          reached.push({ name, facts, lines });
          if (found.length > 0)
            failures.push(`${name}: ${found.map(({ text }) => text).join("; ")}`);
        }
      }
    }
  }
  if (failures.length === 0) tracker.recordPass();
  for (const failure of failures.slice(0, 20)) tracker.recordFail(`made-up filer, ${failure}`);
  if (failures.length > 20) tracker.recordFail(`and ${failures.length - 20} more made-up filers`);
  return reached;
}

/*
 * ---------------------------------------------------------------------------
 * Which limits the returns reach
 * ---------------------------------------------------------------------------
 */

const inRange = (phase: Phase | undefined) =>
  phase?.ratio !== undefined && phase.ratio.room < phase.ratio.range;

/* The assistance and refunds of one period are more than its expenses. */
const overAdjusted = (period: Period) =>
  period.tuitionAndFees + (period.courseMaterials ?? 0) <
  (period.taxFreeAssistance ?? 0) + (period.assistanceBeforeFiling ?? 0) + (period.refunds ?? 0);

/* The tax that is left, not the credits, sets line 19. */
const taxLimits = ({ lines: { form8863: form } }: CheckedReturn) =>
  form !== undefined && form.partII.line19 < form.partI.line9 + form.partII.line18;

const LIMITS: Array<{ name: string; binds: (one: CheckedReturn, form: Form8863) => boolean }> = [
  {
    name: "$4,000 of expenses for a student, (b)(1)(B)",
    binds: ({ facts }, form) =>
      form.students.some(
        (lines, index) =>
          lines[0] === 4000 &&
          M.__default
            .ExpensesOfStudent(studentOf(facts.students[index]), M.Credit.create_Opportunity())
            .toNumber() > 4000,
      ),
  },
  {
    name: "$10,000 of expenses for a return, (c)(1)",
    binds: (_, form) => form.partII.line10 > form.partII.line11,
  },
  {
    name: "phase-out of the American opportunity credit, (d)",
    binds: (_, form) => form.partI.line1 > 0 && inRange(form.partI.phase),
  },
  {
    name: "phase-out of the lifetime learning credit, (d)",
    binds: (_, form) => form.partII.line10 > 0 && inRange(form.partII.phase),
  },
  {
    name: "no credit at the income limit, (d)",
    binds: (_, form) => {
      const over = (phase: Phase | undefined) => phase !== undefined && phase.ratio === undefined;
      return over(form.partI.phase) || over(form.partII.phase);
    },
  },
  {
    name: "the tax left, § 26(a)",
    binds: (one) => taxLimits(one),
  },
  { name: "no refundable part under 24, (i)", binds: (_, form) => form.partI.box },
  {
    name: "a student who passes to the lifetime learning credit, (b)(2)",
    binds: (_, form) => form.students.some((lines) => lines[4] > 0),
  },
  {
    name: "a period with more assistance than expenses, (g)(2)",
    binds: ({ facts }) => facts.students.some((student) => student.periods.some(overAdjusted)),
  },
  {
    name: "no Form 1098-T, (g)(8)",
    binds: ({ facts }) =>
      facts.students.some((one) => !one.institutions.some((school) => school.statementReceived)),
  },
];

function reportLimits(checked: CheckedReturn[], madeUp: CheckedReturn[], tracker: SweepTracker) {
  console.log("Returns on which each limit binds (scenarios; made-up filers):");
  const binding = (all: CheckedReturn[], limit: (typeof LIMITS)[number]) =>
    all.filter((one) => one.lines.form8863 && limit.binds(one, one.lines.form8863));
  for (const limit of LIMITS) {
    const names = binding(checked, limit).map(({ name }) => name);
    const made = binding(madeUp, limit).length;
    console.log(`  - ${limit.name}: ${names.length} (${names.join(", ") || "none"}); ${made}`);
    if (made === 0) tracker.recordFail(`no made-up filer reaches the limit: ${limit.name}`);
  }
}

/*
 * ---------------------------------------------------------------------------
 * Worked examples of the texts
 * ---------------------------------------------------------------------------
 */

const SSN: IdNumber = { socialSecurity: true, issuedByDueDate: true };
const SENT: Institution = {
  statementReceived: true,
  statementExcused: false,
  employerNumberOnReturn: true,
};
const NOT_SENT: Institution = { ...SENT, statementReceived: false };
const SCHOOL = [SENT];
const student = (periods: Period[], change: Partial<Student> = {}): Student => ({
  who: "ClaimedDependent",
  number: SSN,
  institutions: SCHOOL,
  creditInFourPriorYears: false,
  halfTimeInDegreeProgram: true,
  completedFirstFourYears: false,
  drugFelony: "NoConviction",
  choosesOpportunity: true,
  periods,
  ...change,
});
const lifetime: Partial<Student> = { halfTimeInDegreeProgram: false };

const FILER: CreditFacts = {
  filingStatus: "Single",
  filerNumbers: [SSN],
  claimedAsDependent: false,
  nonresidentAlien: false,
  barredFromOpportunity: false,
  opportunityDeniedBefore: false,
  birthDate: [1980, 6, 15],
  fullTimeStudent: false,
  earnedIncome: "MoreThanHalfOfSupport",
  parentAlive: true,
  residentOfPossession: false,
  agi: 50000,
  excludedForeignIncome: 0,
  foreignHousingDeduction: 0,
  excludedSamoaIncome: 0,
  excludedPuertoRicoIncome: 0,
  deductionsDenied: 0,
  taxBeforeCredits: 50000,
  creditsTakenFirst: 0,
  students: [],
};

/* The amounts that the module requires, with three places on lines 6 and 17. */
function required(change: Partial<CreditFacts>) {
  const filerNumbers = change.filingStatus === "MFJ" ? [SSN, SSN] : FILER.filerNumbers;
  const facts = factsOf({ ...FILER, filerNumbers, ...change });
  if (!M.__default.ValidFacts(facts)) throw new Error("an example has facts that are not valid");
  const three = int(3);
  const rules = M.__default;
  const line7 = rules.Line7(facts, three);
  const line10 = rules.Clause__25A__c__1__ExpensesOfReturn(facts, facts.dtor_students);
  return {
    line1: rules.Clause__25A__b__1__AllStudents(facts, facts.dtor_students).toNumber(),
    line7: line7.toNumber(),
    line8: rules.Clause__25A__i__RefundablePart(facts, line7).toNumber(),
    line9: rules.Clause__25A__i__NonrefundablePart(facts, three).toNumber(),
    line10: line10.toNumber(),
    line12: rules.Clause__25A__c__1__LifetimeCredit(line10).toNumber(),
    line18: rules.Line18(facts, three).toNumber(),
    line19: rules.Clause__25A__a__NonrefundableCredit(facts, three, three).toNumber(),
  };
}

type Required = ReturnType<typeof required>;

interface Example {
  source: string;
  facts: Partial<CreditFacts>;
  gives: Partial<Required>;
  /* What of the example is out of date. */
  outdated?: string;
}

const tuition = (tuitionAndFees: number, change: Partial<Period> = {}): Period => ({
  tuitionAndFees,
  ...change,
});

const EXAMPLES: Example[] = [
  {
    source: "26 CFR 1.25A-1(b)(4) Ex. 2",
    facts: {
      students: [
        student([tuition(2000)]),
        student([tuition(500)], { ...lifetime, who: "Taxpayer" }),
      ],
    },
    gives: { line1: 2000, line10: 500, line12: 100 },
    outdated: "the Hope credit for $2,000 was $1,500",
  },
  {
    source: "26 CFR 1.25A-1(b)(4) Ex. 3",
    facts: {
      students: [
        student([tuition(3000)]),
        student([tuition(500)], { ...lifetime, who: "Taxpayer" }),
      ],
    },
    gives: { line10: 500 },
    outdated: "$3,000 now gives $2,250, so the $1,000 over the first tier is not lost",
  },
  {
    source: "26 CFR 1.25A-3(b)(2)",
    facts: { students: [student([tuition(1600)]), student([tuition(5000)])] },
    gives: { line1: 4100 },
    outdated:
      "the regulation gives $1,300 + $1,500; the lemma Example_Regulation_HopeCredit has it",
  },
  {
    source: "26 CFR 1.25A-4(a)(4) Ex. 1",
    facts: { students: [student([tuition(3000)], lifetime), student([tuition(4000)], lifetime)] },
    gives: { line10: 7000, line12: 1400 },
    outdated: "the limit was $5,000 before 2003, so the credit was $1,000",
  },
  {
    source: "26 CFR 1.25A-4(a)(4) Ex. 2",
    facts: {
      students: [
        student([tuition(6000)]),
        student([tuition(2000)], { completedFirstFourYears: true }),
      ],
    },
    gives: { line1: 2500, line10: 2000 },
    outdated: "the Hope credit was at most $1,500, and stopped after two years",
  },
  ...(
    [
      ["Ex. 1 and Ex. 3", 2000, 1000],
      ["Ex. 2", 0, 3000],
      ["Ex. 4", 1000, 2000],
    ] as const
  ).map(([name, assistance, left]) => ({
    source: `26 CFR 1.25A-5(c)(4) ${name}`,
    facts: { students: [student([tuition(3000, { taxFreeAssistance: assistance })], lifetime)] },
    gives: { line10: left },
  })),
  {
    source: "26 CFR 1.25A-5(c)(4) Ex. 6",
    facts: { students: [student([tuition(1000, { taxFreeAssistance: 1000 })])] },
    gives: { line1: 0, line10: 0 },
  },
  {
    source: "26 CFR 1.25A-5(c)(4) Ex. 7",
    facts: { students: [student([tuition(1000)])] },
    gives: { line1: 1000 },
  },
  {
    source: "26 CFR 1.25A-5(e)(2)(ii)",
    facts: { students: [student([tuition(1000, { endsNextYear: true })])] },
    gives: { line1: 1000 },
  },
  {
    source: "26 CFR 1.25A-5(f)(6) Ex. 1",
    facts: {
      students: [student([tuition(2000, { refunds: 750 }), tuition(1000, { refunds: 250 })])],
    },
    gives: { line1: 2000 },
  },
  {
    source: "26 CFR 1.25A-5(f)(6) Ex. 2, the credit claimed",
    facts: { students: [student([tuition(2000)], lifetime)] },
    gives: { line12: 400 },
  },
  {
    source: "26 CFR 1.25A-5(f)(6) Ex. 2, the credit after the refund",
    facts: { students: [student([tuition(2000, { refunds: 500 })], lifetime)] },
    gives: { line12: 300 },
  },
  {
    source: "26 CFR 1.25A-5(f)(6) Ex. 3",
    facts: { students: [student([tuition(1200)], lifetime)] },
    gives: { line12: 240 },
  },
  {
    source: "26 CFR 1.25A-5(f)(6) Ex. 3, after the reimbursement",
    facts: { students: [student([tuition(1200, { assistanceBeforeFiling: 1200 })], lifetime)] },
    gives: { line12: 0 },
  },
  {
    source: "26 CFR 1.25A-3(e)(2), no conviction as of December 31",
    facts: {
      students: [
        student([tuition(1000, { endsNextYear: true })], { drugFelony: "ConvictedNextYear" }),
      ],
    },
    gives: { line1: 1000 },
  },
  {
    source: "2025 Form 8863 instructions, Pell grant Ex. 1",
    facts: { students: [student([tuition(5000, { taxFreeAssistance: 5000 })])] },
    gives: { line1: 0 },
  },
  {
    source: "2025 Form 8863 instructions, Pell grant Ex. 2",
    facts: {
      students: [student([tuition(5000, { taxFreeAssistance: 1000 })])],
      taxBeforeCredits: 0,
    },
    gives: { line8: 1000, line9: 1500, line19: 0 },
  },
  {
    source: "2025 Form 8863 instructions, credit recapture",
    facts: { students: [student([tuition(8000)], lifetime)] },
    gives: { line18: 1600 },
  },
  {
    source: "2025 Form 8863 instructions, credit recapture, after the refund",
    facts: { students: [student([tuition(8000, { refunds: 1400 })], lifetime)] },
    gives: { line18: 1320 },
  },
  {
    source: "2025 Pub. 970, chapter 2, Phaseout",
    facts: { filingStatus: "MFJ", agi: 165000, students: [student([tuition(5000)])] },
    gives: { line1: 2500, line7: 1875 },
  },
  {
    source: "2025 Pub. 970, chapter 3, Phaseout",
    facts: { filingStatus: "MFJ", agi: 161000, students: [student([tuition(6600)], lifetime)] },
    gives: { line12: 1320, line18: 1254 },
  },
];

const ITIN: IdNumber = { socialSecurity: false, issuedByDueDate: true };
const LATE: IdNumber = { socialSecurity: true, issuedByDueDate: false };

/* $3,000 of tuition with a required fee of $500. */
const withFee = (personalExpense: boolean) =>
  tuition(3000, { nonacademicFees: [{ personalExpense, amount: 500 }] });

/* 25A-G8-STATEMENT-EACH-SCHOOL: $2,000 to a school that sent a Form 1098-T, and $2,000 to one that did not. */
const TWO_SCHOOLS = student([tuition(2000), tuition(2000, { school: 1 })], {
  institutions: [SENT, NOT_SENT],
});

/* Cases of the module's own rules: the two earlier findings, and each recorded choice. */
const RULES: Example[] = [
  {
    source: "finding 1: a filer and a student with an ITIN, income $50,000, tuition $4,000",
    facts: { filerNumbers: [ITIN], students: [student([tuition(4000)], { number: ITIN })] },
    gives: { line8: 1000, line9: 1500 },
  },
  {
    source: "finding 2: single, income $81,234, credit $2,500, three places",
    facts: { agi: 81234, students: [student([tuition(4000)])] },
    gives: { line7: 2193 },
  },
  {
    source: "25A-G1-LIFETIME-TIN-DATE: a student whose number came after the due date",
    facts: { students: [student([tuition(4000)], { number: LATE })] },
    gives: { line1: 0, line10: 4000, line12: 800 },
  },
  {
    source: "25A-F1C-NONACADEMIC-FEES: $3,000 of tuition and a required $500 activity fee",
    facts: { students: [student([withFee(false)])] },
    gives: { line1: 2375 },
  },
  {
    source: "25A-F1C-NONACADEMIC-FEES: $3,000 of tuition and a required $500 student health fee",
    facts: { students: [student([withFee(true)])] },
    gives: { line1: 2250 },
  },
  {
    source: "(d)(2): income $78,000, and $5,000 excluded under section 911",
    facts: { agi: 78000, excludedForeignIncome: 5000, students: [student([tuition(4000)])] },
    gives: { line7: 1750 },
  },
  {
    source: "25A-D2-DENIED-DEDUCTIONS: $5,000 excluded, and $2,000 of its deductions denied",
    facts: {
      agi: 78000,
      excludedForeignIncome: 5000,
      deductionsDenied: 2000,
      students: [student([tuition(4000)])],
    },
    gives: { line7: 1750 },
  },
  {
    source: "(d)(2): income $78,000, and $5,000 excluded under section 931",
    facts: { agi: 78000, excludedSamoaIncome: 5000, students: [student([tuition(4000)])] },
    gives: { line7: 1750 },
  },
  {
    source: "(d)(2): income $78,000, and $5,000 excluded under section 933",
    facts: { agi: 78000, excludedPuertoRicoIncome: 5000, students: [student([tuition(4000)])] },
    gives: { line7: 1750 },
  },
  {
    source: "25A-D2-HOUSING-DEDUCTION: income $78,000, housing deduction $5,000",
    facts: { agi: 78000, foreignHousingDeduction: 5000, students: [student([tuition(4000)])] },
    gives: { line7: 2500 },
  },
  {
    source: "(g)(6): a married filer with a separate return",
    facts: { filingStatus: "MFS", students: [student([tuition(4000)])] },
    gives: { line1: 0, line10: 0 },
  },
  {
    source: "25A-G8-STATEMENT-EACH-SCHOOL: $2,000 to each of two schools, one Form 1098-T",
    facts: { students: [TWO_SCHOOLS] },
    gives: { line1: 2500 },
  },
  {
    source: "(b)(4)(A): a filer under the 2-year ban goes to the lifetime learning credit",
    facts: {
      barredFromOpportunity: true,
      students: [student([tuition(4000, { courseMaterials: 500 })])],
    },
    gives: { line1: 0, line10: 4000 },
  },
];

function statementReadings(tracker: SweepTracker) {
  const countsBy = (one: Student, reading: string) =>
    one.periods.map((period) =>
      M.__default.PeriodCountsByReading(
        studentOf(one),
        periodOf(period),
        M.StatementReading[`create_${reading}`](),
      ),
    );
  const excused = { ...TWO_SCHOOLS, institutions: [SENT, { ...NOT_SENT, statementExcused: true }] };
  const neither = { ...TWO_SCHOOLS, institutions: [NOT_SENT, NOT_SENT] };
  const cases: Array<[string, Student, string, boolean[]]> = [
    ["one statement", TWO_SCHOOLS, "OneStatementIsEnough", [true, true]],
    ["a statement from each school", TWO_SCHOOLS, "StatementFromEachSchool", [true, false]],
    ["the second school is excused", excused, "StatementFromEachSchool", [true, true]],
    ["no statement at all", neither, "OneStatementIsEnough", [false, false]],
  ];
  for (const [what, one, reading, wanted] of cases) {
    const found = countsBy(one, reading);
    if (String(found) === String(wanted)) tracker.recordPass();
    else tracker.recordFail(`two schools, ${what}: periods count ${found}, not ${wanted}`);
  }
}

function runExamples(examples: Example[], tracker: SweepTracker) {
  for (const { source, facts, gives, outdated } of examples) {
    const need = required(facts);
    const wrong = (Object.keys(gives) as Array<keyof Required>).filter(
      (line) => need[line] !== gives[line],
    );
    if (wrong.length === 0) tracker.recordPass();
    else
      tracker.recordFail(
        `${source}: ${wrong.map((line) => `${line} is ${need[line]}, not ${gives[line]}`).join("; ")}`,
      );
    if (outdated) console.log(`  - ${source}: ${outdated}.`);
  }
}

/* The chart of the Form 8615 instructions, "Certain January 1 birthdays". */
function birthdayChart(tracker: SweepTracker) {
  for (const [year, age] of [
    [2008, 18],
    [2007, 19],
    [2002, 24],
  ]) {
    const born = M.Date.create_Date(int(year), int(1), int(1));
    const found = M.__default.Clause__1__g__2__AgeAttained(born, int(2025)).toNumber();
    if (found === age) tracker.recordPass();
    else tracker.recordFail(`born January 1, ${year}: age ${found}, not ${age}`);
  }
}

/*
 * ---------------------------------------------------------------------------
 * Returns that must fail
 * ---------------------------------------------------------------------------
 */

function negativeTests(
  tracker: SweepTracker,
  checked: CheckedReturn[],
  withAddBack: CheckedReturn[],
) {
  const mustReject = (what: string, clause: string, facts: CreditFacts, lines: Lines) => {
    const clauses = check(facts, lines).map((violation) => violation.clause);
    tracker.recordNeg(
      clauses.includes(clause),
      `${what}: found [${clauses.join(", ")}], not ${clause}`,
    );
  };
  /* A return with both credits, inside the phase-out range. */
  const both = checked.find(
    ({ lines: { form8863: form } }) =>
      form && form.partI.line7 > 0 && form.partII.line18 > 0 && inRange(form.partI.phase),
  );
  if (!both?.lines.form8863) throw new Error("No checked return has both credits in the range");
  const { facts, lines } = both;
  const form = both.lines.form8863;
  const withForm = (change: Partial<Form8863>): Lines => ({
    ...lines,
    form8863: { ...form, ...change },
  });
  const partI = (change: Partial<Form8863["partI"]>) =>
    withForm({ partI: { ...form.partI, ...change } });
  const partII = (change: Partial<Form8863["partII"]>) =>
    withForm({ partII: { ...form.partII, ...change } });

  for (const line of [1, 7, 8, 9] as const) {
    const key = `line${line}` as "line1" | "line7" | "line8" | "line9";
    mustReject(
      `line ${line} + $1,000`,
      `8863 line ${line}`,
      facts,
      partI({ [key]: form.partI[key] + 1000 }),
    );
    mustReject(
      `line ${line} + $1`,
      `8863 line ${line}`,
      facts,
      partI({ [key]: form.partI[key] + 1 }),
    );
  }
  for (const line of [10, 11, 12, 18, 19] as const) {
    const key = `line${line}` as "line10" | "line11" | "line12" | "line18" | "line19";
    mustReject(
      `line ${line} + $1,000`,
      `8863 line ${line}`,
      facts,
      partII({ [key]: form.partII[key] + 1000 }),
    );
  }
  const phase = form.partI.phase!;
  const ratio = phase.ratio!;
  const phases: Array<[string, string, Phase | undefined]> = [
    ["limit + $1,000", "limit", { ...phase, limit: phase.limit + 1000 }],
    ["income + $1,000", "income", { ...phase, magi: phase.magi + 1000 }],
    ["room + $1,000", "room", { ...phase, ratio: { ...ratio, room: ratio.room + 1000 } }],
    ["range + $1,000", "range", { ...phase, ratio: { ...ratio, range: ratio.range + 1000 } }],
    ["ratio + 0.001", "ratio", { ...phase, ratio: { ...ratio, digits: ratio.digits + 1 } }],
    [
      "two places",
      "places",
      { ...phase, ratio: { ...ratio, places: 2, digits: Math.round(ratio.digits / 10) } },
    ],
    ["stopped at the limit", "stop", { limit: phase.limit, magi: phase.magi }],
    ["no phase-out lines", "phase-out", undefined],
  ];
  for (const [what, clause, changed] of phases) {
    mustReject(`Part I, ${what}`, `8863 Part I ${clause}`, facts, partI({ phase: changed }));
    mustReject(`Part II, ${what}`, `8863 Part II ${clause}`, facts, partII({ phase: changed }));
  }
  mustReject("line 7 box", "8863 line 7 box", facts, partI({ box: !form.partI.box }));
  form.students.forEach((own, index) =>
    own.forEach((amount, line) => {
      const changed = form.students.map((all, at) =>
        at === index ? all.map((value, i) => (i === line ? amount + 1000 : value)) : all,
      );
      mustReject(
        `student ${index + 1}, line ${27 + line} + $1,000`,
        `8863 line ${27 + line}`,
        facts,
        withForm({ students: changed }),
      );
    }),
  );
  mustReject(
    "a student left out",
    "8863 Part III",
    facts,
    withForm({ students: form.students.slice(1) }),
  );
  mustReject("Form 1040 line 29 + $1,000", "1040 line 29", facts, {
    ...lines,
    form1040Line29: lines.form1040Line29 + 1000,
  });
  mustReject("Schedule 3 line 3 + $1,000", "Schedule 3 line 3", facts, {
    ...lines,
    schedule3Line3: lines.schedule3Line3 + 1000,
  });
  mustReject("no Form 8863", "8863 not filed, line 8", facts, { ...lines, form8863: undefined });
  mustReject("no Form 8863", "8863 not filed, line 19", facts, { ...lines, form8863: undefined });
  mustReject(
    "denied before, no Form 8862",
    "25A(b)(4)(B)",
    { ...facts, opportunityDeniedBefore: true },
    { ...lines, form8862: false },
  );

  /* The income in the range, without the excluded income. */
  for (const one of withAddBack) {
    if (!inRange(one.lines.form8863?.partII.phase))
      throw new Error(`${one.name}: not in the range`);
    const none = { ...one.facts, excludedSamoaIncome: 0, excludedPuertoRicoIncome: 0 };
    mustReject(`${one.name}, nothing added back`, "8863 Part II income", none, one.lines);
  }
  /* The tax and the earlier credits, on each return where they limit the credit. */
  for (const one of checked.filter(taxLimits)) {
    const { taxBeforeCredits, creditsTakenFirst } = one.facts;
    const [more, first] = [taxBeforeCredits - 1, creditsTakenFirst + 1];
    mustReject(
      `${one.name}, tax - $1`,
      "8863 line 19",
      { ...one.facts, taxBeforeCredits: more },
      one.lines,
    );
    mustReject(
      `${one.name}, earlier credits + $1`,
      "8863 line 19",
      { ...one.facts, creditsTakenFirst: first },
      one.lines,
    );
  }

  /* The same lines, with one fact broken. */
  const taker = form.students.findIndex((own) => own[3] > 0);
  const break1 = (what: string, clause: string, change: Partial<CreditFacts>) =>
    mustReject(what, clause, { ...facts, ...change }, lines);
  const breakStudent = (what: string, change: Partial<Student>) =>
    break1(what, "8863 line 30", {
      students: facts.students.map((one, index) => (index === taker ? { ...one, ...change } : one)),
    });
  break1("a filer claimed as a dependent", "8863 line 1", { claimedAsDependent: true });
  break1("a nonresident alien", "8863 line 1", { nonresidentAlien: true });
  break1("a separate return", "8863 line 1", { filingStatus: "MFS" });
  break1("a filer under the ban", "8863 line 1", { barredFromOpportunity: true });
  break1("a filer's number issued late", "8863 line 1", { filerNumbers: [LATE] });
  break1("$100 more income", "8863 Part I income", { agi: facts.agi + 100 });
  break1("no tax", "8863 line 19", { taxBeforeCredits: 0 });
  breakStudent("four earlier years", { creditInFourPriorYears: true });
  breakStudent("less than half-time", { halfTimeInDegreeProgram: false });
  breakStudent("four years completed", { completedFirstFourYears: true });
  breakStudent("a conviction", { drugFelony: "ConvictedByYearEnd" });
  breakStudent("no number", { number: undefined });
  breakStudent("someone else's child", { who: "SomeoneElse" });
  breakStudent("no Form 1098-T", {
    institutions: [NOT_SENT],
  });
  breakStudent("no employer number", {
    institutions: [{ ...SENT, employerNumberOnReturn: false }],
  });

  /* Facts with nobody in them: "every filer has a number" must not be true of no filer. */
  break1("no filer's number", "facts", { filerNumbers: [] });
  break1("one number too many", "facts", { filerNumbers: [...facts.filerNumbers, SSN] });
  break1("a student with no school", "facts", {
    students: facts.students.map((one) => ({ ...one, institutions: [] })),
  });
}

async function reportDifferences(list: KnownDifference[], tracker: SweepTracker) {
  for (const { what, why, scenario, differs, adjust = (facts: CreditFacts) => facts } of list) {
    const { checked } = checkReturn(scenario, await evaluate(scenario));
    const facts = adjust(checked.facts);
    const need = required(facts);
    const { form1040Line29, schedule3Line3 } = checked.lines;
    console.log(
      `  - ${what}: refundable, engine $${form1040Line29}, module $${need.line8}; nonrefundable, engine $${schedule3Line3}, module $${need.line19} (tax before credits $${facts.taxBeforeCredits}). ${why}.`,
    );
    const describe = (clause: string, [module, engine]: [number, number]) =>
      `${clause}: module ${module}, engine ${engine}`;
    const found = check(facts, checked.lines).map((one) =>
      describe(one.clause, [one.expected, one.actual]),
    );
    const stated = Object.entries(differs).map(([clause, amounts]) => describe(clause, amounts));
    const wrong = [
      ...found.filter((one) => !stated.includes(one)).map((one) => `not stated: ${one}`),
      ...stated.filter((one) => !found.includes(one)).map((one) => `no longer so: ${one}`),
    ];
    if (wrong.length === 0) tracker.recordPass();
    else tracker.recordFail(`known difference, ${what}: ${wrong.join("; ")}`);
  }
}

async function main() {
  const tracker = new SweepTracker();
  const scenarios = (await loadScenarios()).filter((one) => one.taxYear === 2025 && !one.skip);
  const checked: CheckedReturn[] = [];
  const leftOut: string[] = [];
  let noStudent = 0;
  for (const scenario of scenarios) {
    if (!scenario.forms.some((form) => form.formId === "form-1040")) {
      leftOut.push(`${scenario.name}: does not test Form 1040`);
      continue;
    }
    const result = await evaluate(scenario);
    if (
      getEducationCreditStudentFacts(scenario.facts).length === 0 &&
      !files(result, "form-8863")
    ) {
      noStudent += 1;
      checkNoStudent(scenario, result, tracker);
      continue;
    }
    const gap = gapOf(result);
    if (gap) {
      leftOut.push(`${scenario.name}: the engine reports a gap: ${gap}`);
      continue;
    }
    const { checked: one, problems } = checkReturn(scenario, result);
    if (problems.length > 0) tracker.recordFail(`${scenario.name}: ${problems.join("; ")}`);
    else {
      tracker.recordPass();
      checked.push(one);
    }
  }
  console.log(`2025 scenarios: ${scenarios.length}.`);
  console.log(
    `With a student, passed: ${checked.length} (${checked.map((one) => one.name).join(", ")}).`,
  );
  console.log(
    `With no student: ${noStudent}. The module does not run on them. The sweep only looks that no credit prints.`,
  );
  console.log(`Left out (${leftOut.length}):`);
  for (const line of leftOut) console.log(`  - ${line}`);

  const named = (name: string) => {
    const found = scenarios.find((one) => one.name === name);
    if (!found) throw new Error(`The scenario ${name} is missing`);
    return found;
  };
  const returns = madeUpReturns(named("bashere"), named("lini"), named("berylla"));
  console.log("Made-up returns through the whole engine (refundable, nonrefundable):");
  const withAddBack: CheckedReturn[] = [];
  for (const scenario of [...returns.pass, ...returns.addBacks]) {
    const { checked: one, problems } = checkReturn(scenario, await evaluate(scenario));
    const excluded = one.facts.excludedSamoaIncome + one.facts.excludedPuertoRicoIncome;
    console.log(
      `  - ${scenario.name}: income $${one.facts.agi}${excluded > 0 ? ` + $${excluded} excluded` : ""}, $${one.lines.form1040Line29}, $${one.lines.schedule3Line3}, Form 8862 ${one.lines.form8862 ? "attached" : "not attached"}`,
    );
    if (problems.length > 0) tracker.recordFail(`${scenario.name}: ${problems.join("; ")}`);
    else tracker.recordPass();
    if (returns.addBacks.includes(scenario)) withAddBack.push(one);
  }

  const madeUp = manyFilers(tracker);
  console.log(`Made-up filers through the engine's functions for this form: ${madeUp.length}.`);
  reportLimits(checked, madeUp, tracker);
  const unlimited = checked.filter((one) => !taxLimits(one)).map(({ name }) => name);
  console.log(
    `UNCHECKED INPUTS: the tax before credits and the credits taken first do not set line 19 on ${unlimited.join(", ")}. An error of $1,000 there passes this check.`,
  );

  console.log("Examples of the regulations with a part that is out of date:");
  runExamples(EXAMPLES, tracker);
  runExamples(RULES, tracker);
  statementReadings(tracker);
  birthdayChart(tracker);
  console.log(`Worked examples run: ${EXAMPLES.length}. Rule cases run: ${RULES.length}.`);
  negativeTests(tracker, checked, withAddBack);
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  await reportDifferences(knownDifferences(returns, named("lini")), tracker);
  console.log(
    "INTAKE, not the engine: a decision that this check would catch and no question asks:",
  );
  await reportDifferences(intakeCases(returns), tracker);
  tracker.finish("IRC 025A");
}

await main();
