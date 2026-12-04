import {
  CA_EITC_KEYS,
  EIC_KEYS,
  SPOUSE_KEYS,
  businessesOnReturn,
  farmsOnReturn,
  statutoryEmployeeW2Rows,
} from "../../../facts/index.js";
import { agiFloor, investmentIncomeFloor } from "../../../federal/schedule-eic/possible.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  sumW2Box,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { ssnOf } from "../../../values.js";
import { files540TwoEZ } from "../540-2ez/mustFile.js";
import { caEitcChildren, isYoungChild } from "./children.js";
import {
  caEitcWages,
  combatPay,
  largestBusiness,
  medicaidWaiverPayments,
  nonqualifiedPlanBox11,
  partnerSelfEmploymentEarnings,
  wagesOutsideCalifornia,
} from "./facts.js";
import type { CaEitcAnswers, Form3514FilingInfo } from "./filingInfo.js";
import {
  CA_EITC_INCOME_LIMIT,
  CA_EITC_INVESTMENT_INCOME_LIMIT,
  CA_YCTC_ZERO_INCOME_LIMIT,
  atLeast18,
  fosterYouthAge,
} from "./limits.js";

const answer = (inputs: ResolverInputs, key: string) =>
  inputs.factByKey.get(key) as boolean | undefined;

function caEitcAnswers(inputs: ResolverInputs): CaEitcAnswers {
  return {
    nonresidentAlien: answer(inputs, EIC_KEYS.nonresidentAlien),
    qualifyingChildOfAnother: answer(inputs, EIC_KEYS.qualifyingChildOfAnother),
    claimableAsDependent: answer(inputs, EIC_KEYS.claimableAsDependent),
    irsDisallowedEarlierYear: answer(inputs, EIC_KEYS.deniedInEarlierYear),
    ftbDisallowedEarlierYear: answer(inputs, CA_EITC_KEYS.ftbDisallowedEarlierYear),
    livedApartLastSixMonths:
      answer(inputs, SPOUSE_KEYS.livedApartAllYear) === true
        ? true
        : answer(inputs, SPOUSE_KEYS.livedApartLastSixMonths),
    legallySeparatedApartAtYearEnd: answer(inputs, SPOUSE_KEYS.legallySeparatedApartAtYearEnd),
    fosterYouthTaxpayer: answer(inputs, CA_EITC_KEYS.fosterYouthTaxpayer),
    fosterYouthSpouse: answer(inputs, CA_EITC_KEYS.fosterYouthSpouse),
    cdssConsentTaxpayer: answer(inputs, CA_EITC_KEYS.cdssConsentTaxpayer),
    cdssConsentSpouse: answer(inputs, CA_EITC_KEYS.cdssConsentSpouse),
  };
}

/*
 * Step 1, question a, and Step 2 from facts, which both credits need (the
 * YCTC only with the EITC allowed, or "otherwise allowed" at zero earned
 * income, Step 8): federal AGI at least the federal EIC's lower bound
 * (agiFloor) under $32,901, and Form 1040 lines 2a, 2b and 3b at their least
 * (investmentIncomeFloor, the federal Step 2 bound) at most $4,814. A bound
 * that cannot be figured errs toward filing.
 */
function incomeTestsPass(inputs: ResolverInputs, joint: boolean): boolean {
  const agi = agiFloor(inputs, joint);
  if (agi !== undefined && agi >= CA_EITC_INCOME_LIMIT) return false;
  return investmentIncomeFloor(inputs) <= CA_EITC_INVESTMENT_INCOME_LIMIT;
}

/*
 * Whether the EITC is still possible from facts alone, past the income tests:
 * - earned income: California W-2 wages, a business, a farm, a partner's
 *   self-employment earnings (Worksheet 3 line 3), nontaxable combat pay,
 *   Medicaid waiver payments or a disability pension (line 13); with none,
 *   the EITC is 0 (worksheet line 1);
 * - California wages at or over $32,901 with no business (B Differences);
 * - Step 4, question b, without a qualifying child: no filer is 18.
 */
