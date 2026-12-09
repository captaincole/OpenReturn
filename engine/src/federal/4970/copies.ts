/*
 * The Forms 4970 a return files: one for each domestic trust, created before
 * March 1, 1984, whose Schedule J (Form 1041) Part IV shows a throwback year
 * (irs-4970-form-2025::sec::who-must-file::b01, purpose-of-form::b01).
 */

import { bornBeforeJan2Of } from "../../birthDate.js";
import {
  getTrustAccumulationDistributionFacts,
  SPOUSE_KEYS,
  type ThrowbackYearRow,
  type TrustAccumulationDistributionFact,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import type { Form4970Copy, Form4970Result } from "./filingInfo.js";
import { MULTIPLE_TRUST_MINIMUM, partI, type ThrowbackInput } from "./lines.js";
import { partII } from "./partII.js";

const TAXPAYER_DOB_KEY = "identity.dob";

export const GAP_FORMERLY_FOREIGN =
  "The trust is a domestic trust that used to be a foreign trust: the instructions send the beneficiary to Rev. Rul. 91-6 (irs-4970-form-2025::sec::who-must-file::b01), which the engine does not apply.";
const GAP_AGE_21_YEAR =
  "The beneficiary reached 21 during a throwback year: line 2 takes the UNI accumulated before age 21 (irs-4970-form-2025::sec::line-2::b01), and the instructions do not say how to split that year.";
const GAP_AGE_21_MULTIPLE =
  'A throwback year before age 21 is also a year of the multiple trust rule: line 2 says "if the multiple trust rule applies, see the instructions for line 4" (irs-4970-form-2025::sec::line-2::b01), and the line 4 instructions do not say what line 2 then holds.';

const WAITS = "waits";

/* "Accumulated before you were born or reached age 21" for a whole year; "split" when 21 falls inside it. */
export function ageTwentyOne(dob: string, year: number): "before" | "after" | "split" | undefined {
  // Born before January 2 of (year − 20): 21 by December 31 of the year (birthDate.ts counts the day before).
  const reachedByYearEnd = bornBeforeJan2Of(dob, year - 20);
  const reachedBeforeYear = bornBeforeJan2Of(dob, year - 21);
  if (reachedByYearEnd === undefined || reachedBeforeYear === undefined) return undefined;
  if (!reachedByYearEnd) return "before";
  return reachedBeforeYear ? "after" : "split";
}

/* "For this special rule, only count as trusts those trusts" with $1,000 or more in the year (line-4::b01). */
const COUNTED_TRUST_MINIMUM = 1000;

/*
 * The multiple trust rule for this trust's year: two or more other trusts, and
 * this trust counts too: "an accumulation distribution from a trust ... shall
 * be taken into account only if such distribution, when added to any prior
 * accumulation distributions from such trust which are deemed under section
 * 666(a) to have been distributed to such beneficiary for the same prior
 * taxable year of the beneficiary, equals or exceeds $1,000" (26 U.S.C.
 * 667(c)(2); line-4::b01: "the sum of this accumulation distribution and any
 * earlier accumulation distributions from the trust"). Undefined while the
 * earlier distributions are needed and not stated.
 */
export function multipleTrustRuleOf(row: ThrowbackYearRow): boolean | undefined {
  if ((row.otherTrustsCounted ?? 0) < MULTIPLE_TRUST_MINIMUM) return false;
  if (row.amount >= COUNTED_TRUST_MINIMUM) return true;
  if (row.earlierFromThisTrust === undefined) return undefined;
  return sum(row.amount, row.earlierFromThisTrust) >= COUNTED_TRUST_MINIMUM;
}

/* The rows as Part I reads them; a gap's reason, or "waits" for the earlier distributions. */
function throwbackInputs(rows: ThrowbackYearRow[], dob: string): ThrowbackInput[] | string {
  const inputs: ThrowbackInput[] = [];
  for (const row of rows) {
    const age = ageTwentyOne(dob, row.year);
    if (age === "split" || age === undefined) return GAP_AGE_21_YEAR;
    const multipleTrustRule = multipleTrustRuleOf(row);
    if (multipleTrustRule === undefined) return WAITS;
    if (age === "before" && multipleTrustRule) return GAP_AGE_21_MULTIPLE;
    inputs.push({
      year: row.year,
      amount: row.amount,
      taxes: row.taxes,
      taxExemptInterest: row.taxExemptInterest ?? 0,
      beforeAge21: age === "before",
      multipleTrustRule,
    });
  }
  return inputs;
}

function resultOf(inputs: ResolverInputs, fact: TrustAccumulationDistributionFact): Form4970Result {
  const answers = fact.value;
  if (answers.formerlyForeign === true) return { kind: "gap", reason: GAP_FORMERLY_FOREIGN };
  const dobKey = answers.beneficiary === "spouse" ? SPOUSE_KEYS.dob : TAXPAYER_DOB_KEY;
  const dob = inputs.factByKey.get(dobKey);
  if (typeof dob !== "string") return { kind: "waits", missing: [dobKey] };
  const rows = throwbackInputs(answers.throwbackYears, dob);
  if (rows === WAITS) return { kind: "waits", missing: [fact.key] };
  if (typeof rows === "string") return { kind: "gap", reason: rows };
  return partII(inputs, partI(rows), answers.estateOrGenerationSkippingTax);
}

/*
 * A trust fact that files a Form 4970: domestic, with a throwback year, and not
 * a qualified trust (26 U.S.C. 665(c)(2)): created before March 1, 1984 unless
 * it is established that section 643(f) would not aggregate it with other
 * trusts, or formerly foreign.
 */
export function filesForm4970(fact: TrustAccumulationDistributionFact): boolean {
  const { value } = fact;
  if (value.trustType !== "domestic" || value.throwbackYears.length === 0) return false;
  if (value.formerlyForeign === true) return true;
  return value.createdBeforeMarch1984 && value.notAggregatedUnder643f !== true;
}

/* A foreign trust's accumulation distribution: its partial tax goes on Form 3520 (who-must-file::b01). */
const isForeignDistribution = (fact: TrustAccumulationDistributionFact) =>
  fact.value.trustType === "foreign" && fact.value.throwbackYears.length > 0;

const GAP_EARLIER_FOREIGN =
  "A foreign trust's accumulation distribution is considered made before this one (the order of the trust facts, 26 U.S.C. 667(b)(5)): line 13 includes \"amounts considered distributed in that year as a result of prior accumulation distributions, whether from the same or another trust\" (irs-4970-form-2025::sec::line-13::b01), and the engine does not figure the foreign trust's amounts (Form 3520).";

/* Lines 13 to 28 cannot be figured after a foreign trust's distribution: the gap's reason. */
function afterForeign(result: Form4970Result, earlierForeign: boolean): Form4970Result {
  return earlierForeign && result.kind === "figured"
    ? { ...result, line13Gap: GAP_EARLIER_FOREIGN }
    : result;
}

/* Every Form 4970 the facts file, in the order recorded. */
export function form4970Copies(inputs: ResolverInputs): Form4970Copy[] {
  const facts = getTrustAccumulationDistributionFacts(inputs.facts);
  return facts.flatMap((fact, index) => {
    if (!filesForm4970(fact)) return [];
    const earlierForeign = facts.slice(0, index).some(isForeignDistribution);
    const result = afterForeign(resultOf(inputs, fact), earlierForeign);
    return [{ factKey: fact.key, answers: fact.value, result }];
  });
}

/* The foreign trusts with an accumulation distribution this year. */
export function foreignTrustCount(inputs: ResolverInputs): number {
  return getTrustAccumulationDistributionFacts(inputs.facts).filter(isForeignDistribution).length;
}

/* A foreign trust's distribution: its partial tax goes on Form 3520 (who-must-file::b01). */
export function hasForeignTrustDistribution(inputs: ResolverInputs): boolean {
  return foreignTrustCount(inputs) > 0;
}
