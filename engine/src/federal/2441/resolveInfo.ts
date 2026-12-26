import {
  DEPENDENT_CARE_KEYS,
  OTHER_INCOME_KEYS,
  ageAtYearEnd,
  businessesOnReturn,
  farmOwnerOf,
  farmsOnReturn,
  form8332ReleaseApplies,
  getDependentCareProviderFacts,
  getDependentCareQualifyingPersonFacts,
  isPartnershipK1Form,
  isQualifyingChildRelationship,
  isStatutoryEmployeeW2,
  isW2FactKey,
  livedWithTaxpayerOverHalfYear,
  makeDependentFactKey,
  ownerOf,
  type DependentCareQualifyingPersonFactValue,
  type DependentFactValue,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { disabilityPensions, disabilityWages } from "../1040/disabilityPensions.js";
import { passThroughEntitiesOnReturn } from "../passThrough/items.js";
import type { DependentCarePersonRow, Form2441FilingInfo } from "./filingInfo.js";
import {
  barredProviders,
  combatPayByOwner,
  lessBarredPayments,
  needsCareCost,
} from "./household.js";
import { statutoryEmployeeIncome } from "./statutoryEmployees.js";

/* Resolvers see no tax year; the 1040 pins its age rules to 2025 the same way. */
const TAX_YEAR = 2025;

/*
 * A qualifying person's row: the dependent fact gives the name, SSN and date of
 * birth when the person is a dependent (irs-2441-inst-2025::sec::qualifying-person-s::b01).
 * Incomplete while a name, an SSN, a cost or (for a person 13 or older at year end)
 * the answer to "unable to care for themselves" is missing.
 */
function personRow(
  inputs: ResolverInputs,
  factKey: string,
  person: DependentCareQualifyingPersonFactValue,
): { row: DependentCarePersonRow; dependent: DependentFactValue | undefined; complete: boolean } {
  const dependent =
    person.dependentSlug === undefined
      ? undefined
      : (inputs.factByKey.get(makeDependentFactKey(person.dependentSlug)) as
          DependentFactValue | undefined);
  const row: DependentCarePersonRow = {
    factKey,
    firstName: person.firstName ?? dependent?.firstName,
    lastName: person.lastName ?? dependent?.lastName,
    ssn: person.ssn ?? dependent?.ssn ?? dependent?.tin,
    ageAtYearEnd: ageAtYearEnd(person.dob ?? dependent?.dob, TAX_YEAR),
    unableToCareForSelf: person.unableToCareForSelf,
    expensesPaid: person.expensesPaid,
  };
  const disabilityAsked = row.ageAtYearEnd === undefined || row.ageAtYearEnd >= 13;
  const complete =
    !needsCareCost(row) &&
    row.firstName !== undefined &&
    row.lastName !== undefined &&
    row.ssn !== undefined &&
    row.ageAtYearEnd !== undefined &&
    (!disabilityAsked || row.unableToCareForSelf !== undefined);
  return { row, dependent, complete };
}

/*
 * MANUAL EDIT: line 2 lists only a qualifying person. One over age 12 must be
 * unable to care for themselves (irs-2441-inst-2025::sec::line-2::b02). A child 13
 * at year end turned 13 in 2025 and qualifies for the part of the year under 13
 * (irs-2441-inst-2025::sec::qualifying-person-s::b01), so only a "no" at 14 or
 * older leaves the person off. A linked dependent must also satisfy residency
 * (> half the year), custodial status (not claimed via noncustodial Form 8332),
 * citizenship/residency (§ 152(b)(3)), and qualifying-child relationship when
 * under 13 and not disabled (IRC § 21(b)(1), 26 CFR § 1.21-1(b)(5)). An
 * unanswered person stays, and waits.
 */
const OLDEST_AGE_UNDER_13_PART_OF_YEAR = 13;

function linkedDependentQualifies(
  row: DependentCarePersonRow,
  dependent: DependentFactValue | undefined,
): boolean {
  if (dependent === undefined) return true;
  if (livedWithTaxpayerOverHalfYear(dependent, TAX_YEAR) === false) return false;
  if (form8332ReleaseApplies(dependent) === true) return false;
  if (
    dependent.usCitizenOrResident === false &&
    dependent.adoptedByCitizen !== true &&
    dependent.residentOfCanadaOrMexico !== true
  ) {
    return false;
  }
  const disabled = row.unableToCareForSelf === true || dependent.permanentlyDisabled === true;
  if (
    !disabled &&
    row.ageAtYearEnd !== undefined &&
    row.ageAtYearEnd <= OLDEST_AGE_UNDER_13_PART_OF_YEAR &&
    !isQualifyingChildRelationship(dependent.relationship)
  ) {
    return false;
  }
  return true;
}

function qualifies(
  row: DependentCarePersonRow,
  dependent: DependentFactValue | undefined,
): boolean {
  if (
    row.ageAtYearEnd !== undefined &&
    row.ageAtYearEnd > OLDEST_AGE_UNDER_13_PART_OF_YEAR &&
    row.unableToCareForSelf === false
  ) {
    return false;
  }
  return linkedDependentQualifies(row, dependent);
}

/* Line 2's qualifying persons, in the order recorded, each with whether its row is complete. */
export function qualifyingPersonRows(
  inputs: ResolverInputs,
): Array<{ row: DependentCarePersonRow; complete: boolean }> {
  return getDependentCareQualifyingPersonFacts(inputs.facts)
    .map((fact) => personRow(inputs, fact.factKey, fact.person))
    .filter(({ row, dependent }) => qualifies(row, dependent))
    .map(({ row, complete }) => ({ row, complete }));
}

/*
 * Each spouse's W-2 box 1 on a joint return (w2Owner), excluding statutory
 * employee W-2s (reported on Schedule C, not line 1a) and subtracting
 * w2WagesOnScheduleOne (nonqualified deferred-comp pensions / inmate wages)
 * when unambiguously attributable to one spouse. Ambiguous subtractions stay
 * unsubtracted so jointEarnedIncome catches the mismatch with Form 1040 line 1a.
 */
function w2WagesByOwner(inputs: ResolverInputs): {
  taxpayer?: number;
  spouse?: number;
  unplacedKeys: string[];
} {
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => ({ key: row.key, w2: row.value as W2FactValue }))
    .filter(({ w2 }) => !isStatutoryEmployeeW2(w2));
  const unplacedKeys = w2s
    .filter(({ w2 }) => w2Owner(inputs, w2) === undefined)
    .map(({ key }) => key);
  if (unplacedKeys.length > 0) return { unplacedKeys };
  const placed = w2s.map(({ w2 }) => ({ w2, owner: w2Owner(inputs, w2)! }));
  const wages = (owner: "taxpayer" | "spouse") =>
    sum(...placed.filter((each) => each.owner === owner).map(({ w2 }) => w2.box1));
  const totals = { taxpayer: wages("taxpayer"), spouse: wages("spouse") };
  const positiveOwners = (["taxpayer", "spouse"] as const).filter((owner) => totals[owner] > 0);
  const pensionInW2 = num(inputs, OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1) ?? 0;
  if (pensionInW2 > 0) {
    const box11Owners = [
      ...new Set(placed.filter(({ w2 }) => (w2.box11 ?? 0) > 0).map(({ owner }) => owner)),
    ];
    const target =
      box11Owners.length === 1
        ? box11Owners[0]
        : box11Owners.length === 0 && positiveOwners.length === 1
          ? positiveOwners[0]
          : undefined;
    if (target !== undefined && totals[target] >= pensionInW2) {
      totals[target] -= pensionInW2;
    }
  }
  const inmateInW2 = num(inputs, OTHER_INCOME_KEYS.inmateWagesInW2Box1) ?? 0;
  if (inmateInW2 > 0 && positiveOwners.length === 1) {
    const target = positiveOwners[0]!;
    if (totals[target] >= inmateInW2) totals[target] -= inmateInW2;
  }
  return { taxpayer: totals.taxpayer, spouse: totals.spouse, unplacedKeys };
}