function caEitcMayApply(inputs: ResolverInputs, joint: boolean, children: number): boolean {
  const wages = caEitcWages(inputs) ?? 0;
  const { businesses } = businessesOnReturn(inputs.facts, joint);
  // MANUAL EDIT: a farm is self-employment earned income too (line 18, Schedule 1 line 6).
  const selfEmployed =
    businesses.length > 0 ||
    farmsOnReturn(inputs.facts, joint).farms.length > 0 ||
    partnerSelfEmploymentEarnings(inputs, joint) !== 0;
  const other = combatPay(inputs) !== undefined || medicaidWaiverPayments(inputs) !== undefined;
  if (wages <= 0 && !selfEmployed && !other) return false;
  if (!selfEmployed && wages >= CA_EITC_INCOME_LIMIT) return false;
  if (children > 0) return true;
  const dobs = [text(inputs, "identity.dob"), ...(joint ? [text(inputs, SPOUSE_KEYS.dob)] : [])];
  return dobs.some((dob) => atLeast18(dob) !== false);
}

/*
 * The YCTC at zero earned income (Step 8, line 23a): a qualifying child under
 * six, and W-2 wages of $35,640 or less. A statutory employee's W-2 box 1
 * counts here, but such a W-2 is a business, so caEitcMayApply already files
 * the form.
 */
function yctcWithoutEarnedIncomeMayApply(inputs: ResolverInputs, youngChild: boolean): boolean {
  return youngChild && sumW2Box(inputs, "box1") <= CA_YCTC_ZERO_INCOME_LIMIT;
}

/*
 * A filing status or an answer that rules the credit out whatever the lines
 * are: Step 1 d (married filing separately with no qualifying child, or a head
 * of household with no qualifying child who lived apart from the spouse for
 * the last 6 months of 2025: the answer that shows the filer is married), Step 1 f, Step 4 e and f, and the questionnaire's f.
 */
function ruledOut(inputs: ResolverInputs, answers: CaEitcAnswers, children: number): boolean {
  const status = filingStatusOf(inputs);
  if (status === "married_filing_jointly") return false;
  if (children === 0 && status === "married_filing_separately") return true;
  if (children === 0 && status === "head_of_household" && answers.livedApartLastSixMonths) {
    return true;
  }
  return (
    answers.nonresidentAlien === true ||
    answers.qualifyingChildOfAnother === true ||
    (children === 0 && answers.claimableAsDependent === true)
  );
}

/*
 * The answers FTB 3514 waits on, asked once the form files: each filer's SSN
 * or ITIN (Step 1 b), lines 1a and 1b,
 * Step 1 f, Step 4 e and f (or the questionnaire's f with a child), Step 1 d's
 * separation for a married filer with a child, and Step 10's foster care test
 * and line 33's consent for each filer of age 18 to 25.
 */
function caEitcQuestions(
  inputs: ResolverInputs,
  answers: CaEitcAnswers,
  children: number,
): Record<string, unknown> {
  const status = filingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  const separate = status === "married_filing_separately" && children > 0;
  const fosterTaxpayer = fosterYouthAge(text(inputs, "identity.dob")) === true;
  const fosterSpouse = joint && fosterYouthAge(text(inputs, SPOUSE_KEYS.dob)) === true;
  return {
    // Step 1 b: an SSN or ITIN for each filer (credit.ts waits for it).
    "identity.ssn": ssnOf(text(inputs, "identity.ssn")),
    ...(joint ? { [SPOUSE_KEYS.ssn]: ssnOf(text(inputs, SPOUSE_KEYS.ssn)) } : {}),
    [EIC_KEYS.deniedInEarlierYear]: answers.irsDisallowedEarlierYear,
    [CA_EITC_KEYS.ftbDisallowedEarlierYear]: answers.ftbDisallowedEarlierYear,
    [EIC_KEYS.nonresidentAlien]: answers.nonresidentAlien,
    ...(joint ? {} : { [EIC_KEYS.qualifyingChildOfAnother]: answers.qualifyingChildOfAnother }),
    ...(joint || children > 0
      ? {}
      : { [EIC_KEYS.claimableAsDependent]: answers.claimableAsDependent }),
    ...(separate ? { [SPOUSE_KEYS.livedApartLastSixMonths]: answers.livedApartLastSixMonths } : {}),
    ...(separate && answers.livedApartLastSixMonths === false
      ? { [SPOUSE_KEYS.legallySeparatedApartAtYearEnd]: answers.legallySeparatedApartAtYearEnd }
      : {}),
    ...(fosterTaxpayer ? { [CA_EITC_KEYS.fosterYouthTaxpayer]: answers.fosterYouthTaxpayer } : {}),
    ...(fosterTaxpayer && answers.fosterYouthTaxpayer === true
      ? { [CA_EITC_KEYS.cdssConsentTaxpayer]: answers.cdssConsentTaxpayer }
      : {}),
    ...(fosterSpouse ? { [CA_EITC_KEYS.fosterYouthSpouse]: answers.fosterYouthSpouse } : {}),
    ...(fosterSpouse && answers.fosterYouthSpouse === true
      ? { [CA_EITC_KEYS.cdssConsentSpouse]: answers.cdssConsentSpouse }
      : {}),
  };
}

