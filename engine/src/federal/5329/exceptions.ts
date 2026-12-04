/*
 * Form 5329 line 2: the exceptions stated for each early distribution, the
 * kinds of plan each one applies to, the answers and the limits the law sets,
 * and the rows of line 1 they cover (a 1099-R with more than one exception
 * becomes one row per exception, so line 2 enters 99).
 */

import {
  EXCEPTIONS_FOR_IRAS_ONLY,
  EXCEPTIONS_NOT_FOR_IRAS,
  EXCEPTION_AGE_59_AND_A_HALF,
  ROTH_IRA_CODES,
  hasDistributionCode,
  makeEarlyDistributionExceptionKey,
  readEarlyDistributionExceptionParts,
  type EarlyDistributionExceptionPart,
  type RetirementDistributionFact,
  type RetirementDistributionFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import type { EarlyDistributionRow } from "./lines.js";

/*
 * irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b03:
 * 13 a section 457 plan, 14 "a plan maintained by an employer", 15 stock
 * "described in section 404(k)" (an employee stock ownership plan), 16
 * "annuity contracts", 17 phased retirement annuity payments to federal
 * employees. None is an IRA; 01 and 06 "doesn't apply to IRAs" (::b01–b02).
 */
const MORE_EXCEPTIONS_NOT_FOR_IRAS = ["13", "14", "15", "16", "17"];
/*
 * ::b04–b05: 21 is "an IRA distribution made pursuant to the rules of section
 * 408(d)(4)" (usc-26-2025::sec::s72::t-2-A (ix)); 07, 08 and 09 are "IRA distributions".
 */
const MORE_EXCEPTIONS_FOR_IRAS_ONLY = ["21"];
/*
 * Box 7 code D: "Annuity payments from nonqualified annuities and distributions
 * from life insurance contracts", a plan "not described in section 401(a),
 * 403(a), 403(b), 408, 408A, or 457(b)" (irs-1099r-inst-2025::sec::a-b-d-k-l-m-or-y::b02).
 * Section 72(q)(2) excepts age 59½ (12), death (04), disability (03), equal
 * periodic payments (02) and investment before August 14, 1982 (16)
 * (usc-26-2025::sec::s72::q-2-A to ::q-2-F); a modified endowment contract
 * has no death exception (usc-26-2025::sec::s72::v; ::b02: "04 ... doesn't
 * apply to modified endowment contracts").
 */
const ANNUITY_CODE = "D";
const EXCEPTIONS_FOR_ANNUITY_CONTRACTS = ["02", "03", "04", "12", "16"];
const EXCEPTION_DEATH = "04";

const EXCEPTION_FIRST_HOME = "09";
const EXCEPTION_BIRTH_OR_ADOPTION = "19";
const EXCEPTION_DOMESTIC_ABUSE = "22";
const EXCEPTION_EMERGENCY = "23";
/* usc-26-2025::sec::s72::t-8-B: "(i) $10,000, over (ii) the aggregate amounts ... for all prior taxable years". */
const FIRST_HOME_LIFETIME_LIMIT = 10000;
/* usc-26-2025::sec::s72::t-2-H-ii: "with respect to any birth or adoption shall not exceed $5,000". */
const BIRTH_OR_ADOPTION_LIMIT = 5000;
/* irs-pub-590b-2025::sec::age-591-2-rule::b24: "the lesser of $10,300 for 2025 or 50% of the present value". */
const DOMESTIC_ABUSE_LIMIT = 10300;
const DOMESTIC_ABUSE_SHARE = 0.5;
/* usc-26-2025::sec::s72::t-2-I-iii: "the lesser of $1,000 or ... the excess of ... over $1,000". */
const EMERGENCY_LIMIT = 1000;

type PlanKind = "ira" | "annuity" | "employer";

function planKindOf(distribution: RetirementDistributionFactValue): PlanKind {
  if (hasDistributionCode(distribution, [ANNUITY_CODE])) return "annuity";
  const ira = distribution.box7IraSepSimple && !hasDistributionCode(distribution, ROTH_IRA_CODES);
  return ira ? "ira" : "employer";
}

/* Whether the exception applies to this kind of plan (law audit 5329-F6). */
function appliesToPlan(part: EarlyDistributionExceptionPart, plan: PlanKind): boolean {
  if (plan === "annuity") {
    if (part.number === EXCEPTION_DEATH) return part.modifiedEndowmentContract === false;
    return EXCEPTIONS_FOR_ANNUITY_CONTRACTS.includes(part.number);
  }
  if (plan === "ira")
    return ![...EXCEPTIONS_NOT_FOR_IRAS, ...MORE_EXCEPTIONS_NOT_FOR_IRAS].includes(part.number);
  return ![...EXCEPTIONS_FOR_IRAS_ONLY, ...MORE_EXCEPTIONS_FOR_IRAS_ONLY].includes(part.number);
}

const hasText = (value: string | undefined) => value !== undefined && value.trim() !== "";

/*
 * The answers a limited exception needs (law audit 5329-F7, 5329-F8). 19: "A
 * distribution shall not be treated as a qualified birth or adoption
 * distribution ... unless the taxpayer includes the name, age, and TIN of such
 * child" (usc-26-2025::sec::s72::t-2-H-vi; ::b04: "If the child died before you
 * obtained a TIN, then write that the child died"). 22 and 23: the account's
 * value sets the limit.
 */
function hasNeededAnswers(part: EarlyDistributionExceptionPart): boolean {
  if (part.number === EXCEPTION_BIRTH_OR_ADOPTION)
    return (
      hasText(part.childName) &&
      part.childAge !== undefined &&
      (hasText(part.childTin) || part.childDiedBeforeTin === true)
    );
  if (part.number === EXCEPTION_DOMESTIC_ABUSE || part.number === EXCEPTION_EMERGENCY)
    return part.accountValue !== undefined;
  return true;
}

export interface ExceptionRead {
  /* The exceptions that cover the row, each with the amount stated. */
  parts: EarlyDistributionExceptionPart[];
  /* A stated exception that does not apply to this kind of plan, lacks an answer, or is unreadable: Cade asks again. */
  invalidKey?: string;
}

/*
 * The row's exceptions. Exception 12 covers all of a code 1 or S row when the
 * person was 59½ or older all year (::exceptions-to-the-additional-tax-on-early::b02–b03).
 */
export function exceptionsOf(
  inputs: ResolverInputs,
  fact: RetirementDistributionFact,
  amountInIncome: number,
  over59AndAHalf: boolean,
): ExceptionRead {
  if (over59AndAHalf)
    return { parts: [{ number: EXCEPTION_AGE_59_AND_A_HALF, amount: amountInIncome }] };
  const key = makeEarlyDistributionExceptionKey(fact.payerSlug, fact.distributionId);
  if (!inputs.factByKey.has(key)) return { parts: [] };
  const parts = readEarlyDistributionExceptionParts(
    inputs.factByKey,
    fact.payerSlug,
    fact.distributionId,
  );
  const plan = planKindOf(fact.distribution);
  const valid =
    parts !== undefined &&
    parts.every((part) => appliesToPlan(part, plan) && hasNeededAnswers(part));
  return valid ? { parts } : { parts: [], invalidKey: key };
}

/* One 1099-R's line 1 amount and its exceptions, before the limits. */
export interface ClaimedRow {
  amountInIncome: number;
  simpleIraFirstTwoYears: boolean;
  parts: EarlyDistributionExceptionPart[];
}

interface Claim {
  row: number;
  part: EarlyDistributionExceptionPart;
  /* The stated amount, at most what the row's earlier exceptions leave. */
  covered: number;
}

/* Each amount, at most what the limit leaves after the amounts before it. */
const capInOrder = (amounts: number[], limit: number): number[] =>
  amounts.map((amount, index) =>
    Math.min(amount, atLeast(0, limit - sum(...amounts.slice(0, index)))),
  );

/* The claims of one exception number, in row order. */
const claimsOf = (claims: Claim[], number: string) =>
  claims.filter((claim) => claim.part.number === number);

/* Exception 09: $10,000 for life, less earlier years and this year's Form 8606 line 20. */
function firstHomeAllowed(claims: Claim[], homebuyer: RothHomebuyer): number[] {
  const prior = Math.max(
    homebuyer.prior,
    ...claims.map((claim) => claim.part.priorFirstTimeHomebuyerDistributions ?? 0),
  );
  const limit = atLeast(0, FIRST_HOME_LIFETIME_LIMIT - prior - homebuyer.line20);
  return capInOrder(
    claims.map((claim) => claim.covered),
    limit,
  );
}

/* Exception 19: $5,000 for each birth or adoption, the child named by TIN (or name). */
function birthOrAdoptionAllowed(claims: Claim[]): number[] {
  const childOf = (claim: Claim) => claim.part.childTin ?? claim.part.childName ?? "";
  return claims.map((claim, index) => {
    const before = claims.slice(0, index).filter((other) => childOf(other) === childOf(claim));
    return Math.min(
      claim.covered,
      atLeast(0, BIRTH_OR_ADOPTION_LIMIT - sum(...before.map((other) => other.covered))),
    );
  });
}

/* Exception 22: half the plan's value, and $10,300 in all, less earlier years (usc-26-2025::sec::s72::t-2-K-ii). */
function domesticAbuseAllowed(claims: Claim[]): number[] {
  const prior = Math.max(
    0,
    ...claims.map((claim) => claim.part.priorDomesticAbuseDistributions ?? 0),
  );
  const each = claims.map((claim) =>
    Math.min(claim.covered, (claim.part.accountValue ?? 0) * DOMESTIC_ABUSE_SHARE),
  );
  return capInOrder(each, atLeast(0, DOMESTIC_ABUSE_LIMIT - prior));
}

/*
 * Exception 23: "Not more than 1 distribution per calendar year" (::t-2-I-ii),
 * the largest one counts; at most $1,000, and at most the plan's value over
 * $1,000 (::t-2-I-iii); none while a 2024 distribution from the plan is
 * unrepaid (::t-2-I-vii).
 */
function emergencyAllowed(claims: Claim[]): number[] {
  const each = claims.map((claim) =>
    (claim.part.unrepaidEarlierEmergencyDistribution ?? 0) > 0
      ? 0
      : Math.min(
          claim.covered,
          EMERGENCY_LIMIT,
          atLeast(0, (claim.part.accountValue ?? 0) - EMERGENCY_LIMIT),
        ),
  );
  const largest = each.indexOf(Math.max(0, ...each));
  return each.map((amount, index) => (index === largest ? amount : 0));
}

/* This year's Form 8606 line 20 and the earlier first-time homebuyer distributions the Roth IRA answers state. */
export interface RothHomebuyer {
  line20: number;
  prior: number;
}

/* Each claim's allowed amount after the limits of exceptions 09, 19, 22 and 23. */
function allowedAmounts(claims: Claim[], homebuyer: RothHomebuyer): Map<Claim, number> {
  const limited: Array<[string, (each: Claim[]) => number[]]> = [
    [EXCEPTION_FIRST_HOME, (each) => firstHomeAllowed(each, homebuyer)],
    [EXCEPTION_BIRTH_OR_ADOPTION, birthOrAdoptionAllowed],
    [EXCEPTION_DOMESTIC_ABUSE, domesticAbuseAllowed],
    [EXCEPTION_EMERGENCY, emergencyAllowed],
  ];
  const limitedPairs = limited.flatMap(([number, allowed]) => {
    const each = claimsOf(claims, number);
    const amounts = allowed(each);
    return each.map((claim, index): [Claim, number] => [claim, amounts[index]]);
  });
  const limitedNumbers = limited.map(([number]) => number);
  const others = claims
    .filter((claim) => !limitedNumbers.includes(claim.part.number))
    .map((claim): [Claim, number] => [claim, claim.covered]);
  return new Map([...limitedPairs, ...others]);
}

/* The row's claims: each stated amount, at most what the row's earlier exceptions leave of its amount in income. */
function claimsOfRow(row: ClaimedRow, index: number): Claim[] {
  const stated = row.parts.map((part) => atLeast(0, part.amount));
  const covered = capInOrder(stated, row.amountInIncome);
  return row.parts.map((part, at) => ({ row: index, part, covered: covered[at] }));
}

/*
 * The rows of line 1. A row with one exception keeps it, with the amount the
 * limits allow. A row with more than one becomes one row per exception and a
 * row for the rest, so each exception's amount stays with its number.
 */
export function exceptionRows(
  claimed: ClaimedRow[],
  homebuyer: RothHomebuyer,
): EarlyDistributionRow[] {
  const claims = claimed.flatMap(claimsOfRow);
  const allowed = allowedAmounts(claims, homebuyer);
  return claimed.flatMap((row, index) => {
    const own = claims
      .filter((claim) => claim.row === index)
      .map((claim) => ({ number: claim.part.number, amount: allowed.get(claim) ?? 0 }))
      .filter((exception) => exception.amount > 0);
    const base = {
      amountInIncome: row.amountInIncome,
      simpleIraFirstTwoYears: row.simpleIraFirstTwoYears,
    };
    if (own.length <= 1) return [{ ...base, exception: own[0] }];
    const rest = atLeast(0, row.amountInIncome - sum(...own.map((each) => each.amount)));
    return [
      ...own.map((exception) => ({ ...base, amountInIncome: exception.amount, exception })),
      { ...base, amountInIncome: rest },
    ];
  });
}