/* Schedule K-1 (Form 1065) box 13 code O: partnership dependent care benefits (IRC § 129(e)(3)–(4)). */
function partnershipDependentCareBenefits(inputs: ResolverInputs, joint: boolean): number {
  const { entities } = passThroughEntitiesOnReturn(inputs.facts, joint);
  return sum(
    ...entities
      .filter((entity) => isPartnershipK1Form(entity.form))
      .flatMap((entity) => entity.items)
      .filter((item) => item.type === "other_deduction" && item.detail === "dependent_care")
      .map((item) => item.amount ?? 0)
      .filter((amount) => amount > 0),
  );
}

/*
 * A business on a joint return that is the spouse's. businessesOnReturn's
 * second argument, true, means a joint return: it keeps both spouses' businesses.
 */
function spouseHasBusiness(inputs: ResolverInputs): boolean {
  const { businesses } = businessesOnReturn(inputs.facts, true);
  // MANUAL EDIT: a spouse's farm is self-employment earned income too.
  const { farms } = farmsOnReturn(inputs.facts, true);
  return (
    businesses.some((business) => ownerOf(business.value) === "spouse") ||
    farms.some((farm) => farmOwnerOf(farm.value) === "spouse")
  );
}

/*
 * Form 2441 files to claim the credit for a qualifying person's care, or when
 * the taxpayer received dependent care benefits (irs-2441-inst-2025::sec::purpose-of-form::b01):
 * a qualifying person fact with expenses, or W-2 box 10.
 */
