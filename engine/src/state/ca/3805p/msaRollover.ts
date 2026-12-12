/*
 * An Archer MSA rollover on federal Form 8853 line 6b, which California
 * taxes: "California does not conform to the federal law that allows a
 * rollover from an MSA to an HSA to be treated as a tax-free distribution
 * ... If you have an amount on federal Form 8853, line 6b due to an MSA
 * rollover to an HSA, then you must include this amount in line 9 and
 * complete line 10"
 * (ca-3805p-inst-2025::sec::part-iii-additional-tax-on-distributions-from-archer-and-medicare-advantage-medical-savings-accounts-msas::b01).
 * R&TC 17215.1 turns off all of section 220(f)(5), so a rollover to another
 * Archer MSA counts too. Line 6b also holds excess contributions withdrawn by
 * the due date, which California treats as federal law does, so the taxpayer
 * states the rollover part (ARCHER_MSA_KEYS.californiaRolloverPart).
 *
 * "Any distribution amount that is excepted from the additional tax for
 * federal purposes is also excepted from the additional tax for California"
 * (::b02): the account holder's death, disability or age 65, read from the
 * 1099-SA rows as Form 8853 reads them (federal/8853/exceptions.ts).
 */

import { ARCHER_MSA_KEYS, numberAnswer } from "../../../facts/index.js";
import { archerExceptionRule, type ExceptionRule } from "../../../federal/8853/exceptions.js";
import { msaDistributions } from "../../../federal/8853/resolveInfo.js";
import { dobOf } from "../../../federal/8853/sectionA.js";
import { atLeast, roundDollars } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";

export interface MsaRollover {
  /* The part of line 6b rolled over, as stated, in whole dollars; undefined while it waits. */
  amount?: number;
  /* Whether the federal exceptions cover the account holder's distributions. */
  exception: ExceptionRule;
}

/* The rollover with line 6b above 0, and the keys still to ask. */
export function msaRolloverOf(
  inputs: ResolverInputs,
  line6b: number,
): { rollover?: MsaRollover; missing: string[] } {
  if (line6b <= 0) return { missing: [] };
  const stated = numberAnswer(inputs.facts, ARCHER_MSA_KEYS.californiaRolloverPart);
  const amount =
    stated === undefined ? undefined : roundDollars(Math.min(atLeast(0, stated), line6b));
  const exception = archerExceptionRule(msaDistributions(inputs).archer, dobOf(inputs));
  const missing = [
    ...(amount === undefined ? [ARCHER_MSA_KEYS.californiaRolloverPart] : []),
    ...(exception.rule === "waits" && (amount ?? 0) > 0 ? [exception.dobKey] : []),
  ];
  return { rollover: { amount, exception }, missing };
}
