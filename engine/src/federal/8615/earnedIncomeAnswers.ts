/*
 * Line 1's earned income answers (irs-8615-inst-2025::sec::line-1::b01, ::b02):
 * a qualified disability trust's distributions, and the allowance for services
 * in a business where capital is material. Each is asked only when the child
 * has what it is about: a trust's K-1, a business or a farm.
 */

import {
  CHILD_UNEARNED_INCOME_KEYS as KEYS,
  isBusinessFactKey,
  isFarmFactKey,
  k1FormOfKey,
} from "../../facts/index.js";
import { num, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8615EarnedIncome } from "./filingInfo.js";

const answer = (inputs: ResolverInputs, key: string) => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

/* The child's businesses and farms (Schedules C and F): the child files no joint return. */
function businessCount(inputs: ResolverInputs): number {
  return inputs.facts.filter(
    (fact) =>
      fact.category === "self_employment" &&
      (isBusinessFactKey(fact.key) || isFarmFactKey(fact.key)),
  ).length;
}

const hasTrustK1 = (inputs: ResolverInputs) =>
  inputs.facts.some((fact) => k1FormOfKey(fact.key) === "1041");

/* The answers the form asks for line 1, by key (undefined: missing). */
export function earnedIncomeRequired(inputs: ResolverInputs): Record<string, unknown> {
  const capital = answer(inputs, KEYS.capitalMaterialInBusiness);
  return {
    ...(hasTrustK1(inputs)
      ? {
          [KEYS.qualifiedDisabilityTrustDistributions]: num(
            inputs,
            KEYS.qualifiedDisabilityTrustDistributions,
          ),
        }
      : {}),
    ...(businessCount(inputs) > 0 ? { [KEYS.capitalMaterialInBusiness]: capital } : {}),
    ...(capital === true
      ? { [KEYS.businessServicesAllowance]: num(inputs, KEYS.businessServicesAllowance) }
      : {}),
  };
}

/* The answers as given; a missing one counts as none. */
export function earnedIncomeAnswers(inputs: ResolverInputs): Form8615EarnedIncome {
  const businesses = businessCount(inputs);
  const capital = businesses > 0 && answer(inputs, KEYS.capitalMaterialInBusiness) === true;
  return {
    qualifiedDisabilityTrust: hasTrustK1(inputs)
      ? (num(inputs, KEYS.qualifiedDisabilityTrustDistributions) ?? 0)
      : 0,
    capitalMaterial: capital
      ? { servicesAllowance: num(inputs, KEYS.businessServicesAllowance) ?? 0, businesses }
      : undefined,
  };
}
