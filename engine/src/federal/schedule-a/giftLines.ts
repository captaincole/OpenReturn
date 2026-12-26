/*
 * Lines 11 to 14, gifts to charity. "Only enter on line 11 the deductible
 * value of gifts you made in cash or by check" (irs-1040sa-inst-2025::sec::line-11::b01):
 * above 20% of AGI the lines take what Pub. 526 Worksheet 2 allows
 * (giftLimits.ts). The amount over the limits carries to 2026; no line of the
 * 2025 return prints it.
 */

import type { FormAccessor, FormSpec } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { describeItem, entityTitle } from "../passThrough/items.js";
import { receivedAmounts, withReceived } from "../passThrough/receipts.js";
import type { ScheduleAFilingInfo } from "./filingInfo.js";
import { pub526Worksheet2, underEveryLimit, type GiftsByLimit } from "./giftLimits.js";
import type { ScheduleA } from "./types.js";

type Bindings = FormSpec<ScheduleA, ScheduleAFilingInfo>["bindings"];
type Form = FormAccessor<ScheduleA>;

const FARMER_CONSERVATION_GAP =
  "A qualified conservation contribution on a return with Schedule F, above 20% of AGI: a qualified farmer or rancher's limit is 100% of AGI (irs-pub-526-2025::sec::types-of-qualified-organizations-2::b04), and the engine does not test whether farming is more than half of gross income.";

/*
 * MANUAL EDIT: line 11 adds a K-1's cash contributions to 60% organizations
 * (box 12 code A, irs-1120sk1-inst-2025::sec::box-12-other-deductions::b06)
 * that the basis limit allows. Any other K-1 contribution (30% cash, noncash,
 * capital gain property) has its own limit and line, not modeled: a gap. With
 * no K-1 contribution the line is the stated cash gifts. Before the limits by
 * percentage of AGI.
 */
function cashBeforeLimits(info: ScheduleAFilingInfo): number | Unsupported | undefined {
  const receipt = info.passThroughCharitable;
  const other = receivedAmounts(receipt).filter(({ item }) => item.detail !== "cash_60");
  if (other.length > 0) {
    const named = other.map(({ entity, item }) => `${entityTitle(entity)}: ${describeItem(item)}`);
    return unsupported(
      `${named.join("; ")}: a K-1 contribution other than cash to a 60% organization is not modeled on Schedule A.`,
    );
  }
  // Subtract the unrounded stated gifts from this amount to find the K-1 cash.
  return withReceived(info.giftsCashCheck, receipt);
}

interface GiftLines {
  line11: number | undefined;
  line12: number | undefined;
  line13: number | undefined;
}

/* The stated gifts by worksheet line, with the K-1 cash gifts (all to 60% organizations) on line 10. */
function withPassThroughCash(gifts: GiftsByLimit, cash: number, info: ScheduleAFilingInfo) {
  const passThroughCash = cash - (info.giftsCashCheck ?? 0);
  return { ...gifts, cashFifty: gifts.cashFifty + passThroughCash };
}

/*
 * The gifts by worksheet line that the limits apply to, and AGI; null when no
 * limit applies (no gift, or 20% of AGI or less); a gap; undefined while an
 * answer or AGI waits. Schedule CA (540) line 12 runs California's worksheet
 * on the same gifts (state/ca/schedule-ca/californiaGiftLimits.ts).
 */
export function giftsUnderLimits(
  form: Form,
  info: ScheduleAFilingInfo,
): { gifts: GiftsByLimit; agi: number } | null | Unsupported | undefined {
  if (info.giftsCarryoverGap) return unsupported(info.giftsCarryoverGap);
  if (info.giftsCarryoverWaits) return undefined;
  const cash = cashBeforeLimits(info);
  if (isUnsupported(cash)) return cash;
  const total = sum(cash, info.giftsOtherThanCash, info.giftsCarryover);
  if (total <= 0) return null;
  const agi = form["form-1040.line.11b"];
  if (typeof agi !== "number") return undefined;
  if (underEveryLimit(total, agi)) return null;
  const limits = info.giftLimits;
  if (limits?.gap) return unsupported(limits.gap);
  if (!limits?.gifts) return undefined;
  if (limits.gifts.conservation > 0 && info.mustFile?.["schedule-f"]?.value === true) {
    return unsupported(FARMER_CONSERVATION_GAP);
  }
  return { gifts: withPassThroughCash(limits.gifts, cash ?? 0, info), agi };
}

/* Lines 11 to 13 after the limits; undefined while an answer or AGI waits. */
export function giftLines(
  form: Form,
  info: ScheduleAFilingInfo,
): GiftLines | Unsupported | undefined {
  const limited = giftsUnderLimits(form, info);
  if (limited === undefined || isUnsupported(limited)) return limited;
  const cash = cashBeforeLimits(info) as number | undefined;
  const asStated = {
    line11: roundDollars(cash),
    line12: roundDollars(info.giftsOtherThanCash),
    line13: roundDollars(info.giftsCarryover),
  };
  if (limited === null) return asStated;
  const allowed = pub526Worksheet2(limited.gifts, limited.agi);
  return {
    line11: cash === undefined ? undefined : roundDollars(allowed.cash),
    line12: asStated.line12 === undefined ? undefined : roundDollars(allowed.noncash),
    line13: asStated.line13,
  };
}

/* One line of the three: the gap, a blank while it waits, or the amount. */
const lineOf =
  (key: keyof GiftLines) =>
  (form: Form, info: ScheduleAFilingInfo): number | Unsupported | undefined => {
    const lines = giftLines(form, info);
    if (lines === undefined || isUnsupported(lines)) return lines;
    return lines[key];
  };

/* Why the gifts cannot be figured, for line 17: a line 14 gap would otherwise count as 0. */
export function giftGap(form: Form, info: ScheduleAFilingInfo): Unsupported | undefined {
  const lines = giftLines(form, info);
  return isUnsupported(lines) ? lines : undefined;
}

export const giftBindings: Bindings = {
  "0.line.11_gifts_cash_check": lineOf("line11"),
  "0.line.12_gifts_other_than_cash": lineOf("line12"),
  "0.line.13_gifts_carryover": lineOf("line13"),
  "0.line.14_total_gifts": (form, info) => {
    const lines = giftLines(form, info);
    if (lines === undefined || isUnsupported(lines)) return lines;
    const { line11, line12, line13 } = lines;
    if (line11 === undefined && line12 === undefined && line13 === undefined) return undefined;
    return sum(line11, line12, line13);
  },
};
