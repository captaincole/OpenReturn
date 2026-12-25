/*
 * Form 540 2EZ lines 18 to 25: the senior exemption, the renter's credit, the
 * tax, the withholding and FTB 3514's refundable credits. Block ids are in
 * ca-540-2ez-booklet-2025::sec::.
 */

import { numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { caEitcOutcome, creditLine, NONE, type CaCreditOutcome } from "../3514/credit.js";
import { fytcOutcome, yctcOutcome } from "../3514/youngChildAndFosterYouth.js";
import { dividedPayGap } from "../540/payments.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZForm, Form540TwoEZLine } from "./form540TwoEZBinding.js";
import { whenQualified } from "./income.js";
import { line18SeniorExemption, line21Tax } from "./lines.js";
import { rentersCredit } from "./rentersCredit.js";

/*
 * Line 18: $153 for each senior on line 7, none when line 6 is checked (line-18-senior-exemption::b01).
 *
 * DECISION (2026-12-02, by the author, 540-2ez-1): on a joint return where
 * only one spouse can be claimed, line 18 is blank for both spouses. Line 18:
 * "You cannot claim this exemption credit if someone else can claim you as a
 * dependent on their tax return" (line-18-senior-exemption::b01), and the
 * face's line 6 is one box, "If someone can claim you (or your spouse/RDP)".
 * The Dependent Tax Worksheet counts the personal credit per spouse: "If
 * married/RDP and only one spouse/RDP can be claimed, enter $153"
 * (dependent-tax-worksheet::b01). The engine follows line 18's own sentence:
 * the 2EZ's senior line has no per-spouse rule, unlike Form 540's line 7 that
 * decision 540-1 reads (QUESTIONS.md, item 13).
 */
export const line18Senior: Form540TwoEZLine<"1.line.18_senior_exemption_amount"> = (form, info) =>
  whenQualified(form, info, () =>
    line18SeniorExemption(
      numberOrBlank(form["1.line.7_senior_exemption_count"]) ?? 0,
      form["0.header.claimed_as_dependent"] === true,
    ),
  );

/* Line 19: the Qualification Record's question 11 amount (rentersCredit.ts); blank with no credit. */
export const line19RentersCredit: Form540TwoEZLine<"1.line.19_renters_credit"> = (form, info) =>
  whenQualified(form, info, () => {
    const line16 = numberOrBlank(form["1.line.16_total_income"]);
    const status = info.filingStatus;
    if (line16 === undefined || status === undefined || status === "married_filing_separately") {
      return undefined;
    }
    const outcome = rentersCredit({
      status,
      // Qualified returns are full-year residents (qualification.ts).
      fullYearResident: true,
      line16,
      claimable: form["0.header.claimed_as_dependent"] === true,
      record: info.ca2EZ?.rentersRecord,
    });
    return typeof outcome === "number" ? outcome : undefined;
  });

/* Line 20: "Add line 18 and line 19"; blank with neither. */
export const line20Credits: Form540TwoEZLine<"1.line.20_total_credits"> = (form, info) =>
  whenQualified(form, info, () =>
    sumOrBlank(form["1.line.18_senior_exemption_amount"], form["1.line.19_renters_credit"]),
  );

/* Line 21: "Subtract line 20 from line 17. If zero or less, enter -0-". */
export const line21TaxLine: Form540TwoEZLine<"1.line.21_tax_after_credits"> = (form, info) =>
  whenQualified(form, info, () => {
    const line17 = numberOrBlank(form["1.line.17_tax_from_2ez_table"]);
    return line17 === undefined
      ? undefined
      : line21Tax(line17, numberOrBlank(form["1.line.20_total_credits"]));
  });

/*
 * Line 22: "Enter the amount from federal Form(s) W-2, box 17, or federal Form
 * 1099-R ... box 14" (line-22-total-tax-withheld::b01), California's only;
 * cents kept while adding.
 */
export const line22Withheld: Form540TwoEZLine<"1.line.22_total_tax_withheld"> = (form, info) =>
  whenQualified(
    form,
    info,
    () =>
      dividedPayGap(info) ??
      roundDollars(sumOrBlank(info.w2StateWithholding, info.ca2EZ?.retirementCaWithholding)),
  );

/* FTB 3514's credits, as Form 540 lines 75 to 77 read them; none when the form does not file. */
type Outcome = (form: Form540TwoEZForm, info: Form540TwoEZFilingInfo) => CaCreditOutcome;
const ftb3514 =
  (outcome: Outcome): Outcome =>
  (form, info) =>
    info.mustFile?.["form-3514"]?.value === true ? outcome(form, info) : NONE;
const CREDITS = {
  eitc: ftb3514(caEitcOutcome),
  yctc: ftb3514(yctcOutcome),
  fytc: ftb3514(fytcOutcome),
};

/* Lines 23a, 23b and 23c: FTB 3514 lines 20, 28 and 39 (line-23a::b01, line-23b::b01, line-23c::b01). */
export const line23aEitc: Form540TwoEZLine<"1.line.23a_eitc"> = (form, info) =>
  whenQualified(form, info, () => creditLine(CREDITS.eitc(form, info)));
export const line23bYctc: Form540TwoEZLine<"1.line.23b_young_child_tax_credit"> = (form, info) =>
  whenQualified(form, info, () => creditLine(CREDITS.yctc(form, info)));
export const line23cFytc: Form540TwoEZLine<"1.line.23c_foster_youth_tax_credit"> = (form, info) =>
  whenQualified(form, info, () => creditLine(CREDITS.fytc(form, info)));

/*
 * Line 25: "Add line 22, line 23a, line 23b, and line 23c". A credit that
 * waits leaves it blank, and a credit gap makes it a gap: sum() would read
 * either as 0.
 */
export function ftb3514Gap(
  form: Form540TwoEZForm,
  info: Form540TwoEZFilingInfo,
): Unsupported | undefined {
  const gap = Object.values(CREDITS)
    .map((credit) => credit(form, info))
    .find((outcome) => outcome.kind === "unsupported");
  return gap?.kind === "unsupported" ? unsupported(gap.reason) : undefined;
}

export const line25Payments: Form540TwoEZLine<"1.line.25_total_payments"> = (form, info) =>
  whenQualified(form, info, () => {
    const outcomes = Object.values(CREDITS).map((credit) => credit(form, info));
    if (outcomes.some((outcome) => outcome.kind === "waiting")) return undefined;
    const gap = ftb3514Gap(form, info);
    if (gap !== undefined) return gap;
    return sum(
      form["1.line.22_total_tax_withheld"],
      form["1.line.23a_eitc"],
      form["1.line.23b_young_child_tax_credit"],
      form["1.line.23c_foster_youth_tax_credit"],
    );
  });
