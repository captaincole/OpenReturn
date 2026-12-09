/*
 * Part III, lines 17 through 20: the question of line 17, the two worksheets
 * of lines 18 and 19, and the choice of tax worksheet on line 20. Lines 18 and
 * 19 are figured only on a Yes to line 17 ("No. Skip lines 18 through 21";
 * irs-1040sd-face-2025::sec::face-part-iii).
 */

import type { FormAccessor } from "../../defineForm.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form4797Files, scheduleDLine19FromForm4797 } from "../4797/receivers.js";
import { destinationTotal } from "../6252/totals.js";
import { receivedAmounts, type Receipt } from "../passThrough/receipts.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";
import { linesOneThroughFour, rate28GainWorksheet, type Rate28GainLines } from "./rate28Gain.js";
import { homeDepreciationGap } from "./saleDocuments.js";
import type { ScheduleD } from "./types.js";

type Form = FormAccessor<ScheduleD>;

/* What a worksheet line holds: an amount, nothing to enter, an answer it waits for, or a gap. */
export type WorksheetState =
  | { kind: "amount"; value: number }
  | { kind: "none" }
  | { kind: "waits" }
  | { kind: "gap"; gap: Unsupported };

const NONE: WorksheetState = { kind: "none" };
const WAITS: WorksheetState = { kind: "waits" };

/* The line as a binding returns it. */
export function lineOf(state: WorksheetState): number | Unsupported | undefined {
  if (state.kind === "amount") return state.value;
  return state.kind === "gap" ? state.gap : undefined;
}

/*
 * Line 17: "Are lines 15 and 16 both gains?" It is answered only when line 16
 * is a gain: "If line 16 is a loss, skip lines 17 through 20 ... If line 16 is
 * zero, skip lines 17 through 21" (irs-1040sd-face-2025::sec::face-part-iii).
 */
export function bothGains(form: Form): boolean | undefined {
  const l15 = form["0.line.15_net_long_term_gain_loss"];
  const l16 = form["1.line.16_combined_gain_loss"];
  if (typeof l15 !== "number" || typeof l16 !== "number" || l16 <= 0) return undefined;
  return l15 > 0;
}

/* A K-1 receipt's total, or the state that holds the line. */
function k1Total(receipt: Receipt | undefined, pick: (form: string) => boolean = () => true) {
  if (receipt?.kind === "unsupported") return { state: gapState(receipt.reason) };
  if (receipt?.kind === "waiting") return { state: WAITS };
  const amounts = receivedAmounts(receipt).filter(({ entity }) => pick(entity.form));
  return { amount: sum(...amounts.map(({ item }) => item.amount)) };
}

const gapState = (reason: string): WorksheetState => ({ kind: "gap", gap: unsupported(reason) });

/* The return's (loss) on line 7 and its line 14 carryover, as positive amounts. */
function lossesOf(form: Form) {
  const line7 = numberOrBlank(form["0.line.7_net_short_term_gain_loss"]) ?? 0;
  return {
    shortTermLoss: atLeast(0, -line7),
    longTermCarryover: numberOrBlank(form["0.line.14_long_term_loss_carryover"]) ?? 0,
  };
}

/*
 * DECISION (2026-11-29, by the author, schedule-d-2): the 28% Rate Gain
 * Worksheet is completed whenever any of its lines 1 through 4 has an amount,
 * a Form 1099-DIV box 2d or a K-1 collectibles gain alone included. Text A:
 * "complete the 28% Rate Gain Worksheet in these instructions if either of the
 * following applies", a section 1202 exclusion or a collectibles gain "in Part
 * II of Form 8949" (irs-1040sd-inst-2025::sec::line-18::b01). Text B: "If there
 * is an amount in box 2d, include that amount on line 4 of the 28% Rate Gain
 * Worksheet" (irs-1040sd-inst-2025::sec::capital-gain-distributions::b01), and
 * "Report collectibles gain or loss on line 4 of the 28% Rate Gain Worksheet"
 * (irs-1065k1-inst-2025::sec::box-9b-collectibles-28-gain-loss::b01). The
 * engine follows the worksheet's own lines: line 4 names those amounts, so a
 * return with one of them completes it.
 */
