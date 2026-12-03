/*
 * Lines 3, 5c, 7, 9c and 13 of Form 8960: the annuities, the stated answers
 * and the K-1 box 14 code H adjustment.
 */

import type { FormAccessor } from "../../defineForm.js";
import { numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { earnedIncomeExclusionAddBack, files2555 } from "../2555/results.js";
import { withForm8814 } from "../8814/totals.js";
import type { Receipt } from "../passThrough/receipts.js";
import { cfcMagiAdjustment, jointElectionWaits, separateSpouseGap } from "./elections.js";
import type { Form8960FilingInfo } from "./filingInfo.js";
import { pficMagiAdjustment } from "./pficMagi.js";
import type { Form8960 } from "./types.js";

type Line = number | Unsupported | undefined;

/* A stated amount, in whole dollars; blank when not stated or 0. */
const statedAmount = (stated: number | undefined): number | undefined =>
  typeof stated === "number" && stated !== 0 ? roundDollars(stated) : undefined;

/*
 * Line 3: "Amounts subject to NIIT should be identified with code “D” in box
 * 7. If code “D” is shown in box 7 of Form 1099-R, include on Form 8960, line
 * 3, the taxable amount reported in box 2a of Form 1099-R. However, if the
 * payor checks box 2b indicating the taxable amount can't be determined, you
 * may need to calculate the taxable portion"
 * (irs-8960-inst-2025::sec::line-7-other-modifications-to-investment-income-later::b01,
 * ::b02). Code D is "Annuity payments from nonqualified annuities and
 * distributions from life insurance contracts that may be subject to tax under
 * section 1411" (irs-1099r-inst-2025::sec::a-b-d-k-l-m-or-y::b02). A document
 * sum: cents kept, the total rounded. Blank with no code D.
 *
 * DECISION (2026-11-29, by the author, 8960-1): a code D 1099-R that pays out
 * a life insurance contract or surrenders an annuity. Line 3: "If code “D” is
 * shown in box 7 of Form 1099-R, include on Form 8960, line 3, the taxable
 * amount reported in box 2a" (line-7-other-modifications-to-investment-income-later::b02).
 * Line 7: "Gain or loss from the disposition of an annuity or life insurance
 * contract" (line-7-other-modifications-to-investment-income::b03). The engine
 * puts every code D amount on line 3: no 1099-R box tells a surrender from an
 * annuity payment, and line 8 is the same either way.
 */
export function line3(info: Form8960FilingInfo): Line {
  const annuities = info.nonqualifiedAnnuities;
  if (annuities === undefined) return undefined;
  if (annuities === "undetermined") {
    return unsupported(
      "A Form 1099-R with code D leaves box 2a blank (box 2b, taxable amount not determined); figuring the taxable part of a nonqualified annuity (Pub. 939) is not modeled.",
    );
  }
  return annuities.length === 0 ? undefined : roundDollars(sum(...annuities));
}

/* Line 5c: the Lines 5a–5d Worksheet line 3(d) the taxpayer states (line-5c-adjustment-from-disposition-of::b01). */
export const line5c = (_: unknown, info: Form8960FilingInfo): number | undefined =>
  statedAmount(info.partnershipDispositionAdjustment);

/* Line 9c: the allowed miscellaneous investment expenses the taxpayer states (line-9c-miscellaneous-investment-expenses::b02). */
export const line9c = (_: unknown, info: Form8960FilingInfo): number | undefined =>
  statedAmount(info.allowedMiscInvestmentExpenses);

/* Schedule K-1 (Form 1041) box 14 code H: each K-1's amount in whole dollars, or why there is none yet. */
function codeHAmounts(receipt: Receipt | undefined): number[] | Unsupported | undefined {
  if (receipt === undefined) return [];
  if (receipt.kind === "unsupported") return unsupported(receipt.reason);
  if (receipt.kind === "waiting") return undefined;
  return receipt.items
    .map(({ item }) => roundDollars(item.amount ?? 0))
    .filter((each) => each !== 0);
}

/*
 * Rent of personal property not in a trade or business, Schedule 1 line 8l,
 * less its section 62(a)(4) deductions on line 24b: rents are NII and their
 * deductions are taken into account (cfr-26-2025::sec::s1.1411-4::a, ::f-2-i),
 * and no line 1 to 6 holds them ("Use line 7 to report additional NII ...
 * that aren't otherwise specified on lines 1–6", ::b01). Each line is a
 * stated answer that never waits.
 */
const personalPropertyRent = (form: FormAccessor<Form8960> | undefined): number =>
  sum(
    numberOrBlank(form?.["schedule-1.0.line.8l"]),
    -(numberOrBlank(form?.["schedule-1.1.line.24b"]) ?? 0),
  );

/*
 * Line 7: "Distributions from estates and trusts. Enter the amount from box 14,
 * code H, of Schedule K-1 (Form 1041)" (::line-7-other-modifications-to-investment-income::b04),
 * plus "the amount on Form 8814, line 12, excluding Alaska Permanent Fund
 * Dividends" (the same block; the Pub. 550 share, federal/8814/lines.ts), plus
 * personal property rent (personalPropertyRent), plus the other modifications
 * the taxpayer states (::b01 to ::b03: a section 1411 NOL, self-charged
 * interest, a deduction recovery and the rest). Blank when every part is 0.
 */
export function line7(form: FormAccessor<Form8960> | undefined, info: Form8960FilingInfo): Line {
  const codeH = codeHAmounts(info.passThroughNetInvestmentAdjustment);
  if (codeH === undefined || !Array.isArray(codeH)) return codeH;
  const form8814 = withForm8814(
    info.form8814Totals,
    undefined,
    (figured) => figured.line12LessAlaskaDividends,
  );
  if (form8814 !== undefined && typeof form8814 === "object") return form8814;
  const total = sum(
    form8814,
    ...codeH,
    personalPropertyRent(form),
    statedAmount(info.otherModifications),
  );
  return total === 0 ? undefined : total;
}

/*
 * The MAGI change from box 14 code H: "If the amount ... is a positive number,
 * enter it on Form 8960, line 7, and increase your MAGI on Form 8960, line 13
 * ... by the same amount. If the amount ... is a negative number, and the trust
 * has indicated some (or all) of the adjustment also requires a MAGI
 * adjustment, ... make the applicable increase or decrease to your MAGI"
 * (::line-7-other-modifications-to-investment-income::b04). The positive
 * amounts, plus the change the taxpayer states for the negative ones; undefined
 * while that answer or a K-1 waits.
 */
function codeHMagiAdjustment(info: Form8960FilingInfo): number | Unsupported | undefined {
  const codeH = codeHAmounts(info.passThroughNetInvestmentAdjustment);
  if (codeH === undefined || !Array.isArray(codeH)) return codeH;
  const positive = sum(...codeH.filter((each) => each > 0));
  if (!codeH.some((each) => each < 0)) return positive;
  const stated = info.trustMagiAdjustment;
  return stated === undefined ? undefined : sum(positive, roundDollars(stated));
}

/*
 * Line 13, the Line 13—MAGI Worksheet (irs-8960-inst-2025::sec::line-13-magi-worksheet::b01):
 * line 1 AGI; line 2(c) the Form 2555 exclusion added back (2555/results.ts);
 * line 3 the CFC inclusions taken out without a section 1.1411-10(g) election
 * (elections.ts), the PFIC adjustments (pficMagi.ts) and the box 14 code H
 * change. Waits while a part waits, AGI too: a blank Form 1040 line 11b is
 * never read as 0, so lines 15 to 17 never show a $0 they did not figure.
 */
export function line13(form: FormAccessor<Form8960>, info: Form8960FilingInfo): Line {
  const separate = separateSpouseGap(info);
  if (separate) return separate;
  if (jointElectionWaits(info)) return undefined;
  const codeH = codeHMagiAdjustment(info);
  if (typeof codeH !== "number") return codeH;
  const foreign = files2555(info) ? earnedIncomeExclusionAddBack(form, info) : 0;
  if (typeof foreign !== "number") return foreign;
  const cfc = cfcMagiAdjustment(info);
  if (typeof cfc === "object") return cfc;
  const pfic = pficMagiAdjustment(info);
  if (typeof pfic !== "number") return pfic;
  // Worksheet line 1, "your AGI as reported on Form 1040" (::line-13-modified-adjusted-gross-income-magi::b01): waits with it.
  const agi = form["form-1040.line.11b"];
  if (typeof agi !== "number") return undefined;
  return sum(agi, foreign, cfc, pfic, codeH);
}

/* Line 8, the sum of lines 1, 2, 3, 4c, 5d, 6 and 7; the separate-spouse gap first (elections.ts). */
export function line8(form: FormAccessor<Form8960>, info: Form8960FilingInfo): Line {
  const separate = separateSpouseGap(info);
  if (separate) return separate;
  return sum(
    form["0.line.1"],
    form["0.line.2"],
    form["0.line.3"],
    form["0.line.4c"],
    form["0.line.5d"],
    form["0.line.6"],
    form["0.line.7"],
  );
}
