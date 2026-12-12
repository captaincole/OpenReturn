/*
 * FTB 3805P Part I for one person: one row for each part of line 1, with the
 * exception that covers it (federal/5329/lines.ts adds the rows). Line 1 is
 * "the amount of early distributions included in income"
 * (ca-3805p-inst-2025::sec::line-1-early-distributions-included-in-income::b01).
 */

import {
  CA_EXCEPTION_QUALIFIED_DISASTER,
  EXCEPTION_AGE_59_AND_A_HALF,
  hasDistributionCode,
  readTraditionalIraFact,
  ROTH_IRA_CODES,
  type RetirementDistributionFact,
  type RetirementDistributionFactValue,
} from "../../../facts/index.js";
import { planRowTaxableAfterRollover } from "../../../federal/1040/rowTaxable.js";
import type { EarlyDistributionRow } from "../../../federal/5329/lines.js";
import { over59AndAHalfAllYear } from "../../../federal/5329/partI.js";
import { form8606Filers } from "../../../federal/8606/resolveInfo.js";
import { form8915FExclusionsOrGap } from "../../../federal/8915-f/resolveInfo.js";
import { atLeast, sum } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { statedException } from "./exceptions.js";
import type { EarlyDistributionOwner } from "./filingInfo.js";
import { ROTH_IRA_EARLY_CODE, rothPart, rothRows } from "./roth.js";

/*
 * ca-3805p-inst-2025::sec::b-who-must-file::b01: an early taxable distribution
 * with "a distribution code other than 2, 3, or 4". Code 1 is "early
 * distribution, no known exception" (with a second code too: 1B, 1D, 1L…); S
 * is a SIMPLE IRA in its first two years; J an early Roth IRA distribution
 * (roth.ts). Code 5 is a prohibited transaction, "the account is no longer an
 * IRA" (irs-1099r-inst-2025::sec::boxes-14-19-state-and-local-information::b04):
 * "If you were under age 59½ on the first day of the taxable year, enter on
 * line 1 the entire value of the account that represents taxable income"
 * (::line-1-…::b03).
 */
const EARLY_CODES = ["1", "S"];
const PROHIBITED_TRANSACTION_CODE = "5";
const SIMPLE_IRA_CODE = "S";
const DIRECT_ROLLOVER_CODE = "G";
const DESIGNATED_ROTH_CODE = "B";
const CORRECTIVE_CODES = ["8", "P"];
/* ::line-2-…::b05: "21: Corrective distributions of the income on excess contributions …". */
const CORRECTIVE_INCOME_EXCEPTION = "21";

const UNDETERMINED_GAP =
  "An early distribution's taxable amount is not determined (1099-R box 2b), so the part included in income on line 1 is not known (ca-3805p-inst-2025::sec::line-1-early-distributions-included-in-income::b01).";
const IRA_BASIS_GAP =
  "An early IRA distribution of a person with IRA basis takes its taxable part from Form 8606 line 15c, which the engine does not split between distributions (ca-3805p-inst-2025::sec::b-who-must-file::b03: FTB Pub. 1005 figures the part subject to the tax).";
const ROLLOVER_SPLIT_GAP =
  "An indirect rollover or a conversion to a Roth IRA cannot be split between the person's IRA distributions, so the part of the early distribution included in income is not known (ca-3805p-inst-2025::sec::d-definitions::b05).";
const DISASTER_GAP =
  "Line 2 exception 24 leaves out qualified disaster distributions (ca-3805p-inst-2025::sec::line-2-…::b05), and the engine does not figure the Form 8915-F that names them:";

export type EarlyDistributionPart =
  | { status: "rows"; rows: EarlyDistributionRow[]; invalidExceptionKeys: string[] }
  | { status: "waits"; missingKeys: string[] }
  | { status: "gap"; reason: string };

export const ownerOf = (distribution: RetirementDistributionFactValue): EarlyDistributionOwner =>
  distribution.owner ?? "taxpayer";

const isTraditionalIra = (distribution: RetirementDistributionFactValue) =>
  distribution.box7IraSepSimple && !hasDistributionCode(distribution, ROTH_IRA_CODES);

