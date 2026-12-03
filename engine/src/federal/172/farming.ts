/*
 * The farming loss Part II carries back: "the smaller of: The amount that would
 * be the NOL for the tax year if only income and deductions from farming
 * businesses (as defined in section 263A(e)(4)) were taken into account, or
 * The NOL for the tax year" (irs-172-inst-2025::sec::when-to-use-an-nol::b01,
 * ::b02). With only the farms' items, that NOL is the net Schedule F loss on
 * Schedule 1 line 6 less the deductions of the farms themselves: the
 * self-employed health insurance of a plan established under a farm
 * (Schedule 1 line 17, Form 7206) and the farms' part of the deductible part
 * of self-employment tax (Schedule 1 line 15), each a business deduction
 * (::line-6-nonbusiness-deductions::b02). The farms' part of line 15 is their
 * share of their owner's Schedule SE line 13 by gross income, as the engine
 * shares it for QBI (schedule-se/activityShares.ts; QUESTIONS.md).
 */

import { isUnsupported } from "../../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { healthDeductionOfBusiness, type Form7206ResultInfo } from "../7206/results.js";
import { filersOf, lineOfPerson } from "../schedule-se/copies.js";
import type { ScheduleSEFilingInfo, SelfEmployedPerson } from "../schedule-se/filingInfo.js";
import type { Form172FilingInfo } from "./filingInfo.js";

export type FarmingInfo = Form172FilingInfo &
  Form7206ResultInfo &
  Pick<ScheduleSEFilingInfo, "scheduleSEPeople" | "scheduleSECopyIndex">;
type Read = Record<string, unknown>;
type Result = number | Unsupported | undefined;

/* Schedule 1 line 17's part from plans established under a farm; undefined while one waits or is a gap. */
function farmHealthInsurance(form: Read, info: FarmingInfo): number | undefined {
  const farms = (info.form7206Plans ?? [])
    .filter((plan) => plan.kind === "schedule_f")
    .map((plan) => plan.businessKey);
  const amounts = [...new Set(farms)].map((key) => healthDeductionOfBusiness(key, form, info));
  if (amounts.some((amount) => amount === undefined)) return undefined;
  return sum(...amounts);
}

/* One person's farms' part of their Schedule SE line 13. */
function farmSelfEmploymentPart(
  form: Read,
  info: FarmingInfo,
  person: SelfEmployedPerson,
  farmKeys: ReadonlySet<string>,
): Result {
  const shares = person.activityShares.filter((share) => farmKeys.has(share.key));
  if (shares.length === 0) return 0;
  const gap = shares.find((share) => share.gap !== undefined)?.gap;
  if (gap !== undefined) return unsupported(gap);
  if (shares.some((share) => share.share === undefined)) return undefined;
  const line13 = lineOfPerson(form, info, person.owner, "0.line.13");
  if (line13 === undefined || isUnsupported(line13)) return line13;
  return line13 * sum(...shares.map((share) => share.share));
}

/* Schedule 1 line 15's part from the farms; 0 with no Schedule SE. */
function farmSelfEmploymentTax(form: Read, info: FarmingInfo): Result {
  const farmKeys = new Set(info.form172?.farmKeys ?? []);
  const parts = filersOf(info).map((person) =>
    farmSelfEmploymentPart(form, info, person, farmKeys),
  );
  const gap = parts.find(isUnsupported);
  if (gap !== undefined) return gap;
  if (parts.some((part) => part === undefined)) return undefined;
  return sum(...parts);
}

/* The farming loss, positive; undefined while a line it reads waits. */
export function farmingLossOf(form: Read, info: FarmingInfo, nol: number): Result {
  const line6 = numberOrBlank(form["schedule-1.0.line.6"]);
  const insurance = farmHealthInsurance(form, info);
  const selfEmployment = farmSelfEmploymentTax(form, info);
  if (isUnsupported(selfEmployment)) return selfEmployment;
  if (line6 === undefined || insurance === undefined || selfEmployment === undefined) {
    return undefined;
  }
  const farmsOnly = roundDollars(line6 - insurance - selfEmployment);
  return Math.min(atLeast(0, -farmsOnly), nol);
}
