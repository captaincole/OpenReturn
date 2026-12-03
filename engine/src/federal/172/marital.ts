/*
 * NOLs when the spouses or their filing status change between the years
 * involved (irs-172-inst-2025::sec::change-in-marital-status,
 * ::change-in-filing-status). "If you and your spouse were not married to each
 * other in all years involved in figuring NOL carrybacks and carryovers, only
 * the spouse who had the loss can take the NOL deduction. If you file a joint
 * return, the NOL deduction is limited to the income of that spouse." A joint
 * NOL carried to a year of separate returns is split: "Figure each spouse's
 * NOL as if he or she filed a separate return", then the joint NOL is shared
 * in proportion. Both need each spouse's own income or NOL, which the engine
 * does not figure from a joint return, so each case is a gap with its reason.
 * A separate loss carried to a joint return of the same marriage is "a joint
 * carryback or carryover" and needs nothing more.
 */

import type { NolCarrybackYearValue } from "../../facts/index.js";
import type { FilingStatus } from "../../values.js";

export const MARITAL_CHANGE_GAP =
  "The spouses were not married to each other in every year involved in figuring the NOL: only the spouse who had the loss can deduct it, and on a joint return only up to that spouse's income (irs-172-inst-2025::sec::change-in-marital-status::b01); the engine does not split a joint return's income between the spouses.";
export const JOINT_TO_SEPARATE_GAP =
  "The 2025 joint farming loss is carried back to a year of separate returns: each spouse's share is the joint NOL times that spouse's separate NOL over both spouses' (irs-172-inst-2025::sec::change-in-filing-status::b02), carried to that spouse's own return; the engine does not figure each spouse's separate NOL.";
export const JOINT_CARRYBACK_GAP =
  "The carryback year's return was a joint return, and the 2025 return is not a return of the same marriage: the loss is carried back only to the part of the joint return's income that was related to the taxpayer's taxable income (irs-172-inst-2025::sec::change-in-marital-status::b01), which the engine does not split.";

const JOINT: FilingStatus = "married_filing_jointly";
const SEPARATE: FilingStatus = "married_filing_separately";

/* Why one carryback year's column cannot be figured, else undefined. */
export function carrybackYearGap(
  status: FilingStatus | undefined,
  marriedAllYears: boolean | undefined,
  year: NolCarrybackYearValue,
): string | undefined {
  if (status === JOINT) {
    if (marriedAllYears === false) return MARITAL_CHANGE_GAP;
    return year.filedJointly === false ? JOINT_TO_SEPARATE_GAP : undefined;
  }
  if (year.filedJointly !== true) return undefined;
  if (status === SEPARATE && marriedAllYears === true) return undefined;
  return status === SEPARATE ? MARITAL_CHANGE_GAP : JOINT_CARRYBACK_GAP;
}

/* The carryover deduction on a joint return of spouses not married to each other in every year. */
export function carryoverMaritalGap(
  status: FilingStatus | undefined,
  marriedAllYears: boolean | undefined,
): string | undefined {
  return status === JOINT && marriedAllYears === false ? MARITAL_CHANGE_GAP : undefined;
}

/*
 * Whether the answer is asked: on a joint return with a carryover or a
 * carryback, and on a separate return whose carryback year was joint (the
 * same marriage makes it a joint carryback).
 */
export function asksMarriedAllYears(
  status: FilingStatus | undefined,
  hasCarryovers: boolean,
  carryback: ReadonlyArray<NolCarrybackYearValue | undefined> | undefined,
): boolean {
  if (status === JOINT) return hasCarryovers || carryback !== undefined;
  if (status !== SEPARATE || carryback === undefined) return false;
  return carryback.some((year) => year?.filedJointly === true);
}