/* A row of codes 1, S or 5 (not a Roth IRA row); code 5 only before 59½ on January 1. */
export function isEarlyRow(
  distribution: RetirementDistributionFactValue,
  over59AndAHalf: boolean,
): boolean {
  if (hasDistributionCode(distribution, ROTH_IRA_CODES)) return false;
  return (
    hasDistributionCode(distribution, EARLY_CODES) ||
    (!over59AndAHalf && hasDistributionCode(distribution, [PROHIBITED_TRANSACTION_CODE]))
  );
}

/* The person's 1099-Rs that put an amount on line 1: codes 1, S and 5, and J. */
export function earlyFactsOf(
  inputs: ResolverInputs,
  owner: EarlyDistributionOwner,
  facts: RetirementDistributionFact[],
): RetirementDistributionFact[] {
  const over59AndAHalf = over59AndAHalfAllYear(inputs, owner);
  return facts.filter(
    (fact) =>
      ownerOf(fact.distribution) === owner &&
      (isEarlyRow(fact.distribution, over59AndAHalf) ||
        hasDistributionCode(fact.distribution, [ROTH_IRA_EARLY_CODE])),
  );
}

/*
 * One row's amount in income, before an IRA rollover comes off. A corrective
 * distribution from a plan (code 8 or P) is not subject to the tax:
 * "Distributions of excess contributions from a qualified cash or deferred
 * arrangement", "of excess aggregate contributions" and "of excess deferrals"
 * (::d-definitions::b05; IRC 402(g)(2)(C): "No tax shall be imposed under
 * section 72(t)"), so it is not on line 1. A designated Roth distribution adds
 * the amount allocable to an in-plan Roth rollover within 5 years, box 10
 * (IRC 408A(d)(3)(F) through 402A(c)(4)(D); irs-5329-inst-2025::sec::line-1::b02:
 * "won't exceed the amount of your early distribution").
 */
function rowAmount(inputs: ResolverInputs, fact: RetirementDistributionFact): number | undefined {
  const { distribution } = fact;
  if (!distribution.box7IraSepSimple && hasDistributionCode(distribution, CORRECTIVE_CODES))
    return 0;
  const taxable = planRowTaxableAfterRollover(inputs.factByKey, fact);
  if (taxable === undefined) return undefined;
  if (!hasDistributionCode(distribution, [DESIGNATED_ROTH_CODE])) return taxable;
  const recapture = Math.min(distribution.box10 ?? 0, atLeast(0, distribution.box1 - taxable));
  return taxable + recapture;
}

/*
 * The part of the person's IRA distributions that is not subject: "Distributions
 * from a traditional IRA that are converted to a Roth IRA" and "Distributions
 * rolled over to another retirement arrangement or plan" (::d-definitions::b05).
 * The indirect rollover is the traditional IRA answer's `rolledOver` less the
 * direct rollovers (code G), as on Form 1040 line 4b. It comes off an early IRA
 * row only when that row is the person's one IRA distribution that is not a
 * direct rollover; with several, the split is not known.
 */
function notSubjectOfIra(
  inputs: ResolverInputs,
  owner: EarlyDistributionOwner,
  own: RetirementDistributionFactValue[],
): number | { gap: string } {
  if (form8606Filers(inputs).some((holder) => holder.owner === owner && holder.partI))
    return { gap: IRA_BASIS_GAP };
  const iraRows = own.filter(isTraditionalIra);
  const direct = iraRows.filter((row) => hasDistributionCode(row, [DIRECT_ROLLOVER_CODE]));
  const answers = readTraditionalIraFact(inputs.factByKey, owner);
  const indirect = atLeast(0, (answers?.rolledOver ?? 0) - sum(...direct.map((row) => row.box1)));
  const notSubject = indirect + (answers?.convertedToRoth ?? 0);
  const notDirect = iraRows.length - direct.length;
  return notSubject > 0 && notDirect !== 1 ? { gap: ROLLOVER_SPLIT_GAP } : notSubject;
}

/*
 * The rows of one 1099-R. Exception 12 covers all of it when the person was
 * 59½ or older all year (::line-2-…::b03). A corrective IRA distribution
 * (code 8 or P with 1, IRC 408(d)(4)) is in income but excepted: exception 21,
 * and "The 10% additional tax on early distributions does not apply to an IRA
 * distribution made pursuant to the rules of section 408(d)(4)"
 * (irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b05).
 * The part a Form 8915-F reports as a qualified disaster distribution takes
 * exception 24 (::line-2-…::b05; R&TC 17085(c) computes the tax under IRC
 * 72(t), whose (11) excepts it); a stated exception covers the rest.
 */
