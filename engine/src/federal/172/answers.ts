/*
 * The answers Form 172 asks: Part II's (the farming loss carryback waiver and
 * each carryback year's return amounts), only when a farm loss can make an
 * NOL, and whether the spouses were married to each other in every year
 * involved (marital.ts).
 */

import { NOL_KEYS, type NolCarrybackYearValue } from "../../facts/index.js";
import type { FilingStatus } from "../../values.js";
import { asksMarriedAllYears } from "./marital.js";

export type CarrybackYears = Array<[string, NolCarrybackYearValue | undefined]>;

/*
 * A carryback year holds every amount its lines need: whether it was a joint
 * return, line 6 when line 3 or 4 holds an amount, line 11 when the year
 * itemized and line 3, 4 or 5 does, and line 26's cash gifts when line 25
 * does and no other gifts are stated.
 */
export function carrybackYearComplete(year: NolCarrybackYearValue | undefined): boolean {
  if (year === undefined || year.filedJointly === undefined) return false;
  const refigures = (year.netCapitalLossDeduction ?? 0) > 0 || (year.section1202Exclusion ?? 0) > 0;
  if (refigures && year.agiAdjustment === undefined) return false;
  const adjusts = year.itemized && (refigures || (year.qbiDeduction ?? 0) > 0);
  if (!adjusts) return true;
  if (year.agi === undefined) return false;
  const gifts = (year.charitableContributions ?? 0) > 0 && year.otherGifts !== true;
  return !gifts || year.cashGiftsTo60PercentOrganizations !== undefined;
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
