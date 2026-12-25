/*
 * Form 540 payments: lines 71 to 78. The other forms' withholding that line
 * 71 adds is read in withholding.ts.
 */

import { sumOfSentParts, type PartAmount } from "../../../lineAmount.js";
import { roundDollars, sum, sumOrBlank } from "../../../money.js";
import { assumedNone, unsupported, type Unsupported } from "../../../types.js";
import { caEitcOutcome, creditLine, NONE, type CaCreditOutcome } from "../3514/credit.js";
import { fytcOutcome, yctcOutcome } from "../3514/youngChildAndFosterYouth.js";
import { files3541 } from "../3541/creditUsed.js";
import { refundableFilmCredit, refundableFilmCreditWaits } from "../3541/partIV.js";
import { partnerPart } from "../schedule-rdp/partnerCalifornia.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Form, Form540Line } from "./form540Binding.js";

/* MANUAL EDIT: FTB 3514's EITC, YCTC and FYTC; no credit when the form does not file. */
type Ftb3514Outcome = (form: Form540Form, info: Form540FilingInfo) => CaCreditOutcome;

const ftb3514Credit =
  (outcome: Ftb3514Outcome): Ftb3514Outcome =>
  (form, info) =>
    info.mustFile?.["form-3514"]?.value === true ? outcome(form, info) : NONE;

const FTB_3514_CREDITS = {
  eitc: ftb3514Credit(caEitcOutcome),
  yctc: ftb3514Credit(yctcOutcome),
  fytc: ftb3514Credit(fytcOutcome),
};

function ftb3514Credits(form: Form540Form, info: Form540FilingInfo): CaCreditOutcome[] {
  return Object.values(FTB_3514_CREDITS).map((credit) => credit(form, info));
}

/* This filing's own part of a line: "none" when blank. */
const ownPart = (amount: number | undefined): PartAmount =>
  amount === undefined ? "none" : roundDollars(amount);

/*
 * A split on Form 8958 matters even when column B totals the filer's own pay:
 * spouses with equal wages can have different California withholding, and only
 * the filer's W-2 is on file. A joint RDP return adds the partner's own amount.
 */
export function dividedPayGap(
  info: Pick<Form540FilingInfo, "form8958Shares" | "californiaFilingStatus">,
): Unsupported | undefined {
  const pay = info.form8958Shares?.wages;
  if (pay?.kind !== "amounts" || (!pay.hasSplit && pay.ownItems === pay.taxpayerShare)) {
    return undefined;
  }
  if (info.californiaFilingStatus === "married_filing_jointly") return undefined;
  return unsupported(
    "The pay on this return divides with a spouse or partner (Form 8958), and the engine does not divide the California tax withheld from it, so a CPA has to finish the California return.",
  );
}

/*
 * MANUAL EDIT: round the W-2 box 17 sum to the nearest dollar.
 * MANUAL EDIT: W-2 box 17 and the other forms' California withholding (withholding.ts).
 * On a joint RDP return, plus the other partner's stated California
 * withholding (schedule-rdp/partnerCalifornia.ts).
 */
export const line71CaIncomeTaxWithheld: Form540Line<"line.71_ca_income_tax_withheld"> = (
  _,
  info,
) => {
  const dividedPay = dividedPayGap(info);
  if (dividedPay !== undefined) return dividedPay;
  const ownWithholding = ownPart(sumOrBlank(info.w2StateWithholding, info.caWithholdingOtherForms));
  const partnerWithholding = partnerPart(info, (partner) => partner.californiaWithholding);
  return sumOfSentParts(ownWithholding, partnerWithholding);
};

/*
 * MANUAL EDIT: the total of the stated payments, the K-1 (541) and (100S) payments
 * among them (ca-540-inst-2025::sec::line-72-2025-california-estimated-tax-and-other-payments::b01).
 * On a joint RDP return, plus the other partner's: "If you or your
 * spouse/RDP made separate estimated tax payments, but are now filing a
 * joint income tax return, add the amounts you each paid" (::b02).
 */