export function rate28Lines(
  form: Form,
  info: ScheduleDFilingInfo,
): { state: WorksheetState; lines?: Rate28GainLines } {
  if (bothGains(form) !== true) return { state: NONE };
  const k1 = k1Total(info.passThrough28RateGain);
  if (k1.state) return { state: k1.state };
  const sales = info.salesRate28;
  if (sales?.gap !== undefined) return { state: gapState(sales.gap) };
  if (sales?.waits === true) return { state: WAITS };
  const reported = sum(info.dividendCollectiblesGain, k1.amount, qefCategory(info, "rate28"));
  const otherForms = sum(
    info.collectiblesGainOtherForms,
    form6781Collectibles(info),
    form4684Collectibles(info),
  );
  // Form 8997's code D rows are Form 8949 Part II collectibles items too (8997/resolveInfo.ts).
  const qofCollectibles = info.qofCollectiblesGain;
  const fromForm8949 = sales?.present === true || qofCollectibles !== undefined;
  if (!fromForm8949 && reported === 0 && otherForms === 0) return { state: NONE };
  const lines = rate28GainWorksheet({
    form8949Collectibles: sum(sales?.collectibles, qofCollectibles),
    section1202Exclusion: sales?.section1202 ?? 0,
    otherFormsCollectibles: roundDollars(otherForms),
    reportedCollectibles: roundDollars(reported),
    longTermLossCarryover: lossesOf(form).longTermCarryover,
    scheduleDLine7Loss: lossesOf(form).shortTermLoss,
  });
  // Line 7: "If more than zero, also enter this amount on Schedule D, line 18."
  return { state: lines.line7 > 0 ? { kind: "amount", value: lines.line7 } : NONE, lines };
}

/*
 * Line 3 takes "the total of all collectibles gain or (loss) from Form 4684,
 * line 4 (but only if Form 4684, line 15, is more than zero); Form 6252; Form
 * 6781, Part II; and Form 8824" (irs-1040sd-inst-2025::sec::line-18::b02).
 * Forms 6781 and 4684 figure their parts (6781/plan.ts, 4684/capitalGains.ts:
 * only with a net gain, so only when line 15 is more than zero); Forms 6252
 * and 8824 are a stated answer (facts/kinds/collectiblesGain.ts).
 */
function form6781Collectibles(info: ScheduleDFilingInfo): number | undefined {
  return info.mustFile?.["form-6781"]?.value === true
    ? info.form6781?.partIICollectibles
    : undefined;
}

function form4684Collectibles(info: ScheduleDFilingInfo): number | undefined {
  return info.mustFile?.["form-4684"]?.value === true
    ? info.form4684CapitalGains?.collectibles
    : undefined;
}

/*
 * DECISION (2026-12-03, by the author, 8621-1): a QEF's net capital gain in a
 * section 1(h) category (Form 8621 line 7c) goes on line 4 of the 28% Rate
 * Gain Worksheet and line 11 of the Unrecaptured Section 1250 Gain
 * Worksheet. Text A: "Portions of the net capital gain may have to be
 * reported on different lines of Schedule D, depending upon the information
 * provided by the QEF concerning the section 1(h) categories"
 * (irs-8621-inst-2025::sec::line-7c::b01). Text B: those worksheet lines list
 * "Form 1099-DIV, box 2d; Form 2439, box 1d; and Schedule K-1"
 * (irs-1040sd-inst-2025::sec::line-18::b02) and name no Form 8621. The engine
 * follows text A on the lines for a gain a fund reports: section 1(h)(10)(G)
 * makes a QEF a pass-thru entity. A fund's gap is on Schedule D line 11 already.
 */
function qefCategory(info: ScheduleDFilingInfo, category: "rate28" | "unrecaptured1250") {
  const totals = info.form8621Totals;
  if (totals === undefined || totals.gap !== undefined) return 0;
  return category === "rate28"
    ? totals.amounts.capitalGainRate28
    : totals.amounts.capitalGainUnrecaptured1250;
}

const isTrustK1 = (form: string) => form === "1041";

