/*
 * The parts of Pub. 596 Worksheet 1 that come from Form 4797 and Form 4835
 * (irs-pub-596-2025::sec::capital-gain-net-income::b01, ::passive-activities::b01):
 * line 6, the section 1231 gain that line 7 takes off Form 1040 line 7a, and
 * the passive activities' amounts on Form 4797 line 10 and Schedule E line 40
 * that lines 11 and 12 add. "Form 4797 filers. If the amount on Form 1040 ...,
 * line 7a, includes an amount from Form 4797, you must use Worksheet 1"
 * (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b03).
 */

import type { BusinessFactValue } from "../../facts/index.js";
import { isUnsupported } from "../../lineAmount.js";
import { sum } from "../../money.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form4797FilingInfo } from "../4797/filingInfo.js";
import { unallowedOn } from "../4797/passiveLimit.js";
import { form4797Files, scheduleDGainFromForm4797 } from "../4797/receivers.js";
import type { Form4835FilingInfo } from "../4835/filingInfo.js";
import { isGap } from "../4835/lines.js";
import { form4797AmountsOf, type ActivitiesInfo } from "../8582/activities.js";
import { lossAllocation, type FieldReader } from "../8582/allocation.js";
import { form8582GapOf } from "../8582/formGaps.js";
import type { MagiGapInfo } from "../8582/magiGap.js";
import type { ScheduleCFilingInfo } from "../schedule-c/filingInfo.js";
import type { Worksheet1 } from "./credit.js";

/* The slots these parts read: Form 4797's figures, the passive activities, Schedule C's businesses and Form 4835's farms. */
export type OtherFormsInfo = ActivitiesInfo &
  MagiGapInfo &
  Pick<
    Form4797FilingInfo,
    | "mustFile"
    | "form4797"
    | "form4797Gap"
    | "form4797SummaryGap"
    | "form4797PassiveLimit"
    | "form4797Activities"
  > &
  Pick<ScheduleCFilingInfo, "businessKeys"> &
  // Schedule C's businesses (BusinessFactValue), typed as Form 1116's slot is.
  Pick<Form1116FilingInfo, "businesses"> &
  Pick<Form4835FilingInfo, "farmRentals" | "farmRentalInUse" | "farmRentalNet">;

/* An amount of the worksheet, or why it waits or is a gap. */
export type WorksheetPart =
  { kind: "amount"; amount: number } | Extract<Worksheet1, { kind: "waiting" | "unsupported" }>;

const WAITING: WorksheetPart = { kind: "waiting" };
const amount = (value: number): WorksheetPart => ({ kind: "amount", amount: value });
const gap = (reason: string): WorksheetPart => ({ kind: "unsupported", reason });

export const PASSIVE_BUSINESS_LOSS_GAP =
  "Pub. 596 Worksheet 1 line 12 takes a passive Schedule C business's Form 4797 loss as Form 8582 allows it, and the engine's Form 8582 does not take a Schedule C business.";

/*
 * Line 6: "Enter any gain from Form 4797, line 7. If the amount on that line is
 * a loss, enter -0-. (But, if you completed lines 8 and 9 of Form 4797, enter
 * the amount from line 9 instead.)" That is the gain Form 4797 sends to
 * Schedule D line 11 (4797/receivers.ts). 0 when Form 4797 does not file;
 * waiting while line 8's answer is missing.
 */
export function form4797Line6(info: OtherFormsInfo): WorksheetPart {
  if (!form4797Files(info)) return amount(0);
  const gain = scheduleDGainFromForm4797(info);
  if (isUnsupported(gain)) return gap(gain.reason);
  if (gain !== undefined) return amount(gain);
  return info.form4797?.waitsForLine8 === true ? WAITING : amount(0);
}

type Passivity = "passive" | "nonpassive" | "open";

/*
 * Whether an activity that sold property is passive: a Schedule E rental as
 * Form 8582 places it, a Schedule C business without material participation
 * (line G "No"). Any other activity is not passive.
 */
function passivityOf(info: OtherFormsInfo, key: string): Passivity {
  const rental = (info.rentalProperties ?? []).find((property) => property.factKey === key);
  if (rental) {
    if (rental.passive === undefined) return "open";
    return rental.passive ? "passive" : "nonpassive";
  }
  const index = (info.businessKeys ?? []).indexOf(key);
  if (index < 0) return "nonpassive";
  const business = info.businesses?.[index] as BusinessFactValue | undefined;
  const participated = business?.materiallyParticipated;
  if (participated === undefined) return "open";
  return participated ? "nonpassive" : "passive";
}