/*
 * ca-3514-inst-2025::sec::california-earned-income-tax-credit::b01: a filer
 * "must file a California income tax return to claim the credit and attach a
 * completed form FTB 3514". The explicit key is
 * decisions.scope.must_file_3514. The fallback files the form when Form
 * 540 files for a full-year resident (Steps 7, 9 and 11 for Form 540NR are not
 * modeled), the income tests may pass (incomeTestsPass), no answer rules the
 * credit out, and either the EITC is still possible from facts (caEitcMayApply)
 * or a qualifying child younger than six may bring the YCTC with no earned
 * income (Step 8). The lines then decide the
 * credits; the form can file with none, as Schedule EIC can.
 */
export function resolve3514Info(inputs: ResolverInputs): Form3514FilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const { listed, open } = caEitcChildren(inputs);
  const answers = caEitcAnswers(inputs);
  // Form 540 2EZ lines 23a to 23c take the credits too (ca-540-2ez-booklet-2025::sec::line-23a-earned-income-tax-credit-eitc::b01).
  const files540 =
    inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true || files540TwoEZ(inputs);
  const residency = inputs.decisionByKey.get("decisions.scope.ca_residency");
  // A missing residency answer files the form and asks it; another residency is Form 540NR's.
  const fullYear = residency === undefined || residency === "full_year";
  const eitc = caEitcMayApply(inputs, joint, listed.length);
  const youngChild = yctcWithoutEarnedIncomeMayApply(inputs, listed.some(isYoungChild));
  const possible =
    incomeTestsPass(inputs, joint) &&
    (eitc || youngChild) &&
    !ruledOut(inputs, answers, listed.length);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_3514",
    fallbacks: [
      {
        rule: `fallback: Form 540 files for a full-year resident, or one whose residency is not yet known (${files540 && fullYear}), AGI and investment income may be under the limits, the EITC may apply (${eitc}) or a child under six may bring the YCTC at zero earned income (${youngChild}), and no answer rules the credit out`,
        value: files540 && fullYear && possible,
        triggeredByFactKeys: listed.map((child) => child.sourceFact.key),
        triggeredByDecisionKeys: [
          "decisions.scope.must_file_ca_540",
          "decisions.scope.ca_residency",
        ],
      },
    ],
  });
  const files = resolution.value === true;
  const openKeys = Object.fromEntries(open.map((child) => [child.sourceFact.key, undefined]));
  return {
    mustFile: { "form-3514": resolution },
    missingInputs: {
      "form-3514": files
        ? missingInputs({
            "decisions.scope.ca_residency": residency,
            ...openKeys,
            ...caEitcQuestions(inputs, answers, listed.length),
          })
        : [],
    },
    caEitcAnswers: answers,
    caEitcChildren: listed,
    caEitcChildrenOpen: open.length > 0,
    caFullYearResident: residency === undefined ? undefined : residency === "full_year",
    caEitcWages: caEitcWages(inputs),
    caNonqualifiedPlanBox11: nonqualifiedPlanBox11(inputs),
    caCombatPay: combatPay(inputs),
    caMedicaidWaiverPayments: medicaidWaiverPayments(inputs),
    caWagesOutsideCalifornia: wagesOutsideCalifornia(inputs),
    caEitcBusiness: largestBusiness(inputs, joint),
    caEitcHasBusiness: businessesOnReturn(inputs.facts, joint).businesses.length > 0,
    caEitcStatutoryEmployee: statutoryEmployeeW2Rows(inputs.facts).length > 0,
    caEitcHasFarm: farmsOnReturn(inputs.facts, joint).farms.length > 0,
    caEitcPartnerEarnings: partnerSelfEmploymentEarnings(inputs, joint),
  };
}