/* Line 19's gaps and waits from the sources the worksheet reads, before it is figured. */
function line19Hold(form: Form, info: ScheduleDFilingInfo): WorksheetState | undefined {
  const rate28 = rate28Lines(form, info).state;
  if (rate28.kind === "gap" || rate28.kind === "waits") return rate28;
  const k1 = k1Total(info.passThroughUnrecaptured1250Gain);
  if (k1.state) return k1.state;
  // MANUAL EDIT: a Form 8824 section 1231 gain from depreciated section 1250 property (8824/exchange.ts).
  const exchangeGap = info.form8824Totals?.scheduleD.unrecapturedGap;
  if (exchangeGap) return gapState(exchangeGap);
  const homeGap = homeDepreciationGap(info.scheduleDSaleDocuments);
  if (homeGap) return gapState(homeGap);
  if (form4797Files(info) && info.form4797?.waitsForLine8) return WAITS;
  return undefined;
}

/*
 * Line 19: the Unrecaptured Section 1250 Gain Worksheet, on a Yes to line 17
 * (irs-1040sd-inst-2025::sec::line-19::b01). Line 5 takes a partnership's or an
 * S corporation's K-1, line 11 an estate's or a trust's K-1 and Form 1099-DIV
 * box 2b, lines 4 and 12 Form 6252's section 1250 property, and line 14 the
 * 28% Rate Gain Worksheet's lines 1 through 4
 * (irs-1040sd-inst-2025::sec::unrecaptured-section-1250-gain-worksheet-line-19::b01–b04).
 */
export function line19State(form: Form, info: ScheduleDFilingInfo): WorksheetState {
  if (bothGains(form) !== true) return NONE;
  const hold = line19Hold(form, info);
  if (hold) return hold;
  const rate28 = rate28Lines(form, info).lines;
  const totals = info.form6252Totals;
  const worksheet = [totals?.worksheetLine4, totals?.worksheetLine12];
  const installmentGap = worksheet.find((line) => line?.gap !== undefined)?.gap;
  const unrecaptured = info.passThroughUnrecaptured1250Gain;
  const amount = scheduleDLine19FromForm4797(info, {
    scheduleDLine7: numberOrBlank(form["0.line.7_net_short_term_gain_loss"]),
    scheduleDLine14: numberOrBlank(form["0.line.14_long_term_loss_carryover"]),
    dividendUnrecaptured1250: sum(
      info.dividendUnrecaptured1250Gain,
      qefCategory(info, "unrecaptured1250"),
    ),
    otherSourceGap:
      installmentGap === undefined ? undefined : unsupported(`Form 6252: ${installmentGap}`),
    installmentSales: destinationTotal(totals?.worksheetLine4),
    installmentNotInPartI: destinationTotal(totals?.worksheetLine12),
    installmentWaits: worksheet.some((line) => line?.waits === true),
    partnershipOrSCorporation: roundDollars(
      k1Total(unrecaptured, (k1Form) => !isTrustK1(k1Form)).amount ?? 0,
    ),
    estateOrTrust: k1Total(unrecaptured, isTrustK1).amount,
    rate28Gain: rate28 === undefined ? 0 : linesOneThroughFour(rate28),
  });
  if (typeof amount === "object") return { kind: "gap", gap: amount };
  if (amount === undefined) return worksheet.some((line) => line?.waits === true) ? WAITS : NONE;
  return { kind: "amount", value: amount };
}

/*
 * Line 20: "Are lines 18 and 19 both zero or blank and you are not filing Form
 * 4952?" (irs-1040sd-face-2025::sec::face-part-iii). Asked on a Yes to line
 * 17; unanswered while line 18 or 19 waits or is a gap. MANUAL EDIT: the 1040
 * line 16 worksheet already takes Form 4952 line 4g, so the Form 4952 part of
 * the answer changes no tax figure.
 */
export function line20Answer(
  form: Form,
  info: ScheduleDFilingInfo,
): boolean | Unsupported | undefined {
  if (bothGains(form) !== true) return undefined;
  const states = [rate28Lines(form, info).state, line19State(form, info)];
  const gap = states.find((state) => state.kind === "gap");
  if (gap?.kind === "gap") return gap.gap;
  if (states.some((state) => state.kind === "waits")) return undefined;
  const filesForm4952 = info.mustFile?.["form-4952"]?.value === true;
  return states.every((state) => state.kind === "none") && !filesForm4952;
}
