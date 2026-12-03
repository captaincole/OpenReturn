/*
 * Form 5329 Part I inputs for each person: the early distributions in income,
 * the exception on each, and the cases the engine does not figure.
 */

import { age59AndAHalfIn2025 } from "../../birthDate.js";
import {
  EXCEPTIONS_FOR_IRAS_ONLY,
  EXCEPTIONS_NOT_FOR_IRAS,
  EXCEPTION_AGE_59_AND_A_HALF,
  ROTH_IRA_CODES,
  SPOUSE_KEYS,
  hasDistributionCode,
  makeEarlyDistributionExceptionKey,
  makeRothIraFactKey,
  parseRetirementDistributionFact,
  readEarlyDistributionException,
  readRothIraFact,
  readTraditionalIraFact,
  type IraOwner,
  type RetirementDistributionFact,
  type RetirementDistributionFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { text, type ResolverInputs } from "../../resolverInputs.js";
import { rowTaxable } from "../1040/rowTaxable.js";
import { NONQUALIFIED_ROTH_CODES, partIIIFigures } from "../8606/partIII.js";
import { form8606Filers } from "../8606/resolveInfo.js";
import { form8915FExclusionsOrGap } from "../8915-f/resolveInfo.js";
import type { EarlyDistributionPerson } from "./filingInfo.js";
import type { EarlyDistributionRow } from "./lines.js";

/*
 * Box 7 code 1, "early distribution, no known exception", alone or with a
 * second code (1B, 1L, 1M…), and S, a SIMPLE IRA in its first 2 years
 * (irs-5329-inst-2025::sec::line-4::b01). Codes 2, 3 and 4 claim an exception,
 * so the form is not needed for them (irs-pub-575-2025::sec::tax-on-early-distributions::b06).
 * Codes 7 (normal), G and H (direct rollovers) and Q (qualified Roth) are not early.
 */
const EARLY_CODES = ["1", "S"];
/* irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b02: "09 IRA distributions made for the purchase of a first home". */
const EXCEPTION_FIRST_HOME = "09";
const SIMPLE_IRA_CODE = "S";
const DESIGNATED_ROTH_CODE = "B";
const CORRECTIVE_CODES = ["8", "P"];
const DIRECT_ROLLOVER_CODE = "G";

export const ROTH_IRA_GAP =
  "A Roth IRA distribution that is not qualified (code J or T) goes past the regular contribution basis or includes a first-time homebuyer amount: line 1 then takes Form 8606 line 25c, line 20 and the recapture of 2021–2025 conversions and rollovers (irs-5329-inst-2025::sec::line-1::b03–b05), which the engine does not figure.";
const DESIGNATED_ROTH_GAP =
  "A designated Roth account distribution with an amount in box 10 includes a recapture of an in-plan Roth rollover on line 1 (irs-5329-inst-2025::sec::line-1::b02), which the engine does not figure.";
const CORRECTIVE_GAP =
  "A code 1 corrective distribution (code 8 or P) of excess deferrals or contributions is not subject to the tax, but its earnings may be (irs-5329-inst-2025::sec::part-i-additional-tax-on-early::b02); the engine does not split it.";
const UNDETERMINED_GAP =
  "An early distribution's taxable amount is not determined (1099-R box 2b), so the part included in income is not known; the engine does not figure it.";
const IRA_BASIS_GAP =
  "An early IRA distribution of a person with IRA basis takes its taxable part from Form 8606 line 15c, which the engine does not split between distributions.";
const DISASTER_GAP =
  "Line 1 leaves out qualified disaster recovery distributions (irs-5329-inst-2025::sec::line-1::b01), and the engine does not figure the Form 8915-F that names them:";
const ROLLOVER_SPLIT_GAP =
  "An IRA rollover or Roth conversion cannot be split between a person's IRA distributions, so the part of the early distribution included in income is not known.";

const ownerOf = (distribution: RetirementDistributionFactValue): IraOwner =>
  distribution.owner ?? "taxpayer";

const isTraditionalIra = (distribution: RetirementDistributionFactValue) =>
  distribution.box7IraSepSimple && !hasDistributionCode(distribution, ROTH_IRA_CODES);

/*
 * Box 7 code 5, a prohibited transaction: "Code 5 means the account is no
 * longer an IRA" (irs-1099r-inst-2025::sec::boxes-14-19-state-and-local-information::b04),
 * and its assets are treated as distributed "on the first day of the tax year
 * in which the prohibited transaction occurs" (::specific-instructions-for-form-1099-r::b09;
 * usc-26-2025::sec::s408::e-2-B). Such a distribution "is generally subject
 * to the additional tax on early distributions" (irs-5329-inst-2025::sec::line-1::b01)
 * when the person was under 59½ on January 1, 2025. The code takes no second
 * code, so it is early for a person who reaches 59½ during 2025 too.
 */
const PROHIBITED_TRANSACTION_CODE = "5";
export const isProhibitedTransaction = (distribution: RetirementDistributionFactValue) =>
  hasDistributionCode(distribution, [PROHIBITED_TRANSACTION_CODE]);

export const isEarlyDistribution = (distribution: RetirementDistributionFactValue) =>
  hasDistributionCode(distribution, EARLY_CODES) &&
  !hasDistributionCode(distribution, ROTH_IRA_CODES);

/* A row's own gap, before any amount is figured. */
function rowGap(distribution: RetirementDistributionFactValue): string | undefined {
  if (hasDistributionCode(distribution, CORRECTIVE_CODES)) return CORRECTIVE_GAP;
  if (hasDistributionCode(distribution, [DESIGNATED_ROTH_CODE]) && (distribution.box10 ?? 0) > 0)
    return DESIGNATED_ROTH_GAP;
  return rowTaxable(distribution) === undefined ? UNDETERMINED_GAP : undefined;
}

/*
 * Line 1 counts the part included in income (::line-1::b01), the 1040's
 * amount; a rolled-over part is not subject (::who-must-file::b03), nor a part
 * converted to a Roth IRA (::part-i-additional-tax-on-early::b02: "A
 * distribution from a traditional IRA that was converted to a Roth IRA";
 * usc-26-2025::sec::s408a::d-3-A: "section 72(t) shall not apply"). The
 * person's indirect rollover (the traditional IRA answer's `rolledOver`, less
 * the direct rollovers, code G) and conversion (`convertedToRoth`) come off an
 * IRA row only when it is the person's one IRA distribution that is not a
 * direct rollover: a direct conversion shows code 2 or 7, not an early code.
 */
function amountsInIncome(
  inputs: ResolverInputs,
  owner: IraOwner,
  own: RetirementDistributionFactValue[],
  early: RetirementDistributionFactValue[],
): number[] | string {
  const iraRows = own.filter(isTraditionalIra);
  const earlyIra = early.filter(isTraditionalIra);
  if (earlyIra.length > 0) {
    if (form8606Filers(inputs).some((holder) => holder.owner === owner && holder.partI))
      return IRA_BASIS_GAP;
  }
  const direct = iraRows.filter((row) => hasDistributionCode(row, [DIRECT_ROLLOVER_CODE]));
  const ira = readTraditionalIraFact(inputs.factByKey, owner);
  const indirectRollover = atLeast(
    0,
    (ira?.rolledOver ?? 0) - sum(...direct.map((row) => row.box1)),
  );
  const notInIncome = indirectRollover + (ira?.convertedToRoth ?? 0);
  const notDirect = iraRows.filter((row) => !direct.includes(row));
  if (earlyIra.length > 0 && notInIncome > 0 && notDirect.length !== 1) return ROLLOVER_SPLIT_GAP;
  return early.map((row) => {
    const taxable = rowTaxable(row) ?? 0;
    return isTraditionalIra(row) ? atLeast(0, taxable - notInIncome) : taxable;
  });
}

/*
 * Code J and T rows: with the Roth IRA answers, Form 8606 line 23 of 0 and no
 * line 20 amount mean the distribution stayed within the regular contribution
 * basis, which comes out first and is not taxed (::line-1::b04,
 * irs-pub-590b-2025::sec::ordering-rules-for-distributions::b01): nothing goes
 * on line 1. Line 21 of 0 makes line 23 0 whatever the basis (the form: "If
 * zero or less, enter -0-"), so a rolled-over distribution needs no basis.
 * A line 20 amount, a qualified first-time homebuyer distribution, goes on
 * line 1 and on line 2 with exception 09 (::line-1::b03); with all of line 19
 * within the contribution basis no part of it reaches a conversion, so there
 * is no recapture. Anything else is the Roth recapture the engine does not figure.
 */
type RothStatus =
  | { kind: "none" }
  | { kind: "pending"; ask?: string }
  | { kind: "gap" }
  | { kind: "homebuyer"; amount: number };

function rothStatus(
  inputs: ResolverInputs,
  owner: IraOwner,
  own: RetirementDistributionFactValue[],
): RothStatus {
  const roth = own.filter((row) => hasDistributionCode(row, NONQUALIFIED_ROTH_CODES));
  if (roth.length === 0) return { kind: "none" };
  const answers = readRothIraFact(inputs.factByKey, owner);
  if (!answers) return { kind: "pending" };
  const figures = partIIIFigures(roth, answers);
  if (figures.line20 > 0) {
    if (answers.contributionBasis === undefined)
      return { kind: "pending", ask: makeRothIraFactKey(owner) };
    return figures.line19 <= (figures.line22 ?? 0)
      ? { kind: "homebuyer", amount: figures.line20 }
      : { kind: "gap" };
  }
  if (figures.line21 === 0) return { kind: "none" };
  if (figures.line23 === undefined) return { kind: "pending" };
  return figures.line23 > 0 ? { kind: "gap" } : { kind: "none" };
}

/* The line 20 amount as a row of its own: on line 1, and on line 2 with exception 09. */
const homebuyerRow = (amount: number): EarlyDistributionRow => ({
  amountInIncome: amount,
  simpleIraFirstTwoYears: false,
  exception: { number: EXCEPTION_FIRST_HOME, amount },
});

interface ExceptionRead {
  exception?: { number: string; amount: number };
  /* A stated exception that does not apply to this kind of plan, or is unreadable: Cade asks again. */
  invalidKey?: string;
}

/*
 * The row's exception. Exception 12 covers all of a code 1 or S row when the
 * person was 59½ or older all year (::exceptions-to-the-additional-tax-on-early::b02–b03).
 */
function exceptionOf(
  inputs: ResolverInputs,
  fact: RetirementDistributionFact,
  amountInIncome: number,
  over59AndAHalf: boolean,
): ExceptionRead {
  if (over59AndAHalf)
    return { exception: { number: EXCEPTION_AGE_59_AND_A_HALF, amount: amountInIncome } };
  const key = makeEarlyDistributionExceptionKey(fact.payerSlug, fact.distributionId);
  if (!inputs.factByKey.has(key)) return {};
  const stated = readEarlyDistributionException(
    inputs.factByKey,
    fact.payerSlug,
    fact.distributionId,
  );
  const ira = isTraditionalIra(fact.distribution);
  const wrongPlan =
    stated !== undefined &&
    (ira
      ? EXCEPTIONS_NOT_FOR_IRAS.includes(stated.number)
      : EXCEPTIONS_FOR_IRAS_ONLY.includes(stated.number));
  return stated && !wrongPlan ? { exception: stated } : { invalidKey: key };
}

const DOB_KEYS: Record<IraOwner, string> = { taxpayer: "identity.dob", spouse: SPOUSE_KEYS.dob };

/* The person was 59½ or older all of 2025, so exception 12 covers every code 1 or S row. */
export const over59AndAHalfAllYear = (inputs: ResolverInputs, owner: IraOwner): boolean =>
  age59AndAHalfIn2025(text(inputs, DOB_KEYS[owner])) === "all_year";

export interface PersonRead {
  person?: EarlyDistributionPerson;
  invalidExceptionKeys: string[];
  /* Other answers Part I waits for and no other form asks for (the Roth IRA answers of a line 20 amount). */
  missingKeys?: string[];
}

export function earlyDistributionPerson(
  inputs: ResolverInputs,
  owner: IraOwner,
  facts: RetirementDistributionFact[],
): PersonRead {
  const ownFacts = facts.filter((fact) => ownerOf(fact.distribution) === owner);
  const own = ownFacts.map((fact) => fact.distribution);
  const over59AndAHalf = over59AndAHalfAllYear(inputs, owner);
  const earlyFacts = ownFacts.filter(
    (fact) =>
      isEarlyDistribution(fact.distribution) ||
      (isProhibitedTransaction(fact.distribution) && !over59AndAHalf),
  );
  const early = earlyFacts.map((fact) => fact.distribution);
  const factKeys = [
    ...earlyFacts,
    ...ownFacts.filter((fact) => hasDistributionCode(fact.distribution, NONQUALIFIED_ROTH_CODES)),
  ].map((fact) => fact.sourceFact.key);
  const roth = rothStatus(inputs, owner, own);
  const gap =
    (roth.kind === "gap" ? ROTH_IRA_GAP : undefined) ??
    early.map(rowGap).find((reason) => reason !== undefined);
  const amounts = gap === undefined ? amountsInIncome(inputs, owner, own, early) : gap;
  const blank = { owner, rows: [], needsForm: false, factKeys };
  if (typeof amounts === "string") {
    return { person: { ...blank, gap: amounts, pending: false }, invalidExceptionKeys: [] };
  }
  const disaster = disasterExclusions(inputs, earlyFacts, amounts);
  if (typeof disaster === "string") {
    return { person: { ...blank, gap: disaster, pending: false }, invalidExceptionKeys: [] };
  }
  const inIncome = disaster.amounts;
  const reads = earlyFacts.map((fact, index) =>
    exceptionOf(inputs, fact, inIncome[index], over59AndAHalf),
  );
  const rows: EarlyDistributionRow[] = [
    ...(roth.kind === "homebuyer" ? [homebuyerRow(roth.amount)] : []),
    ...earlyFacts.map((fact, index) => ({
      amountInIncome: inIncome[index],
      simpleIraFirstTwoYears: hasDistributionCode(fact.distribution, [SIMPLE_IRA_CODE]),
      exception: reads[index].exception,
    })),
  ].filter((row) => row.amountInIncome > 0);
  const invalidExceptionKeys = reads.flatMap((read) => (read.invalidKey ? [read.invalidKey] : []));
  const missingKeys = roth.kind === "pending" && roth.ask ? [roth.ask] : [];
  const pending = roth.kind === "pending" || invalidExceptionKeys.length > 0;
  if (rows.length === 0 && !pending) return { invalidExceptionKeys, missingKeys };
  // Code 5 is not code 1, so the Schedule 2 path without the form does not apply (::who-must-file::b01).
  const prohibited = earlyFacts.some(
    (fact, index) => isProhibitedTransaction(fact.distribution) && inIncome[index] > 0,
  );
  const needsForm =
    disaster.reduced ||
    prohibited ||
    rows.some((row) => row.exception || row.simpleIraFirstTwoYears);
  return { person: { ...blank, rows, pending, needsForm }, invalidExceptionKeys, missingKeys };
}

/*
 * Line 1 leaves out "qualified disaster recovery distributions"
 * (irs-5329-inst-2025::sec::line-1::b01) and the repaid part of a Form 8915-F
 * Part IV distribution (federal/8915-f/returnTotals.ts). Then the tax is not
 * owed "on the full amount shown on each Form 1099-R", so the form files
 * (::who-must-file::b01–b02). A Form 8915-F the engine does not figure leaves
 * the excluded part unknown, so line 1 is its gap.
 */
function disasterExclusions(
  inputs: ResolverInputs,
  earlyFacts: RetirementDistributionFact[],
  amounts: number[],
): { amounts: number[]; reduced: boolean } | string {
  const { exclusions, gap } = form8915FExclusionsOrGap(inputs);
  if (gap !== undefined && earlyFacts.length > 0) return `${DISASTER_GAP} ${gap}`;
  if (exclusions.size === 0) return { amounts, reduced: false };
  const less = earlyFacts.map((fact, index) =>
    Math.min(amounts[index], exclusions.get(fact.sourceFact.key) ?? 0),
  );
  return {
    amounts: amounts.map((amount, index) => atLeast(0, amount - less[index])),
    reduced: less.some((amount) => amount > 0),
  };
}

/* Every 1099-R fact on the return. */
export function retirementDistributionFacts(inputs: ResolverInputs): RetirementDistributionFact[] {
  return inputs.facts.flatMap((row) => {
    const fact = parseRetirementDistributionFact(row);
    return fact === null ? [] : [fact];
  });
}
