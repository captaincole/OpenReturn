/*
 * The answers Form 172 asks: Part II's (the farming loss carryback waiver and
 * each carryback year's return amounts), only when a farm loss can make an
 * NOL, and whether the spouses were married to each other in every year
 * involved (marital.ts).
 */

import {
  getNolCarryoverRows,
  getNolSpousesMarriedAllYears,
  NOL_KEYS,
  type NolCarrybackYearValue,
} from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import type { FilingStatus } from "../../values.js";
import { carryoverTotals } from "./carryforward.js";
import { asksMarriedAllYears } from "./marital.js";

export type CarrybackYears = Array<[string, NolCarrybackYearValue | undefined]>;

/*
 * Line 26's answers (partII.ts, refiguredGifts): the cash gifts when line 25
 * holds an amount or AGI allowed none, and, with an NOL carryback on line 23
 * and no line 6 amount, whether the year had an item figured from AGI.
 */
function giftAnswersComplete(year: NolCarrybackYearValue, agi: number): boolean {
  const gifts = ((year.charitableContributions ?? 0) > 0 || agi <= 0) && year.otherGifts !== true;
  if (!gifts) return true;
  if (year.cashGiftsTo60PercentOrganizations === undefined) return false;
  const carryback = (year.nolCarrybackDeducted ?? 0) > 0 && (year.agiAdjustment ?? 0) === 0;
  return !carryback || year.agiItems !== undefined;
}

/*
 * A carryback year holds every amount its lines need: whether it was a joint
 * return, line 6 when line 3 or 4 holds an amount, line 11 when the year
 * itemized and line 3, 4 or 5 does, and line 26's answers.
 */
export function carrybackYearComplete(year: NolCarrybackYearValue | undefined): boolean {
  if (year === undefined || year.filedJointly === undefined) return false;
  const refigures = (year.netCapitalLossDeduction ?? 0) > 0 || (year.section1202Exclusion ?? 0) > 0;
  if (refigures && year.agiAdjustment === undefined) return false;
  const adjusts = year.itemized && (refigures || (year.qbiDeduction ?? 0) > 0);
  if (!adjusts) return true;
  if (year.agi === undefined) return false;
  return giftAnswersComplete(year, year.agi);
}

/* Part II's answers: the waiver, then, without it, each carryback year's return amounts until complete. */
function partIIAnswers(waives: boolean | undefined, years: CarrybackYears): string[] {
  if (waives === undefined) return [NOL_KEYS.waiveFarmingCarryback];
  if (waives) return [];
  return years.filter(([, value]) => !carrybackYearComplete(value)).map(([key]) => key);
}

export interface AskedAnswers {
  /* Part II can carry a farming loss back (a farm loss, and the wages do not rule an NOL out). */
  asksPartII: boolean;
  waives: boolean | undefined;
  years: CarrybackYears;
  status: FilingStatus | undefined;
  hasCarryovers: boolean;
  marriedAllYears: boolean | undefined;
}

/* Every answer Form 172 still needs. */
export function form172MissingInputs(asked: AskedAnswers): string[] {
  const partII = asked.asksPartII ? partIIAnswers(asked.waives, asked.years) : [];
  const carryback =
    asked.asksPartII && asked.waives === false ? asked.years.map(([, year]) => year) : undefined;
  const marital =
    asked.marriedAllYears === undefined &&
    asksMarriedAllYears(asked.status, asked.hasCarryovers, carryback);
  return [...partII, ...(marital ? [NOL_KEYS.spousesMarriedAllYears] : [])];
}

/*
 * Schedule 1 must ask even when no 2025 loss files a Form 172. A malformed
 * answer needs the years and amounts again, not just a gap on line 8a.
 */
export function carryoverQuestions(inputs: ResolverInputs): string[] {
  const rows = getNolCarryoverRows(inputs.facts);
  if (rows === undefined) return [];
  if (rows === null) return [NOL_KEYS.carryovers];
  const totals = carryoverTotals(rows);
  if (typeof totals === "string") return [NOL_KEYS.carryovers];
  const hasLoss = totals.before2018 > 0 || totals.from2018 > 0;
  return asksMarriedAllYears(filingStatusOf(inputs), hasLoss, undefined) &&
    getNolSpousesMarriedAllYears(inputs.facts) === undefined
    ? [NOL_KEYS.spousesMarriedAllYears]
    : [];
}
