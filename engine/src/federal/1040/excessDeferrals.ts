/*
 * Line 1h's excess elective deferrals (irs-1040-inst-2025::sec::line-1h::b01,
 * b02): "If the total amount you (or your spouse if filing jointly) deferred
 * for 2025 under all plans was more than $23,500 (excluding catch-up
 * contributions ...), include the excess on line 1h. This limit is generally
 * (a) $16,500 if you have only SIMPLE plans, and (b) $26,500 for section
 * 403(b) plans if you qualify for the 15-year rule". "A higher limit of $17,600
 * may apply to participants in certain SIMPLE plans. A higher limit may also
 * apply to participants in section 457(b) deferred compensation plans for the
 * 3 years before retirement age." The catch-up: $7,500 at 50 or older
 * ($3,500 for SIMPLE plans, $3,850 in certain SIMPLE plans), $11,250 at 60 to
 * 63 ($5,250 for SIMPLE plans). "Don't include the excess attributable to
 * [designated Roth] contributions on line 1h."
 *
 * Each person is figured alone, from the box 12 codes of their own W-2s. What
 * box 12 does not show is asked, and only when it changes the amount: the
 * birth date, the SIMPLE plan's higher limit, the 403(b) 15-year increase,
 * the 457(b) plan's 3-year limit, and the Roth part of an excess
 * (facts/kinds/electiveDeferrals.ts). A section 401(k)(11) plan's lower
 * catch-up is not told apart from a 401(k) plan's: both are code D.
 */