/* Form 4797 Part II's amount of one activity (line 10 and its Part III recapture): what Form 8582 reads. */
const partIIOf = (info: OtherFormsInfo, key: string): number =>
  form4797AmountsOf(info, key).find((entry) => entry.form === "form4797_part_ii")?.net ?? 0;

/*
 * A passive rental's Form 4797 loss as Form 8582 allows it: "Enter any allowed
 * losses for Form 4797 ... on the appropriate line" (4797/passiveLimit.ts). In
 * full when Form 4797 limits no loss.
 */
function allowedLoss(read: FieldReader, info: OtherFormsInfo, key: string, net: number) {
  const limit = info.form4797PassiveLimit;
  if (limit === undefined) return amount(net);
  if (limit.waits) return WAITING;
  const formGap = form8582GapOf(read, info, { readsLine6: true, allocates: true });
  if (formGap) return gap(`Form 8582: ${formGap.reason}`);
  const allocation = lossAllocation(read, info);
  if (allocation === undefined) return WAITING;
  return amount(net + (unallowedOn(allocation, key, "form4797_part_ii") ?? 0));
}

/*
 * Lines 11 and 12 from Form 4797: "an ordinary gain on Form 4797, line 10" or
 * "an ordinary loss on Form 4797, line 10" of a passive activity. Section 1231
 * amounts are left out: line 6 takes the gain off line 5.
 * DECISION (2026-12-02, by the author, schedule-eic-1): Pub. 596 lines 11 and
 * 12 name "an ordinary gain on Form 4797, line 10" as an example ("such as",
 * irs-pub-596-2025::sec::passive-activities::b01); section 32(i)(2)(E) counts
 * "the aggregate income from all passive activities" (usc-26-2025::sec::s32::i-2).
 * The engine follows the statute's reach: a passive activity's Part III
 * recapture (Form 4797 line 13), ordinary income from the same sale, counts
 * with its line 10 rows, because "such as" does not close the list.
 */
export function form4797Passive(read: FieldReader, info: OtherFormsInfo): WorksheetPart {
  const activities = info.form4797Activities;
  if (!form4797Files(info) || activities === undefined) return amount(0);
  const keys = activities.amounts.map((entry) => entry.key);
  const states = keys.map((key) => passivityOf(info, key));
  if (states.includes("open")) return WAITING;
  const passive = keys.filter((_, index) => states[index] === "passive");
  if (passive.length === 0) return amount(0);
  if (activities.totalGap !== undefined) return gap(`Form 4797: ${activities.totalGap}`);
  if (activities.waiting) return WAITING;
  const parts = passive.map((key): WorksheetPart => {
    const net = partIIOf(info, key);
    if (net >= 0) return amount(net);
    const rental = (info.rentalProperties ?? []).some((property) => property.factKey === key);
    return rental ? allowedLoss(read, info, key, net) : gap(PASSIVE_BUSINESS_LOSS_GAP);
  });
  return combined(parts);
}

/* The total of the parts; the first that waits or is a gap decides. */
export function combined(parts: WorksheetPart[]): WorksheetPart {
  const open = parts.find((part) => part.kind !== "amount");
  if (open) return open;
  return amount(sum(...parts.map((part) => (part.kind === "amount" ? part.amount : 0))));
}

/*
 * Lines 11 and 12 from Schedule E line 40: each passive farm rental's Form 4835
 * line 32 or 34c. "To find out if the income on line 26 or line 40 of Schedule
 * E is from a passive activity, see the Schedule E instructions" (::b02): a farm
 * rental is passive unless a real estate professional materially participated
 * (irs-4835-inst-2025::sec::line-34::b01). Waiting while that answer or a
 * farm's line 40 part is missing.
 */
export function farmRentalPassive(info: OtherFormsInfo): WorksheetPart {
  if (info.farmRentalInUse !== true) return amount(0);
  const farms = info.farmRentals;
  if (farms === undefined) {
    return isGap(info.farmRentalNet) ? gap(info.farmRentalNet.gap) : WAITING;
  }
  const parts = farms
    .filter((farm) => farm.nonpassive !== true)
    .map((farm): WorksheetPart => {
      if (isGap(farm.net)) return gap(farm.net.gap);
      if (farm.nonpassive === undefined || farm.net === undefined) return WAITING;
      return amount(farm.net);
    });
  return combined(parts);
}