function rowsOfFact(
  inputs: ResolverInputs,
  fact: RetirementDistributionFact,
  amount: number,
  disaster: number,
  over59AndAHalf: boolean,
): { rows: EarlyDistributionRow[]; invalidKey?: string } {
  const { distribution } = fact;
  const simpleIraFirstTwoYears = hasDistributionCode(distribution, [SIMPLE_IRA_CODE]);
  const whole = (number: string) => ({
    rows: [{ amountInIncome: amount, simpleIraFirstTwoYears, exception: { number, amount } }],
  });
  if (over59AndAHalf) return whole(EXCEPTION_AGE_59_AND_A_HALF);
  if (distribution.box7IraSepSimple && hasDistributionCode(distribution, CORRECTIVE_CODES))
    return whole(CORRECTIVE_INCOME_EXCEPTION);
  const disasterPart = Math.min(amount, disaster);
  const read = statedException(inputs, fact, distribution.box7IraSepSimple);
  const disasterRows =
    disasterPart > 0
      ? [
          {
            amountInIncome: disasterPart,
            simpleIraFirstTwoYears,
            exception: { number: CA_EXCEPTION_QUALIFIED_DISASTER, amount: disasterPart },
          },
        ]
      : [];
  const rest = {
    amountInIncome: amount - disasterPart,
    simpleIraFirstTwoYears,
    exception: read.exception,
  };
  return { rows: [...disasterRows, rest], invalidKey: read.invalidKey };
}

/* The rows of the person's codes 1, S and 5, or the reason line 1 is not known. */
function planAndIraRows(
  inputs: ResolverInputs,
  owner: EarlyDistributionOwner,
  own: RetirementDistributionFact[],
): { rows: EarlyDistributionRow[]; invalidExceptionKeys: string[] } | { gap: string } {
  const over59AndAHalf = over59AndAHalfAllYear(inputs, owner);
  const early = own.filter((fact) => isEarlyRow(fact.distribution, over59AndAHalf));
  const amounts = early.map((fact) => rowAmount(inputs, fact));
  if (amounts.includes(undefined)) return { gap: UNDETERMINED_GAP };
  const hasIra = early.some((fact) => isTraditionalIra(fact.distribution));
  const notSubject = hasIra
    ? notSubjectOfIra(
        inputs,
        owner,
        own.map((fact) => fact.distribution),
      )
    : 0;
  if (typeof notSubject !== "number") return notSubject;
  const { exclusions: disaster, gap: disasterGap } = form8915FExclusionsOrGap(inputs);
  if (disasterGap !== undefined && early.length > 0)
    return { gap: `${DISASTER_GAP} ${disasterGap}` };
  const reads = early.map((fact, index) => {
    const taxable = amounts[index] ?? 0;
    const amount = isTraditionalIra(fact.distribution) ? atLeast(0, taxable - notSubject) : taxable;
    const disasterPart = disaster.get(fact.sourceFact.key) ?? 0;
    return rowsOfFact(inputs, fact, amount, disasterPart, over59AndAHalf);
  });
  return {
    rows: reads.flatMap((read) => read.rows),
    invalidExceptionKeys: reads.flatMap((read) => (read.invalidKey ? [read.invalidKey] : [])),
  };
}

/* The person's Part I: the rows of every 1099-R that puts an amount on line 1. */
export function earlyDistributionPart(
  inputs: ResolverInputs,
  owner: EarlyDistributionOwner,
  facts: RetirementDistributionFact[],
): EarlyDistributionPart {
  const own = facts.filter((fact) => ownerOf(fact.distribution) === owner);
  const roth = rothPart(inputs, owner, own);
  if (roth.status === "gap") return roth;
  const other = planAndIraRows(inputs, owner, own);
  if ("gap" in other) return { status: "gap", reason: other.gap };
  if (roth.status === "waits")
    return { status: "waits", missingKeys: [roth.missingKey, ...other.invalidExceptionKeys] };
  const fromRoth =
    roth.status === "amount"
      ? rothRows(inputs, own, roth, over59AndAHalfAllYear(inputs, owner))
      : { rows: [], invalidExceptionKeys: [] };
  return {
    status: "rows",
    rows: [...other.rows, ...fromRoth.rows].filter((row) => row.amountInIncome > 0),
    invalidExceptionKeys: [...other.invalidExceptionKeys, ...fromRoth.invalidExceptionKeys],
  };
}
