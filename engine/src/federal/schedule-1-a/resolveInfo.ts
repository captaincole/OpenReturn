import { bornBeforeJan2_1961, reached65ByDeath } from "../../birthDate.js";
import {
  DATE_OF_DEATH_KEYS,
  FILER_ITIN_KEYS,
  FILER_SSN_NOT_VALID_KEYS,
  filerNumberKind,
  filerSsnNotValid,
  getBusinessQualifiedTipsFacts,
  getCarLoanFacts,
  getEmployeeQualifiedOvertimeFacts,
  getEmployeeQualifiedTipsFacts,
  getNonemployeeQualifiedOvertimeFacts,
  readDateOfDeath,
  SPOUSE_KEYS,
  type Decedent,
} from "../../facts/index.js";
import type { MustFileResolution } from "../../filingInfo.js";
import { sum } from "../../money.js";
import {
  filingStatusOf,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { gatherAnswers, unansweredTipJobKeys } from "./answers.js";
import type { Schedule1AFilingInfo, SeniorFilerNumbers, SeniorNumberKind } from "./filingInfo.js";
import { qualifiedOvertime } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_schedule_1_a";

const keysOf = (facts: Array<{ key: string }>): string[] => facts.map((fact) => fact.key);

const DOB_KEYS: Record<Decedent, string> = { taxpayer: "identity.dob", spouse: SPOUSE_KEYS.dob };

/*
 * Part V: born before January 2, 1961, unless the person "died in 2025 before
 * reaching age 65" (irs-1040-inst-2025::sec::part-v::b01, ::b02;
 * cfr-26-2025::sec::s1.151-1::c-2).
 */
function seniorAtYearEnd(inputs: ResolverInputs, person: Decedent): boolean {
  const dob = text(inputs, DOB_KEYS[person]);
  if (bornBeforeJan2_1961(dob) !== true) return false;
  const death = readDateOfDeath(inputs.factByKey.get(DATE_OF_DEATH_KEYS[person]));
  return death === undefined || reached65ByDeath(dob, death) === true;
}

const flag = (value: unknown) => (typeof value === "boolean" ? value : undefined);

/*
 * Part V: a senior's number, and the ITIN answer it asks for a number that
 * starts with 9. "A valid SSN for purposes of the enhanced deduction for
 * seniors is one that is valid for employment and that is issued by the SSA
 * before the due date of your 2025 return (including extensions)"
 * (irs-1040-inst-2025::sec::part-v::b02; section 151(d)(5)(C)(iv)): an SSN the
 * filer's answer marks not valid is "not_valid" (facts-2).
 */
function seniorNumbers(inputs: ResolverInputs, seniors: Decedent[]) {
  const kindOf = (person: Decedent): SeniorNumberKind | undefined => {
    const kind = filerNumberKind(
      text(inputs, person === "taxpayer" ? "identity.ssn" : SPOUSE_KEYS.ssn),
      flag(inputs.factByKey.get(FILER_ITIN_KEYS[person])),
    );
    return kind === "ssn" && filerSsnNotValid(inputs.factByKey, person) ? "not_valid" : kind;
  };
  const numbers: SeniorFilerNumbers = Object.fromEntries(
    seniors.map((person) => [person, kindOf(person)]),
  );
  const missing = seniors
    .filter((person) => numbers[person] === "ask")
    .map((person) => FILER_ITIN_KEYS[person]);
  return { numbers, missing };
}

/* The facts that decide Part V's fallback. */
const SENIOR_TRIGGER_KEYS = [
  "identity.dob",
  SPOUSE_KEYS.dob,
  ...Object.values(FILER_ITIN_KEYS),
  ...Object.values(FILER_SSN_NOT_VALID_KEYS),
];

/* A senior whose number is neither an ITIN nor an SSN not valid for employment. */
const mayClaimSenior = (kind: SeniorNumberKind | undefined) =>
  kind !== "itin" && kind !== "not_valid";

/* Part II: "Fill out Part II only if ... You ... received qualified tips in 2025" (irs-1040-inst-2025::sec::part-ii::b02). */
function statedTipKeys(inputs: ResolverInputs): string[] {
  const employee = getEmployeeQualifiedTipsFacts(inputs.facts).filter(
    (fact) => sum(fact.value.reportedTips, fact.value.form4137Tips) > 0,
  );
  const business = getBusinessQualifiedTipsFacts(inputs.facts).filter(
    (fact) => fact.value.tipsOnForms1099 > 0,
  );
  return keysOf([...employee, ...business]);
}

/* Part III: "only if ... You ... received qualified overtime compensation in 2025" (part-iii::b01). */
function statedOvertimeKeys(inputs: ResolverInputs): string[] {
  const facts = [
    ...getEmployeeQualifiedOvertimeFacts(inputs.facts),
    ...getNonemployeeQualifiedOvertimeFacts(inputs.facts),
  ];
  // An amount that cannot be figured counts too: the form files and asks for it (answers.ts).
  const stated = (amount: number | undefined) => amount === undefined || amount > 0;
  return keysOf(facts.filter((fact) => stated(qualifiedOvertime(fact.value.overtime))));
}

/* Part IV: "only if you paid or accrued QPVLI in 2025" (part-iv::b01). */
function statedCarLoanKeys(inputs: ResolverInputs, joint: boolean): string[] {
  const loans = getCarLoanFacts(inputs.facts).filter(
    (loan) =>
      loan.value.meetsRequirements &&
      loan.value.interestPaid > 0 &&
      (joint || loan.value.owner !== "spouse"),
  );
  return keysOf(loans);
}

/*
 * Who files: a person who fills a part. Part V (irs-1040-inst-2025::sec::part-v::b01):
 * born before January 2, 1961 (the spouse too on a joint return). Parts II and
 * III: stated qualified tips or overtime; a married filer must file jointly
 * (part-ii::b01, part-iii::b01). Part IV: qualified car loan interest, any status.
 * Cash tips with no answer about which are qualified leave the question open,
 * so the engine asks it; the explicit decision still wins.
 */
export function resolveSchedule1AInfo(inputs: ResolverInputs): Schedule1AFilingInfo {
  const status = filingStatusOf(inputs);
  const separate = status === "married_filing_separately";
  const joint = status === "married_filing_jointly";
  const taxpayerSenior = seniorAtYearEnd(inputs, "taxpayer");
  const spouseSenior = joint && seniorAtYearEnd(inputs, "spouse");
  const seniors: Decedent[] = separate
    ? []
    : [
        ...(taxpayerSenior ? ["taxpayer" as const] : []),
        ...(spouseSenior ? ["spouse" as const] : []),
      ];
  const senior = seniorNumbers(inputs, seniors);
  const tips = separate ? [] : statedTipKeys(inputs);
  const overtime = separate ? [] : statedOvertimeKeys(inputs);
  const carLoans = statedCarLoanKeys(inputs, joint);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: a filer born before January 2, 1961, not married filing separately, whose number is not an ITIN or an SSN not valid for employment (Part V)",
        value: seniors.some((person) => mayClaimSenior(senior.numbers[person])),
        triggeredByFactKeys: SENIOR_TRIGGER_KEYS,
      },
      {
        rule: "fallback: stated qualified tips (Part II)",
        value: tips.length > 0,
        triggeredByFactKeys: tips,
      },
      {
        rule: "fallback: stated qualified overtime compensation (Part III)",
        value: overtime.length > 0,
        triggeredByFactKeys: overtime,
      },
      {
        rule: "fallback: qualified passenger vehicle loan interest (Part IV)",
        value: carLoans.length > 0,
        triggeredByFactKeys: carLoans,
      },
    ],
  });
  const decided = typeof inputs.decisionByKey.get(MUST_FILE_KEY) === "boolean";
  const asksAboutTips =
    status !== undefined && !separate && unansweredTipJobKeys(inputs).length > 0;
  const mustFile: MustFileResolution =
    resolution.value === false && !decided && asksAboutTips
      ? { decisionKey: MUST_FILE_KEY, value: undefined, derivation: undefined }
      : resolution;
  const { answers, missing } = gatherAnswers(inputs);
  return {
    mustFile: { "schedule-1-a": mustFile },
    missingInputs: {
      "schedule-1-a": mustFile.value === true ? [...missing, ...senior.missing] : [],
    },
    schedule1A: answers,
    seniorFilerNumbers: senior.numbers,
  };
}