import {
  SPOUSE_KEYS,
  ageAtYearEnd,
  isW2FactKey,
  makeElectiveDeferralKey,
  type DeferralOwner,
  type ElectiveDeferralAnswer,
  type W2Box12Entry,
  type W2FactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { factsInCategory, num, text, w2Owner, type ResolverInputs } from "../../resolverInputs.js";

const TAX_YEAR = 2025;

/* 401(k) D, 403(b) E, SARSEP F, SIMPLE S; designated Roth 401(k) AA and 403(b) BB. */
const PLAN_PRE_TAX_CODES = ["D", "E", "F", "S"];
const PLAN_ROTH_CODES = ["AA", "BB"];
const SECTION_403B_CODES = ["E", "BB"];
const SIMPLE_CODE = "S";
/* Section 457(b): G, and designated Roth EE. Its limit is its own (excessDeferrals' DECISION). */
const SECTION_457B_PRE_TAX_CODES = ["G"];
const SECTION_457B_ROTH_CODES = ["EE"];

const LIMIT = 23_500;
const SIMPLE_LIMIT = 16_500;
const SIMPLE_HIGHER_LIMIT = 17_600;
const SECTION_403B_15_YEAR_MOST = 3_000;

export type DeferralStep = { kind: "amount"; amount: number } | { kind: "waits"; keys: string[] };

const amount = (value: number): DeferralStep => ({ kind: "amount", amount: value });
const waits = (...keys: string[]): DeferralStep => ({ kind: "waits", keys });

interface Deferrals {
  preTax: number;
  roth: number;
  codes: Set<string>;
}

function deferralsOf(entries: W2Box12Entry[], preTaxCodes: string[], rothCodes: string[]) {
  const codeOf = (entry: W2Box12Entry) => entry.code.trim().toUpperCase();
  const amountIn = (codes: string[]) =>
    sum(...entries.filter((entry) => codes.includes(codeOf(entry))).map((entry) => entry.amount));
  const inGroup = entries.filter((entry) => [...preTaxCodes, ...rothCodes].includes(codeOf(entry)));
  return {
    preTax: amountIn(preTaxCodes),
    roth: amountIn(rothCodes),
    codes: new Set(inGroup.map(codeOf)),
  };
}

type SimpleKind = "none" | "regular" | "higher";

/* The catch-up by age at the end of 2025 (line-1h::b02). */
function catchUp(age: number, simple: SimpleKind): number {
  if (age < 50) return 0;
  if (age >= 60 && age <= 63) return simple === "none" ? 11_250 : 5_250;
  if (simple === "none") return 7_500;
  return simple === "higher" ? 3_850 : 3_500;
}

interface Person {
  inputs: ResolverInputs;
  owner: DeferralOwner;
  age: number;
}

const keyOf = (person: Person, answer: ElectiveDeferralAnswer) =>
  makeElectiveDeferralKey(person.owner, answer);

const answerOf = (person: Person, answer: ElectiveDeferralAnswer) =>
  num(person.inputs, keyOf(person, answer));

/*
 * The excess less its designated Roth part. Only pre-tax deferrals: all of it;
 * only Roth: none; both: the stated Roth part, kept between what the Roth and
 * the pre-tax deferrals allow.
 */
function preTaxPart(
  person: Person,
  excess: number,
  deferrals: Deferrals,
  answer: ElectiveDeferralAnswer,
): DeferralStep {
  if (excess <= 0) return amount(0);
  if (deferrals.roth === 0) return amount(excess);
  if (deferrals.preTax === 0) return amount(0);
  const stated = answerOf(person, answer);
  if (stated === undefined) return waits(keyOf(person, answer));
  const rothPart = Math.min(Math.max(stated, excess - deferrals.preTax, 0), excess, deferrals.roth);
  return amount(excess - rothPart);
}

/* The 401(k), 403(b), SARSEP and SIMPLE deferrals against their one limit. */
function planLimit(person: Person, deferrals: Deferrals): DeferralStep {
  const total = deferrals.preTax + deferrals.roth;
  const simpleOnly = [...deferrals.codes].every((code) => code === SIMPLE_CODE);
  if (simpleOnly) {
    const regular = SIMPLE_LIMIT + catchUp(person.age, "regular");
    if (total <= regular) return amount(regular);
    const higher = person.inputs.factByKey.get(keyOf(person, "simple_higher_limit"));
    if (typeof higher !== "boolean") return waits(keyOf(person, "simple_higher_limit"));
    return amount(higher ? SIMPLE_HIGHER_LIMIT + catchUp(person.age, "higher") : regular);
  }
  const limit = LIMIT + catchUp(person.age, "none");
  if (total <= limit || !SECTION_403B_CODES.some((code) => deferrals.codes.has(code))) {
    return amount(limit);
  }
  const increase = answerOf(person, "section_403b_15_year_increase");
  if (increase === undefined) return waits(keyOf(person, "section_403b_15_year_increase"));
  return amount(limit + Math.min(atLeast(0, increase), SECTION_403B_15_YEAR_MOST));
}

function planExcess(person: Person, deferrals: Deferrals): DeferralStep {
  const limit = planLimit(person, deferrals);
  if (limit.kind === "waits") return limit;
  const excess = atLeast(0, deferrals.preTax + deferrals.roth - limit.amount);
  return preTaxPart(person, excess, deferrals, "excess_roth_part");
}

/*
 * DECISION (2026-12-02, by the author, 1040-2): section 457(b) deferrals have
 * a limit of their own. Pub. 525: "Amounts deferred under specific plan limits
 * are part of the overall limit on deferrals" (irs-pub-525-2025::sec::elective-deferrals::b02),
 * and the line 1h instructions count "all plans"; but Pub. 525's own 457 section gives
 * the 457 plan "the lesser of your includible compensation or $23,500"
 * (::b05), and 26 CFR 1.457-4(e) Example 3 leaves 403(b) deferrals out of the
 * 457 limit (cfr-26-2025::sec::s1.457-4::e-5-ex3). The excess over it is
 * income for the year deferred (cfr-26-2025::sec::s1.457-4::e-1), on line 1h.
 */
function section457Excess(person: Person, deferrals: Deferrals): DeferralStep {
  const total = deferrals.preTax + deferrals.roth;
  const standard = LIMIT + catchUp(person.age, "none");
  if (total <= standard) return amount(0);
  const special = answerOf(person, "section_457b_special_limit");
  if (special === undefined) return waits(keyOf(person, "section_457b_special_limit"));
  const excess = atLeast(0, total - Math.max(standard, special));
  return preTaxPart(person, excess, deferrals, "section_457b_excess_roth_part");
}

function bothSteps(first: DeferralStep, second: DeferralStep): DeferralStep {
  if (first.kind === "waits" || second.kind === "waits") {
    const keys = [first, second].flatMap((step) => (step.kind === "waits" ? step.keys : []));
    return waits(...keys);
  }
  return amount(first.amount + second.amount);
}

/* One person's line 1h excess from their W-2s' box 12; unplaced W-2s of a joint return wait. */
function personExcess(inputs: ResolverInputs, owner: DeferralOwner): DeferralStep {
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => ({ key: row.key, w2: row.value as W2FactValue }));
  const ownerOf = (w2: W2FactValue) => w2Owner(inputs, w2);
  const own = w2s.filter(({ w2 }) => (ownerOf(w2) ?? owner) === owner);
  const entries = own.flatMap(({ w2 }) => w2.box12 ?? []);
  const plan = deferralsOf(entries, PLAN_PRE_TAX_CODES, PLAN_ROTH_CODES);
  const section457 = deferralsOf(entries, SECTION_457B_PRE_TAX_CODES, SECTION_457B_ROTH_CODES);
  const planFloor = [...plan.codes].every((code) => code === SIMPLE_CODE) ? SIMPLE_LIMIT : LIMIT;
  // Under every limit, whatever the age and answers: nothing to ask.
  if (plan.preTax + plan.roth <= planFloor && section457.preTax + section457.roth <= LIMIT) {
    return amount(0);
  }
  const unplaced = own.filter(({ w2 }) => ownerOf(w2) === undefined).map(({ key }) => key);
  if (unplaced.length > 0) return waits(...unplaced);
  const dobKey = owner === "taxpayer" ? "identity.dob" : SPOUSE_KEYS.dob;
  const age = ageAtYearEnd(text(inputs, dobKey), TAX_YEAR);
  if (age === undefined) return waits(dobKey);
  const person = { inputs, owner, age };
  return bothSteps(planExcess(person, plan), section457Excess(person, section457));
}

/* Line 1h's excess deferrals, the taxpayer's and on a joint return the spouse's. */
export function excessDeferrals(inputs: ResolverInputs): DeferralStep {
  const joint =
    inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_jointly";
  const taxpayer = personExcess(inputs, "taxpayer");
  return joint ? bothSteps(taxpayer, personExcess(inputs, "spouse")) : taxpayer;
}