export function resolve2441Info(inputs: ResolverInputs): Form2441FilingInfo {
  const status = filingStatusOf(inputs);
  const allProviders = getDependentCareProviderFacts(inputs.facts);
  const barred = barredProviders(inputs, allProviders);
  // "Don't list an ineligible related individual as a care provider" (irs-2441-inst-2025::sec::due-diligence::b01).
  const providers = allProviders.filter((each) => !barred.includes(each));
  const listed = qualifyingPersonRows(inputs);
  const { rows: personRows, splitGap } = lessBarredPayments(
    listed.map(({ row }) => row),
    barred,
  );
  const persons = listed.map((each, index) => ({ ...each, row: personRows[index]! }));
  const joint = status === "married_filing_jointly";
  const benefitsByW2 = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => (row.value as W2FactValue).box10 ?? 0)
    .filter((box10) => box10 > 0);
  const ownBusinessBenefits = partnershipDependentCareBenefits(inputs, joint);
  const benefits = sum(...benefitsByW2, ownBusinessBenefits);
  const graceCarryover = num(inputs, DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover);
  const receivedBenefits = benefits > 0 || (graceCarryover ?? 0) > 0;
  const claimsCredit = persons.some(({ row }) => row.expensesPaid > 0);
  // Keep the form's questions visible until the first payment or an explicit zero for every person.
  const costsPending = personRows.some(needsCareCost);
  // Line 9b: 2024 expenses paid in 2025 claim a credit with no 2025 expense (line-9b::b01).
  const priorYearPaid = (num(inputs, DEPENDENT_CARE_KEYS.priorYearExpensesPaid) ?? 0) > 0;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_2441",
    fallbacks: [
      {
        rule: `fallback: qualifying person expenses (${claimsCredit}) or missing costs (${costsPending}), 2024 expenses paid in 2025 (${priorYearPaid}), or dependent care benefits ($${benefits}) / grace-period carryover ($${graceCarryover ?? 0})`,
        value: claimsCredit || costsPending || priorYearPaid || receivedBenefits,
        triggeredByFactKeys: persons.map(({ row }) => row.factKey),
      },
    ],
  });
  const owners = joint ? w2WagesByOwner(inputs) : { unplacedKeys: [] as string[] };
  // Form 1040 lists each pension's answer key; a missing answer leaves these undefined.
  const pensions = joint ? disabilityPensions(inputs) : [];
  const answer = (key: string) => inputs.factByKey.get(key) as boolean | undefined;
  const benefitAnswers = {
    [DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover]: graceCarryover,
    [DEPENDENT_CARE_KEYS.benefitsForfeited]: num(inputs, DEPENDENT_CARE_KEYS.benefitsForfeited),
    [DEPENDENT_CARE_KEYS.expensesIncurred]: num(inputs, DEPENDENT_CARE_KEYS.expensesIncurred),
    [DEPENDENT_CARE_KEYS.planExclusionLimit]: num(inputs, DEPENDENT_CARE_KEYS.planExclusionLimit),
  };
  return {
    mustFile: { "form-2441": resolution },
    missingInputs: {
      "form-2441": [
        ...persons.filter(({ complete }) => !complete).map(({ row }) => row.factKey),
        ...owners.unplacedKeys,
        ...missingInputs({
          ...(claimsCredit
            ? {
                [DEPENDENT_CARE_KEYS.priorYearExpensesPaid]: num(
                  inputs,
                  DEPENDENT_CARE_KEYS.priorYearExpensesPaid,
                ),
              }
            : {}),
          ...(status === "married_filing_separately"
            ? {
                [DEPENDENT_CARE_KEYS.marriedSeparatelyTreatedAsUnmarried]: answer(
                  DEPENDENT_CARE_KEYS.marriedSeparatelyTreatedAsUnmarried,
                ),
              }
            : {}),
          ...(joint
            ? {
                [DEPENDENT_CARE_KEYS.studentOrDisabledSpouse]: answer(
                  DEPENDENT_CARE_KEYS.studentOrDisabledSpouse,
                ),
              }
            : {}),
          ...(receivedBenefits ? benefitAnswers : {}),
        }),
      ],
    },
    dependentCareProviders: providers.map((fact) => fact.provider),
    dependentCarePersons: persons.map(({ row }) => row),
    dependentCareBenefits: benefits,
    dependentCareBenefitsByW2: benefitsByW2,
    dependentCareOwnBusinessBenefits: ownBusinessBenefits,
    dependentCareTaxpayerW2Wages: owners.taxpayer,
    dependentCareSpouseW2Wages: owners.spouse,
    dependentCareTaxpayerDisabilityWages: joint ? disabilityWages(pensions, "taxpayer") : undefined,
    dependentCareSpouseDisabilityWages: joint ? disabilityWages(pensions, "spouse") : undefined,
    dependentCareSpouseHasBusiness: joint ? spouseHasBusiness(inputs) : undefined,
    dependentCareStatutoryEmployee: statutoryEmployeeIncome(inputs),
    dependentCarePriorYearExpensesPaid: num(inputs, DEPENDENT_CARE_KEYS.priorYearExpensesPaid),
    dependentCareCombatPay: combatPayByOwner(inputs, joint),
    dependentCareBarredSplitGap: splitGap,
    dependentCareMfsTreatedAsUnmarried: answer(
      DEPENDENT_CARE_KEYS.marriedSeparatelyTreatedAsUnmarried,
    ),
    dependentCareStudentOrDisabledSpouse: answer(DEPENDENT_CARE_KEYS.studentOrDisabledSpouse),
    dependentCareGracePeriodCarryover:
      benefitAnswers[DEPENDENT_CARE_KEYS.benefitsGracePeriodCarryover],
    dependentCareBenefitsForfeited: benefitAnswers[DEPENDENT_CARE_KEYS.benefitsForfeited],
    dependentCareExpensesIncurred: benefitAnswers[DEPENDENT_CARE_KEYS.expensesIncurred],
    dependentCarePlanExclusionLimit: benefitAnswers[DEPENDENT_CARE_KEYS.planExclusionLimit],
  };
}
