import { bornBeforeJan2_1960, bornBeforeJan2_1961, bornBeforeJan2Of } from "../../birthDate.js";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  HSA_FAMILY_LIMIT_SHARE_KEY,
  hsaKeysFor,
  isHsaDistributionFactKey,
  readLastMonthRuleFailure,
  SPOUSE_KEYS,
  type HsaCoverageType,
  type HsaDistributionFactValue,
  type HsaOwner,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { claimable } from "../1040/answers.js";
import { resolve8853Info } from "../8853/resolveInfo.js";
import type { Form8889FilingInfo, HsaHolder } from "./filingInfo.js";
import { holderInputs } from "./missing.js";

const UNPLACED_W2 =
  "A W-2 with box 12 code W on a joint return names neither spouse (no owner, and its SSN does not settle it), so line 9 cannot be split between the two Forms 8889.";
const UNREADABLE_FAILURE =
  "The stated last-month-rule failure (hsa.last_month_rule_failure) needs contributed, selfOnlyMonths and familyMonths as numbers.";

export function resolve8889Info(inputs: ResolverInputs): Form8889FilingInfo {
  const joint = isJoint(inputs);
  const holders = (joint ? (["taxpayer", "spouse"] as const) : (["taxpayer"] as const))
    .map((owner) => holderOf(inputs, owner, joint))
    .filter((holder): holder is HsaHolder => holder !== undefined);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8889",
    fallbacks: [
      {
        rule: "fallback: HSA coverage, W-2 box 12 code W, or 1099-SA present",
        value: holders.length > 0,
      },
    ],
  });
  const files = resolution.value === true;
  /* A form that files by decision alone is the taxpayer's, with every answer to ask. */
  const filers =
    files && holders.length === 0 ? [holderOf(inputs, "taxpayer", joint, true)!] : holders;
  const share = numberFact(inputs.factByKey.get(HSA_FAMILY_LIMIT_SHARE_KEY));
  const info: Form8889FilingInfo = {
    mustFile: { "form-8889": resolution },
    hsaHolders: files ? filers : [],
    hsaFamilyLimitShare: share,
    hsaEmployerContributions: employerContributions(inputs, () => true),
  };
  return {
    ...info,
    missingInputs: {
      "form-8889": files ? missingInputs(holderInputs(inputs, linesInfo(inputs, info))) : [],
    },
  };
}

/* The filing info the lines read (the excess employer question reads line 8). */
function linesInfo(inputs: ResolverInputs, info: Form8889FilingInfo): Form8889FilingInfo {
  const archer = resolve8853Info(inputs);
  return {
    ...info,
    filingStatus: filingStatusOf(inputs),
    form8853Lines: archer.form8853Lines,
    form8853Expected: archer.form8853Expected,
    form8853ArcherSpouseSelfOnly: archer.form8853ArcherSpouseSelfOnly,
  };
}

const isJoint = (inputs: ResolverInputs) =>
  inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_jointly";

/* The person's part of the line 12a question while it waits (claimable-1): the key that names the person. */
function questionFor(question: Record<string, undefined>, owner: HsaOwner) {
  const key = CA_DEPENDENT_OF_ANOTHER_KEYS[owner];
  return key in question ? { [key]: undefined } : {};
}