export const line72CaEstimatedTaxPayments: Form540Line<"line.72_ca_estimated_tax_payments"> = (
  _,
  info,
) => {
  const ownPayments = ownPart(info.caEstimatedAndOtherPayments);
  const partnerPayments = partnerPart(info, (partner) => partner.estimatedAndOtherPayments);
  return sumOfSentParts(ownPayments, partnerPayments);
};

/*
 * Line 73: "Enter the total of California withholding from Forms 592-B and
 * 593 ... Caution: Do not include withholding from federal Form W-2, W-2G, or
 * 1099" (ca-540-inst-2025::sec::line-73-withholding-form-592-b-and-or-form-593::b01).
 * The stated totals of each kind of form (facts/kinds/caReturnAmounts.ts),
 * rounded once; blank with none.
 */
export const line73Withholding592B593: Form540Line<"line.73_withholding_592b_593"> = (_, info) => {
  const answers = info.form540Answers;
  const ownWithholding = ownPart(sumOrBlank(answers?.withholding592B, answers?.withholding593));
  // On a joint RDP return, plus the other partner's Forms 592-B and 593.
  const partnerWithholding = partnerPart(info, (partner) => partner.withholding592B593);
  return sumOfSentParts(ownWithholding, partnerWithholding);
};

/*
 * Line 74: "Enter your Refundable Program 4.0 California Motion Picture and
 * Television Production Credit from form FTB 3541 ... line 25"
 * (ca-540-inst-2025::sec::line-74-refundable-program-4-0-california-motion-picture-and-television-production-credit::b01).
 * With no FTB 3541, main's reason, word for word; blank with no election.
 */
// No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
const LINE_74_UNSUPPORTED = assumedNone(
  "CA Motion Picture and Television Production Credit (FTB 3541) requires allocation/certification data from the California Film Commission — no ingestion path or scenario built yet.",
);
export const line74MotionPictureProductionCredit: Form540Line<
  "line.74_motion_picture_production_credit"
> = (form, info) =>
  files3541(info) ? refundableFilmCredit((id) => form[id], info) : LINE_74_UNSUPPORTED;

/*
 * MANUAL EDIT: lines 75–77 take FTB 3514 lines 20, 28 and 39
 * (ca-540-inst-2025, lines 75–77; ca-3514-inst-2025::sec::part-iii-your-earned-income-tax-credit::b01,
 * ::line-28-young-child-tax-credit::b01, ::line-39-foster-youth-tax-credit::b01).
 * Blank when the form does not file or a credit does not apply.
 */
export const line75Eitc: Form540Line<"line.75_eitc"> = (form, info) =>
  creditLine(FTB_3514_CREDITS.eitc(form, info));
export const line76YoungChildTaxCredit: Form540Line<"line.76_young_child_tax_credit"> = (
  form,
  info,
) => creditLine(FTB_3514_CREDITS.yctc(form, info));
export const line77FosterYouthTaxCredit: Form540Line<"line.77_foster_youth_tax_credit"> = (
  form,
  info,
) => creditLine(FTB_3514_CREDITS.fytc(form, info));

/*
 * MANUAL EDIT: FTB 3514 files and a credit is still unknown: the total
 * waits (or is a gap), because sum() would read its blank line as 0.
 */
export const line78TotalPayments: Form540Line<"line.78_total_payments"> = (form, info) => {
  const credits = ftb3514Credits(form, info);
  if (credits.some((outcome) => outcome.kind === "waiting")) return undefined;
  // A credit the engine cannot figure would count as 0: the total is not known either.
  const gap = credits.find((outcome) => outcome.kind === "unsupported");
  if (gap?.kind === "unsupported") return unsupported(gap.reason);
  // FTB 3541 files: its refundable credit waits or has a gap, as the FTB 3514 credits do.
  if (files3541(info)) {
    const read = (id: string) => form[id];
    const refundable = refundableFilmCredit(read, info);
    if (typeof refundable === "object") return refundable;
    if (refundableFilmCreditWaits(read, info)) return undefined;
  }
  return sum(
    form["line.71_ca_income_tax_withheld"],
    form["line.72_ca_estimated_tax_payments"],
    form["line.73_withholding_592b_593"],
    form["line.74_motion_picture_production_credit"],
    form["line.75_eitc"],
    form["line.76_young_child_tax_credit"],
    form["line.77_foster_youth_tax_credit"],
  );
};
