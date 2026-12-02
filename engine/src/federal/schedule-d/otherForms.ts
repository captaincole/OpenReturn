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
import { numberOrBlank, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form4797Files, scheduleDGainFromForm4797 } from "../4797/receivers.js";
import { destinationTotal, type Destination } from "../6252/totals.js";
import { scheduleDReceipt } from "../8824/receivers.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";
import type { ScheduleD } from "./types.js";

type Form = FormAccessor<ScheduleD>;

/*
 * MANUAL EDIT: lines 4 and 11 take Form 6781 Part I lines 8 and 9
 * (irs-6781-form-2025::sec::line-8::b01, line-9::b01; no QOF deferral is modeled).
 */
const FORM_6781_FIELD = {
  line4: "form-6781.0.line.8_short_term_capital_gain_loss",
  line11: "form-6781.0.line.9_long_term_capital_gain_loss",
} as const;

type Line = keyof typeof FORM_6781_FIELD;

/* Form 6781's amount for a line while it files, else blank. */
function form6781Amount(form: Form, info: ScheduleDFilingInfo, line: Line) {
  return info.mustFile?.["form-6781"]?.value === true
    ? numberOrBlank(form[FORM_6781_FIELD[line]])
    : undefined;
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

function form4684Gap(form: Form, info: ScheduleDFilingInfo): Unsupported | undefined {
  if (info.mustFile?.["form-4684"]?.value !== true) return undefined;
  const gains = form["form-4684.0.line.13_total_gains"];
  if (typeof gains !== "number") return undefined;
  const losses = numberOrBlank(form["form-4684.0.line.14_total_losses"]) ?? 0;
  return gains > losses ? unsupported(FORM_4684_GAP) : undefined;
}

/*
 * MANUAL EDIT: Form 6252 line 26 or 37 of a capital asset: "Enter the gain
 * figured on Form 6252 (line 26) for personal-use property (capital assets) on
 * Schedule D (Form 1040) as a short-term gain (line 4) or long-term gain (line
 * 11)" (irs-pub-537-2025::sec::reporting-an-installment-sale::b03). A sale's gap
 * holds the line; a sale that waits leaves it blank.
 */
function installmentPart(destination: Destination | undefined) {
  if (destination === undefined) return { sends: false as const };
  if (destination.gap !== undefined) {
    return { sends: true as const, gap: unsupported(`Form 6252: ${destination.gap}`) };
  }
  return { sends: true as const, waits: destination.waits, amount: destinationTotal(destination) };
}

/* A Form 8824 receipt's amount, else blank. */
const exchangeAmount = (exchange: ReturnType<typeof scheduleDReceipt>) =>
  exchange.kind === "amount" ? exchange.amount : undefined;

/*
 * MANUAL EDIT: line 4 takes Form 6252's short-term gain of a capital asset
 * (installmentPart) and Form 8824's short-term gain or (loss): line 22 of a
 * capital asset held 1 year or less, line 14 of other property, Part IV line 36
 * (irs-8824-inst-2025::sec::line-22::b01, line-36::b01; 8824/receivers.ts).
 */
export function line4(form: Form, info: ScheduleDFilingInfo) {
  const installment = installmentPart(info.form6252Totals?.scheduleDLine4);
  const exchange = scheduleDReceipt(info, "shortTermCapital");
  if (installment.gap) return installment.gap;
  if (exchange.kind === "gap") return unsupported(exchange.reason);
  const casualty = form4684Gap(form, info);
  if (casualty) return casualty;
  if (installment.waits) return undefined;
  return sumOrBlank(
    installment.amount,
    exchangeAmount(exchange),
    form6781Amount(form, info, "line4"),
  );
}

/*
 * MANUAL EDIT: line 11 also takes Form 4797's section 1231 gain (line 7 or 9:
 * irs-4797-inst-2025::sec::line-7::b01, line-9::b01) and each QEF's Form 8621
 * line 7c, "a net long-term capital gain. Enter this amount in Part II of the
 * Schedule D" (irs-8621-inst-2025::sec::line-7c::b01), on the line of a fund's
 * undistributed long-term gain (irs-1040sd-inst-2025::sec::undistributed-capital::b01;
 * federal/8621/QUESTIONS.md, question 1). Form 6252's long-term gain of a
 * capital asset (installmentPart) and Form 8824's long-term gain or (loss)
 * (irs-8824-inst-2025::sec::line-22::b01, line-36::b01; 8824/receivers.ts) also
 * reach the line, and Form 6781 line 9 while it files.
 */
function qefGainForLine11(info: ScheduleDFilingInfo): number | Unsupported | undefined {
  const totals = info.form8621Totals;
  if (totals === undefined) return undefined;
  if (totals.gap !== undefined) return unsupported(totals.gap);
  const gain = totals.amounts.capitalGain;
  return gain === 0 ? undefined : gain;
}

export function line11(form: Form, info: ScheduleDFilingInfo) {
  // MANUAL EDIT: a QOF deferral or inclusion of section 1231 gain changes Form 4797 line 2 (Form 8997, resolveInfo.ts).
  const lossGap = info.form8621Totals?.generalRulesLossGap ?? info.qofSection1231Gap;
  if (lossGap) return unsupported(lossGap);
  const qefGain = qefGainForLine11(info);
  const files4797 = form4797Files(info);
  const installment = installmentPart(info.form6252Totals?.scheduleDLine11);
  const exchange = scheduleDReceipt(info, "longTermCapital");
  if (typeof qefGain === "object") return qefGain;
  if (installment.gap) return installment.gap;
  if (exchange.kind === "gap") return unsupported(exchange.reason);
  const casualty = form4684Gap(form, info);
  if (casualty) return casualty;
  const form4797 = files4797 ? scheduleDGainFromForm4797(info) : undefined;
  if (typeof form4797 === "object") return form4797;
  if (files4797 && info.form4797?.waitsForLine8) return undefined;
  if (installment.waits) return undefined;
  return sumOrBlank(
    form4797,
    form6781Amount(form, info, "line11"),
    qefGain,
    installment.amount,
    exchangeAmount(exchange),
  );
}