/* One person's answers; undefined when the person has no HSA activity on the return. */
function holderOf(
  inputs: ResolverInputs,
  owner: HsaOwner,
  joint: boolean,
  always = false,
): HsaHolder | undefined {
  const { factByKey } = inputs;
  const keys = hsaKeysFor(owner);
  const stated = Object.values(keys).some((key) => factByKey.has(key));
  const employer = employerContributions(inputs, (w2) => w2Owner(inputs, w2) === owner);
  const unplaced = owner === "taxpayer" && joint && hasUnplacedCodeW(inputs);
  const distributions = distributionRows(inputs, owner, joint);
  if (!always && !stated && employer === undefined && !unplaced && distributions.length === 0) {
    return undefined;
  }
  const dob = factByKey.get(owner === "taxpayer" ? "identity.dob" : SPOUSE_KEYS.dob) as
    string | undefined;
  const failureFact = factByKey.get(keys.lastMonthRuleFailure);
  const failure = readLastMonthRuleFailure(failureFact);
  const dependent = claimable(inputs);
  return {
    owner,
    coverageType: factByKey.get(keys.coverageType) as HsaCoverageType | undefined,
    coverageMonths: numberFact(factByKey.get(keys.coverageMonths)),
    familyCoverageMonths: numberFact(factByKey.get(keys.familyCoverageMonths)),
    eligibleOnDecember1: booleanFact(factByKey.get(keys.eligibleOnDecember1)),
    decemberCoverageType: coverageTypeFact(factByKey.get(keys.decemberCoverageType)),
    medicareMonths: numberFact(factByKey.get(keys.medicareMonths)),
    claimableAsDependent:
      owner === "taxpayer" ? dependent.claimableTaxpayer : dependent.claimableSpouse,
    claimableQuestion: questionFor(dependent.claimableQuestion, owner),
    ownContributions: numberFact(factByKey.get(keys.ownContributions)),
    employerContributions: employer,
    employerPriorYear: numberFact(factByKey.get(keys.employerPriorYearInCodeW)),
    employerNextYear: numberFact(factByKey.get(keys.employerPaidNextYear)),
    excessEmployerInWages: booleanFact(factByKey.get(keys.excessEmployerInWages)),
    excessEarnings: earningsOf(distributions),
    employerGap: unplaced ? UNPLACED_W2 : undefined,
    fundingDistribution: numberFact(factByKey.get(keys.fundingDistribution)),
    distributionsTotal:
      distributions.length > 0 ? sum(...distributions.map((row) => row.box1)) : undefined,
    rolledOverOrExcessWithdrawn: numberFact(factByKey.get(keys.rolledOverOrExcessWithdrawn)),
    distributionsAllQualified: booleanFact(factByKey.get(keys.distributionsAllQualified)),
    qualifiedMedicalExpensesPaid: numberFact(factByKey.get(keys.qualifiedMedicalExpensesPaid)),
    age55: bornBeforeJan2Of(dob, 1971),
    age55In2024: bornBeforeJan2Of(dob, 1970),
    age65: age65Of(dob),
    disabled: booleanFact(factByKey.get(keys.disabled)),
    taxableBeforeException: numberFact(factByKey.get(keys.taxableBeforeException)),
    lastMonthRuleFailure: failure,
    lastMonthRuleFailureGap:
      failureFact !== undefined && failure === undefined ? UNREADABLE_FAILURE : undefined,
    fundingDistributionFailure: numberFact(factByKey.get(keys.fundingDistributionFailure)),
  };
}

/* 65 by December 31, 2024 (every 2025 distribution comes after), during 2025, or not yet. */
function age65Of(dob: string | undefined): HsaHolder["age65"] {
  const beforeYear = bornBeforeJan2_1960(dob);
  const byYearEnd = bornBeforeJan2_1961(dob);
  if (beforeYear === undefined || byYearEnd === undefined) return undefined;
  if (beforeYear) return "before_year";
  return byYearEnd ? "during_year" : "not_reached";
}

/* W-2 box 12 code W of the W-2s that pass `include`; undefined with none. */
function employerContributions(
  inputs: ResolverInputs,
  include: (w2: W2FactValue) => boolean,
): number | undefined {
  let total: number | undefined;
  for (const row of factsInCategory(inputs, "wages")) {
    const w2 = row.value as W2FactValue;
    if (!include(w2)) continue;
    for (const entry of w2.box12 ?? []) {
      if (entry.code.toUpperCase() === "W") total = (total ?? 0) + entry.amount;
    }
  }
  return total;
}

function hasUnplacedCodeW(inputs: ResolverInputs): boolean {
  return employerContributions(inputs, (w2) => w2Owner(inputs, w2) === undefined) !== undefined;
}

/*
 * The person's 1099-SAs for an HSA. A 1099-SA for an Archer MSA or a Medicare
 * Advantage MSA (box 5) goes on Form 8853, not here. On a return that is not
 * joint every HSA is the filer's.
 */
function distributionRows(
  inputs: ResolverInputs,
  owner: HsaOwner,
  joint: boolean,
): HsaDistributionFactValue[] {
  return factsInCategory(inputs, "hsa")
    .filter((row) => isHsaDistributionFactKey(row.key))
    .map((row) => row.value as HsaDistributionFactValue)
    .filter((value) => value.box5 === undefined || value.box5 === "HSA")
    .filter((value) => !joint || (value.owner ?? "taxpayer") === owner);
}

/* Form 1099-SA box 2, earnings on excess contributions, of the person's HSAs; undefined with none. */
function earningsOf(rows: HsaDistributionFactValue[]): number | undefined {
  const earnings = rows.map((row) => row.box2).filter((box2) => (box2 ?? 0) > 0);
  return earnings.length > 0 ? sum(...earnings) : undefined;
}

function numberFact(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function coverageTypeFact(value: unknown): HsaCoverageType | undefined {
  return value === "self-only" || value === "family" ? value : undefined;
}

function booleanFact(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}
