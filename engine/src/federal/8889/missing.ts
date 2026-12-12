/*
 * The answers each Form 8889 waits for. Every answer a line reads is listed
 * here, or in engine/tests/integration/optionalInputs/federal-8889.ts with the
 * reason it may stay unstated.
 */

import { HSA_FAMILY_LIMIT_SHARE_KEY, SPOUSE_KEYS, hsaKeysFor } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { asksDecemberCoverage, asksLastMonthRule, asksMedicare } from "./eligibility.js";
import type { Form8889FilingInfo, HsaHolder } from "./filingInfo.js";
import { excessEmployerOf } from "./otherIncome.js";
import { line16Of } from "./partTwo.js";

/* Line 6 on a separate return: a family month needs the stated split (::line-6::b01). */
function hasFamilyMonth(holder: HsaHolder): boolean {
  const allOfType = holder.coverageType === "family" ? (holder.coverageMonths ?? 0) : 0;
  return (holder.familyCoverageMonths ?? allOfType) > 0;
}

/* Line 8z: an excess employer contribution asks whether W-2 box 1 holds it (otherIncome.ts). */
function hasEmployerExcess(info: Form8889FilingInfo, holder: HsaHolder): boolean {
  const excess = excessEmployerOf(info, holder);
  return typeof excess === "number" && excess > 0;
}

function oneHolder(
  holder: HsaHolder,
  inputs: ResolverInputs,
  info: Form8889FilingInfo,
): Record<string, unknown> {
  const keys = hsaKeysFor(holder.owner);
  const dobKey = holder.owner === "taxpayer" ? "identity.dob" : SPOUSE_KEYS.dob;
  const line16 = line16Of(holder);
  const exceptionDuringYear = holder.age65 === "during_year" || holder.disabled === true;
  /* Lines 3, 7, 17 and 18 turn on the age. */
  const needsAge =
    holder.coverageType !== undefined || line16 > 0 || holder.lastMonthRuleFailure !== undefined;
  return {
    [keys.coverageType]: holder.coverageType,
    [keys.coverageMonths]: holder.coverageMonths,
    [keys.ownContributions]: holder.ownContributions,
    /* Line 3: a dependent has no eligible month; asked only with a sign (claimable-1). */
    ...holder.claimableQuestion,
    ...(needsAge ? { [dobKey]: inputs.factByKey.get(dobKey) } : {}),
    ...(holder.distributionsTotal !== undefined
      ? { [keys.distributionsAllQualified]: holder.distributionsAllQualified }
      : {}),
    /* Line 15: a "no" asks for the part that did pay them (::line-15::b01). */
    ...(holder.distributionsAllQualified === false
      ? { [keys.qualifiedMedicalExpensesPaid]: holder.qualifiedMedicalExpensesPaid }
      : {}),
    /* Line 3: 65 or older asks for the Medicare months (eligibility.ts). */
    ...(asksMedicare(holder) ? { [keys.medicareMonths]: holder.medicareMonths } : {}),
    /* Line 3: fewer than 12 eligible months asks whether the last-month rule applies. */
    ...(asksLastMonthRule(holder)
      ? { [keys.eligibleOnDecember1]: holder.eligibleOnDecember1 }
      : {}),
    /* Line 3: with a change of coverage, the coverage on December 1 (::line-3::b01, rule 4b). */
    ...(asksDecemberCoverage(holder)
      ? { [keys.decemberCoverageType]: holder.decemberCoverageType }
      : {}),
    ...(line16 > 0 && holder.age65 !== undefined && holder.age65 !== "before_year"
      ? { [keys.disabled]: holder.disabled }
      : {}),
    ...(line16 > 0 && exceptionDuringYear
      ? { [keys.taxableBeforeException]: holder.taxableBeforeException }
      : {}),
    ...(hasEmployerExcess(info, holder)
      ? { [keys.excessEmployerInWages]: holder.excessEmployerInWages }
      : {}),
  };
}

export function holderInputs(
  inputs: ResolverInputs,
  info: Form8889FilingInfo,
): Record<string, unknown> {
  const holders = info.hsaHolders ?? [];
  const separate = info.filingStatus === "married_filing_separately";
  return Object.assign(
    {},
    ...holders.map((holder) => oneHolder(holder, inputs, info)),
    separate && holders.some(hasFamilyMonth)
      ? { [HSA_FAMILY_LIMIT_SHARE_KEY]: info.hsaFamilyLimitShare }
      : {},
  );
}
