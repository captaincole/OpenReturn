import { bornBeforeJan2_1961, reached65ByDeath } from "../../birthDate.js";
import {
  DATE_OF_DEATH_KEYS,
  EIC_KEYS,
  ELDERLY_OR_DISABLED_KEYS,
  FEDERAL_RETURN_KEYS,
  SPOUSE_KEYS,
  getAmericanSamoaExclusionFacts,
  hasDistributionCode,
  isEmployerPlanDistribution,
  isW2FactKey,
  parseRetirementDistributionFact,
  readDateOfDeath,
  type W2FactValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import {
  factsInCategory,
  filesByItsLinesFallback,
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  text,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { FilingStatus } from "../../values.js";
import { disabilityPensions, type DisabilityPension } from "../1040/disabilityPensions.js";
import { rowTaxable } from "../1040/rowTaxable.js";
import { agiFloor } from "../schedule-eic/possible.js";
import { agiLimit, personStatus } from "./boxes.js";
import type { ScheduleRFilingInfo } from "./filingInfo.js";

type Person = "taxpayer" | "spouse";

const RETIRED_KEY: Record<Person, string> = {
  taxpayer: ELDERLY_OR_DISABLED_KEYS.taxpayerRetiredOnDisability,
  spouse: ELDERLY_OR_DISABLED_KEYS.spouseRetiredOnDisability,
};

const W2_DISABILITY_KEY: Record<Person, string> = {
  taxpayer: ELDERLY_OR_DISABLED_KEYS.taxpayerW2DisabilityIncome,
  spouse: ELDERLY_OR_DISABLED_KEYS.spouseW2DisabilityIncome,
};

/*
 * Age 65 at year-end, or at death for a decedent who died in 2025
 * (irs-1040sr-inst-2025::sec::age-65::b01; cfr-26-2025::sec::s1.151-1::c-2).
 * Undefined when the date of birth is missing or unreadable.
 */
function reached65(inputs: ResolverInputs, person: Person): boolean | undefined {
  const dob = text(inputs, person === "taxpayer" ? "identity.dob" : SPOUSE_KEYS.dob);
  const born = bornBeforeJan2_1961(dob);
  if (born !== true) return born;
  const death = readDateOfDeath(inputs.factByKey.get(DATE_OF_DEATH_KEYS[person]));
  return death === undefined ? true : reached65ByDeath(dob, death);
}

/*
 * IRC § 22(f) / 26 CFR § 1.37-1(d): nonresident and dual-status aliens are
 * ineligible on non-joint returns. Joint returns elect resident treatment
 * under § 6013(g)/(h), so this returns undefined and is not asked on MFJ.
 */
function nonresidentStatus(
  inputs: ResolverInputs,
  status: FilingStatus | undefined,
): boolean | undefined {
  if (status === undefined || status === "married_filing_jointly") return undefined;
  const eicNonresident = inputs.factByKey.get(EIC_KEYS.nonresidentAlien);
  const dualStatus = inputs.factByKey.get(FEDERAL_RETURN_KEYS.dualStatusAlien);
  const form4563Nonresident = getAmericanSamoaExclusionFacts(inputs.facts).facts.some(
    (fact) => fact.owner === "taxpayer" && fact.value.usCitizenOrResident === false,
  );
  if (eicNonresident === true || dualStatus === true || form4563Nonresident) return true;
  if (eicNonresident === false) return false;
  return undefined;
}

function w2sOf(inputs: ResolverInputs): Array<{ key: string; w2: W2FactValue }> {
  return factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => ({ key: row.key, w2: row.value as W2FactValue }));
}

interface PersonDisability {
  income: number | undefined;
  missing: Record<string, unknown>;
}

/*
 * Schedule R taxable disability income (26 U.S.C. 22(c)(2)(B)(iii);
 * irs-1040sr-inst-2025::sec::disability-income::b01, ::b02):
 * 1) Employer-plan code 3 disability pensions received before mandatory
 *    retirement age (before minimum retirement age always counts; after minimum
 *    asks per-distribution before_mandatory_retirement_age for under-65 filers).
 * 2) Employer accident or health plan disability pay under § 105(a) reported on
 *    Form W-2 (optional per-person fact; asked when an under-65 filer has a W-2
 *    with box 13 thirdPartySickPay checked).
 */
function personDisabilityIncome(
  inputs: ResolverInputs,
  pensions: DisabilityPension[],
  w2s: Array<{ key: string; w2: W2FactValue }>,
  person: Person,
  under65: boolean,
): PersonDisability {
  const missing: Record<string, unknown> = {};
  const ownPensions = pensions.filter(
    (pension) => (pension.distribution.owner ?? "taxpayer") === person,
  );

  let pensionIncome: number | undefined = 0;
  for (const pension of ownPensions) {
    if (pension.beforeMinimumRetirementAge === undefined) {
      pensionIncome = undefined;
      continue;
    }
    if (pension.beforeMinimumRetirementAge === true) {
      const taxable = rowTaxable(pension.distribution);
      if (taxable === undefined) {
        pensionIncome = undefined;
      } else if (pensionIncome !== undefined) {
        pensionIncome = sum(pensionIncome, taxable);
      }
      continue;
    }
    // After minimum retirement age: still counts on Schedule R if before mandatory retirement age.
    if (!under65) continue;
    if (pension.mandatoryAnswerKey !== undefined) {
      missing[pension.mandatoryAnswerKey] = pension.beforeMandatoryRetirementAge;
    }
    if (pension.beforeMandatoryRetirementAge === undefined) {
      pensionIncome = undefined;
    } else if (pension.beforeMandatoryRetirementAge === true) {
      const taxable = rowTaxable(pension.distribution);
      if (taxable === undefined) {
        pensionIncome = undefined;
      } else if (pensionIncome !== undefined) {
        pensionIncome = sum(pensionIncome, taxable);
      }
    }
  }

  const statedW2 = num(inputs, W2_DISABILITY_KEY[person]);
  const hasSickPay =
    under65 &&
    w2s.some(({ w2 }) => w2.box13?.thirdPartySickPay === true && w2Owner(inputs, w2) === person);
  const unplacedSickPay = under65
    ? w2s.filter(
        ({ w2 }) => w2.box13?.thirdPartySickPay === true && w2Owner(inputs, w2) === undefined,
      )
    : [];
  let w2Income: number | undefined = 0;
  if (statedW2 !== undefined) {
    w2Income = atLeast(0, statedW2);
  } else if (hasSickPay) {
    missing[W2_DISABILITY_KEY[person]] = undefined;
    w2Income = undefined;
  } else if (unplacedSickPay.length > 0) {
    for (const { key } of unplacedSickPay) missing[key] = undefined;
    w2Income = undefined;
  }

  const income =
    pensionIncome === undefined || w2Income === undefined
      ? undefined
      : sum(pensionIncome, w2Income);
  return { income, missing };
}

/*
 * A qualified individual (personStatus, boxes.ts): age 65+ (respecting date of
 * death) or under 65, retired on permanent and total disability, with taxable
 * disability income. Undefined while an answer is missing.
 */
function qualified(
  over65: boolean | undefined,
  disabilityIncome: number | undefined,
  retired: boolean | undefined,
): boolean | undefined {
  const status = personStatus(over65, disabilityIncome, retired);
  return status === undefined ? undefined : status !== "not";
}

/*
 * AGI's least amount: the EIC's bound (schedule-eic/possible.ts), which leaves
 * out the 1099-Rs, plus each 1099-R's taxable amount that is not from an IRA
 * and not rolled over. When Schedule 1 deductions/losses or Form 4972/8915-F
 * exclusions lower actual AGI below Table 1's limit, filesWhenItsLines
 * (whoFilesByLines.ts) tests settled Form 1040 line 11a and files Schedule R
 * through filesByItsLinesFallback.
 */
function scheduleRAgiFloor(inputs: ResolverInputs, joint: boolean): number | undefined {
  const floor = agiFloor(inputs, joint);
  if (floor === undefined) return undefined;
  const pensions = inputs.facts
    .map(parseRetirementDistributionFact)
    .flatMap((fact) => (fact === null ? [] : [fact.distribution]))
    .filter((row) => isEmployerPlanDistribution(row) && !hasDistributionCode(row, ["G", "H"]));
  return floor + sum(...pensions.map((row) => roundDollars(rowTaxable(row) ?? 0)));
}

/*
 * Schedule R files to claim the credit for a qualified individual
 * (who-can-take-the-credit::b01). Married people must file jointly, unless they
 * file separately and lived apart all year (married-persons::b01). Nonresident
 * and dual-status aliens are ineligible on non-joint returns (IRC § 22(f)).
 * On the first pass, scheduleRAgiFloor bounds AGI from facts; when that bound
 * exceeds Table 1's limit because of Schedule 1 deductions/losses or pension
 * exclusions, filesWhenItsLines tests settled Form 1040 line 11a.
 */
export function resolveScheduleRInfo(inputs: ResolverInputs): ScheduleRFilingInfo {
  const status = filingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  const nonJoint = status !== undefined && !joint;
  const pensions = disabilityPensions(inputs);
  const w2s = w2sOf(inputs);
  const taxpayerOver65 = reached65(inputs, "taxpayer");
  const spouseOver65 = joint ? reached65(inputs, "spouse") : undefined;
  const over65 = (person: Person) => (person === "taxpayer" ? taxpayerOver65 : spouseOver65);
  const taxpayerDisability = personDisabilityIncome(
    inputs,
    pensions,
    w2s,
    "taxpayer",
    taxpayerOver65 === false,
  );
  const spouseDisability = joint
    ? personDisabilityIncome(inputs, pensions, w2s, "spouse", spouseOver65 === false)
    : undefined;
  const income = (person: Person) =>
    person === "taxpayer" ? taxpayerDisability.income : spouseDisability?.income;
  const retired = (person: Person) =>
    inputs.factByKey.get(RETIRED_KEY[person]) as boolean | undefined;
  // The retirement question is asked only of a person under 65 with disability income.
  const asksRetired = (person: Person) => over65(person) === false && (income(person) ?? 0) > 0;
  const people: Person[] = joint ? ["taxpayer", "spouse"] : ["taxpayer"];
  const qualifies = people.map((person) =>
    qualified(over65(person), income(person), retired(person)),
  );
  const livedApart = inputs.factByKey.get(SPOUSE_KEYS.livedApartAllYear) as boolean | undefined;
  const statusAllows =
    status === undefined ? undefined : status === "married_filing_separately" ? livedApart : true;
  const nonresident = nonresidentStatus(inputs, status);
  const anyQualified = qualifies.includes(true)
    ? true
    : qualifies.includes(undefined)
      ? undefined
      : false;
  /*
   * No qualified individual, a separate return with the spouse in the home, or
   * a nonresident/dual-status alien on a non-joint return decides it regardless
   * of AGI. Otherwise, Table 1's AGI ceiling is checked from facts on pass 1
   * and from settled Form 1040 line 11a via filesWhenItsLines.
   */
  const nonAgiCannot = anyQualified === false || statusAllows === false || nonresident === true;
  const floor = scheduleRAgiFloor(inputs, joint);
  // A person whose answer is missing may qualify: count them, for the higher limit.
  const limit =
    status !== undefined
      ? agiLimit(status, qualifies.filter((value) => value !== false).length)
      : undefined;
  const overLimit = limit !== undefined && floor !== undefined && floor >= limit;
  const cannot = nonAgiCannot || overLimit;
  const agesKnown = people.every((person) => over65(person) !== undefined);
  const decided = cannot || (agesKnown && (anyQualified === undefined || status !== undefined));
  const byLines = filesByItsLinesFallback(inputs, "schedule-r");
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_r",
    fallbacks: decided
      ? [
          {
            rule: `fallback: a qualified individual (${anyQualified ?? "answer missing"}) on a return that can take the credit (${statusAllows ?? "answer missing"}), AGI at least $${floor ?? "?"}`,
            value: !cannot,
          },
          byLines,
        ]
      : byLines.value
        ? [byLines]
        : [],
  });
  const disabledBox = people.some((person) => asksRetired(person) && retired(person) === true);
  const physician = inputs.factByKey.get(ELDERLY_OR_DISABLED_KEYS.physicianStatementOnFile) as
    boolean | undefined;
  const nontaxable = inputs.factByKey.get(ELDERLY_OR_DISABLED_KEYS.nontaxablePensions);
  return {
    mustFile: { "schedule-r": resolution },
    missingInputs: {
      "schedule-r":
        resolution.value === true
          ? missingInputs({
              ...taxpayerDisability.missing,
              ...(spouseDisability?.missing ?? {}),
              ...Object.fromEntries(
                people.filter(asksRetired).map((person) => [RETIRED_KEY[person], retired(person)]),
              ),
              ...(nonJoint ? { [EIC_KEYS.nonresidentAlien]: nonresident } : {}),
              ...(status === "married_filing_separately"
                ? { [SPOUSE_KEYS.livedApartAllYear]: livedApart }
                : {}),
              // Part II: asked when a box for a person retired on disability applies.
              ...(disabledBox
                ? { [ELDERLY_OR_DISABLED_KEYS.physicianStatementOnFile]: physician }
                : {}),
              [ELDERLY_OR_DISABLED_KEYS.nontaxablePensions]:
                typeof nontaxable === "number" ? nontaxable : undefined,
            })
          : [],
    },
    scheduleRTaxpayerOver65: taxpayerOver65,
    scheduleRSpouseOver65: spouseOver65,
    scheduleRNonresidentAlien: nonresident,
    scheduleRAgiLimit: !nonAgiCannot && limit !== undefined ? limit : undefined,
    scheduleRTaxpayerRetiredOnDisability: asksRetired("taxpayer") ? retired("taxpayer") : undefined,
    scheduleRSpouseRetiredOnDisability:
      joint && asksRetired("spouse") ? retired("spouse") : undefined,
    scheduleRTaxpayerDisabilityIncome: income("taxpayer"),
    scheduleRSpouseDisabilityIncome: joint ? income("spouse") : undefined,
    scheduleRPhysicianStatementOnFile: physician,
    scheduleRNontaxablePensions: typeof nontaxable === "number" ? nontaxable : undefined,
  };
}
