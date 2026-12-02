/*
 * Lines 4 and 11: the gains and losses that other forms send to Schedule D.
 * Line 4: "Short-term gain from Form 6252 and short-term gain or (loss) from
 * Forms 4684, 6781, and 8824"; line 11: "Gain from Form 4797, Part I;
 * long-term gain from Forms 2439 and 6252; and long-term gain or (loss) from
 * Forms 4684, 6781, and 8824" (irs-1040sd-face-2025::sec::face-part-i,
 * face-part-ii). A line with no form that sends it an amount is blank. Form
 * 2439 has no fact in the engine (QUESTIONS.md, "Proposals for a discussion").
 */

import type { FormAccessor } from "../../defineForm.js";
import { sumOfSentParts, type LineAmount, type PartAmount } from "../../lineAmount.js";
import { numberOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import { form4797Files, scheduleDGainFromForm4797 } from "../4797/receivers.js";
import { destinationTotal, type Destination } from "../6252/totals.js";
import { scheduleDReceipt } from "../8824/receivers.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";
import type { ScheduleD } from "./types.js";

type Form = FormAccessor<ScheduleD>;

/*
 * Each part below answers "what does this form add to the line?": "none"
 * when it sends the line nothing, a gap, blank (undefined) while it waits,
 * or its amount. A line adds its parts with sumOfSentParts: the first gap
 * in the order named, blank when a part waits, blank when no part sends.
 */

/*
 * MANUAL EDIT: lines 4 and 11 take Form 6781's line 8 − 11a + 13a and line 9 −
 * 11b + 13b (irs-6781-form-2025::sec::line-8::b01, line-9::b01,
 * line-11a::b01, line-11b::b01, line-13a::b01, line-13b::b01; 6781/plan.ts; no
 * QOF deferral is modeled), each a gap when the form has one.
 */
function form6781Part(
  info: ScheduleDFilingInfo,
  line: "scheduleDLine4" | "scheduleDLine11",
): PartAmount {
  if (info.mustFile?.["form-6781"]?.value !== true) return "none";
  return info.form6781?.[line];
}

/*
 * Form 4684 sends Schedule D an amount only with a net gain: "If line 13 is
 * more than line 14, you have a net gain ... include the net short-term gain or
 * (loss) on Schedule D (Form 1040), line 4 ... the net long-term gain or (loss)
 * on Schedule D (Form 1040), line 11" (irs-4684-inst-2025::sec::line-15::b01).
 * The split by holding period is not modeled, so a net gain holds both lines.
 */
const FORM_4684_GAP =
  "Form 4684 has a net gain (line 13 more than line 14): its short-term and long-term parts go on Schedule D lines 4 and 11 by each property's holding period, which the engine does not split (schedule-d/QUESTIONS.md).";

function form4684Part(form: Form, info: ScheduleDFilingInfo): PartAmount {
  if (info.mustFile?.["form-4684"]?.value !== true) return "none";
  const gains = form["form-4684.0.line.13_total_gains"];
  if (typeof gains !== "number") return "none";
  const losses = numberOrBlank(form["form-4684.0.line.14_total_losses"]) ?? 0;
  return gains > losses ? unsupported(FORM_4684_GAP) : "none";
}

/*
 * MANUAL EDIT: Form 6252 line 26 or 37 of a capital asset: "Enter the gain
 * figured on Form 6252 (line 26) for personal-use property (capital assets) on
 * Schedule D (Form 1040) as a short-term gain (line 4) or long-term gain (line
 * 11)" (irs-pub-537-2025::sec::reporting-an-installment-sale::b03). A sale's gap
 * holds the line; a sale that waits leaves it blank.
 */
function form6252Part(destination: Destination | undefined): PartAmount {
  if (destination === undefined) return "none";
  if (destination.gap !== undefined) return unsupported(`Form 6252: ${destination.gap}`);
  if (destination.waits) return undefined;
  return destinationTotal(destination) ?? "none";
}

/*
 * MANUAL EDIT: Form 8824's gain or (loss): line 22 of a capital asset, line 14
 * of other property, Part IV line 36, short-term on line 4 and long-term on
 * line 11 (irs-8824-inst-2025::sec::line-22::b01, line-36::b01; 8824/receivers.ts).
 */
function form8824Part(
  info: ScheduleDFilingInfo,
  period: "shortTermCapital" | "longTermCapital",
): PartAmount {
  const exchange = scheduleDReceipt(info, period);
  if (exchange.kind === "gap") return unsupported(exchange.reason);
  return exchange.kind === "amount" ? exchange.amount : "none";
}

/*
 * MANUAL EDIT: each QEF's Form 8621 line 7c, "a net long-term capital gain.
 * Enter this amount in Part II of the Schedule D"
 * (irs-8621-inst-2025::sec::line-7c::b01), on the line of a fund's
 * undistributed long-term gain (irs-1040sd-inst-2025::sec::undistributed-capital::b01;
 * federal/8621/QUESTIONS.md, question 1).
 */
function form8621Part(info: ScheduleDFilingInfo): PartAmount {
  const totals = info.form8621Totals;
  if (totals === undefined) return "none";
  if (totals.gap !== undefined) return unsupported(totals.gap);
  const gain = totals.amounts.capitalGain;
  return gain === 0 ? "none" : gain;
}

/*
 * MANUAL EDIT: Form 4797's section 1231 gain (line 7 or 9:
 * irs-4797-inst-2025::sec::line-7::b01, line-9::b01); blank while its line 8
 * answer is missing.
 */
function form4797Part(info: ScheduleDFilingInfo): PartAmount {
  if (!form4797Files(info)) return "none";
  const gain = scheduleDGainFromForm4797(info);
  if (typeof gain === "object") return gain;
  if (info.form4797?.waitsForLine8) return undefined;
  return gain ?? "none";
}

/*
 * Line 4: "Short-term gain from Form 6252 and short-term gain or (loss) from
 * Forms 4684, 6781, and 8824" (irs-1040sd-face-2025::sec::face-part-i).
 */
export function line4(form: Form, info: ScheduleDFilingInfo): LineAmount {
  const installmentSale = form6252Part(info.form6252Totals?.scheduleDLine4);
  const likeKindExchange = form8824Part(info, "shortTermCapital");
  const casualty = form4684Part(form, info);
  const section1256 = form6781Part(info, "scheduleDLine4");
  return sumOfSentParts(installmentSale, likeKindExchange, casualty, section1256);
}

/*
 * Line 11: "Gain from Form 4797, Part I; long-term gain from Forms 2439 and
 * 6252; and long-term gain or (loss) from Forms 4684, 6781, and 8824"
 * (irs-1040sd-face-2025::sec::face-part-ii), and a QEF's Form 8621 line 7c.
 * MANUAL EDIT: a QOF deferral or inclusion of section 1231 gain changes Form
 * 4797 line 2 (Form 8997, resolveInfo.ts), and a Form 8621 general-rules loss
 * is not modeled: either holds the whole line.
 */
export function line11(form: Form, info: ScheduleDFilingInfo): LineAmount {
  const lossGap = info.form8621Totals?.generalRulesLossGap ?? info.qofSection1231Gap;
  if (lossGap) return unsupported(lossGap);
  const fundGain = form8621Part(info);
  const installmentSale = form6252Part(info.form6252Totals?.scheduleDLine11);
  const likeKindExchange = form8824Part(info, "longTermCapital");
  const casualty = form4684Part(form, info);
  const section1231 = form4797Part(info);
  const section1256 = form6781Part(info, "scheduleDLine11");
  return sumOfSentParts(
    fundGain,
    installmentSale,
    likeKindExchange,
    casualty,
    section1231,
    section1256,
  );
}
