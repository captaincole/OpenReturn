/*
 * FTB 3805P Part I line 2: the exception a person states for one early
 * distribution. "California and federal laws are generally the same for the
 * tax on early distributions except for the rate of tax assessed. California
 * does not conform to all of the federal exceptions"
 * (ca-3805p-inst-2025::sec::b-who-must-file::b02). The FTB list keeps the
 * federal numbers 01–23 (ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b02–b05,
 * against irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b01–b05),
 * marks three of them "Not applicable", and adds 24 and 25.
 */

import {
  CA_EXCEPTIONS_NOT_APPLICABLE,
  EXCEPTIONS_FOR_IRAS_ONLY,
  EXCEPTIONS_NOT_FOR_IRAS,
  makeCaliforniaEarlyDistributionExceptionKey,
  makeEarlyDistributionExceptionKey,
  readCaliforniaEarlyDistributionException,
  readEarlyDistributionException,
  type EarlyDistributionExceptionFactValue,
  type RetirementDistributionFact,
} from "../../../facts/index.js";
import type { ResolverInputs } from "../../../resolverInputs.js";

export interface StatedException {
  exception?: EarlyDistributionExceptionFactValue;
  /* A stated exception that is unreadable or not for this kind of plan: Cade asks again. */
  invalidKey?: string;
}

/*
 * ::b02–b03: 01 and 06 do "not apply to IRAs"; 07, 08 and 09 apply "only to
 * IRAs". A Roth IRA is an IRA (ca-3805p-inst-2025::sec::d-definitions::b02).
 */
const wrongPlan = (number: string, ira: boolean): boolean =>
  ira ? EXCEPTIONS_NOT_FOR_IRAS.includes(number) : EXCEPTIONS_FOR_IRAS_ONLY.includes(number);

/*
 * The California fact first (makeCaliforniaEarlyDistributionExceptionKey: a
 * number such as 25 that Form 5329 has no place for), then the federal one.
 * ::b03: "13: Not applicable."; ::b04: "17: Not applicable." and "18: Not
 * applicable." (federal 13 is a section 457 plan, 17 a federal phased
 * retirement annuity, 18 a section 414(w) withdrawal). A federal fact with one
 * of these numbers excludes nothing here: the row stays on line 3 and pays the
 * California tax.
 */
export function statedException(
  inputs: ResolverInputs,
  fact: RetirementDistributionFact,
  ira: boolean,
): StatedException {
  const { payerSlug, distributionId } = fact;
  const californiaKey = makeCaliforniaEarlyDistributionExceptionKey(payerSlug, distributionId);
  if (inputs.factByKey.has(californiaKey)) {
    const california = readCaliforniaEarlyDistributionException(
      inputs.factByKey,
      payerSlug,
      distributionId,
    );
    return california && !wrongPlan(california.number, ira)
      ? { exception: california }
      : { invalidKey: californiaKey };
  }
  const key = makeEarlyDistributionExceptionKey(payerSlug, distributionId);
  if (!inputs.factByKey.has(key)) return {};
  const federal = readEarlyDistributionException(inputs.factByKey, payerSlug, distributionId);
  if (!federal || wrongPlan(federal.number, ira)) return { invalidKey: key };
  return CA_EXCEPTIONS_NOT_APPLICABLE.includes(federal.number) ? {} : { exception: federal };
}
