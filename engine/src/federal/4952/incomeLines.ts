/*
 * Form 4952 lines 4a, 4b and 5 (law audit 4952-F1, F2, F6). Each line names
 * its parts and adds them with sumWhenAllKnown, so a part that waits leaves
 * the line blank and a part that is a gap is the line's gap.
 */

import type { FormAccessor } from "../../defineForm.js";
import { sumWhenAllKnown, type LineAmount } from "../../lineAmount.js";
import { numberOrBlank, roundDollars } from "../../money.js";
import { withForm8814 } from "../8814/totals.js";
import type { Receipt } from "../passThrough/receipts.js";
import type { PayerAmount } from "../schedule-b/filingInfo.js";
import type { Form4952FilingInfo } from "./filingInfo.js";
import { figuredPart } from "./otherIncome.js";
import type { Form4952 } from "./types.js";

type Form = FormAccessor<Form4952>;

/*
 * A Form 1040 line as a part: its amount; 0 when the return has no source for
 * it (no payer row and no K-1 that waits), so the blank line means none; else
 * blank, because the line waits. A gap on the line blanks line 4a by the
 * engine's own rule (gapsOnRead.ts).
 */
function form1040Part(
  form: Form,
  fieldId: string,
  payers: PayerAmount[] | undefined,
  passThrough: Receipt | undefined,
): LineAmount {
  const amount = numberOrBlank(form[fieldId]);
  if (amount !== undefined) return amount;
  const none = (payers ?? []).length === 0 && passThrough?.kind !== "waiting";
  return none ? 0 : undefined;
}

/*
 * Line 4a: "Gross income from property held for investment includes income ...
 * from interest, ordinary dividends (except Alaska Permanent Fund dividends),
 * annuities, and royalties. Include investment income reported to you on
 * Schedule K-1 ... Also include net investment income from an estate or a
 * trust" (irs-4952-form-2025::sec::part-ii-net-investment-income::b01).
 * - Interest: Form 1040 line 2b. It adds each K-1's interest and a tax credit
 *   bond's, and leaves out the interest Form 8815 excludes, which is not gross
 *   income (26 U.S.C. 135(a)).
 * - Ordinary dividends: Form 1040 line 3b, with each K-1's, each PFIC's
 *   nonexcess distribution, and each Form 8814 line 9, the child's qualified
 *   dividends, which line 4b takes out again unless elected
 *   (irs-pub-550-2025::sec::net-investment-income::b03).
 * - Form 8814 line 12 less its Alaska Permanent Fund dividend share (::b03–b05).
 * - Portfolio royalties and a trust's box 5 portfolio income (otherIncome.ts).
 * Annuities have no fact that tells an investment annuity apart.
 */
export function line4a(form: Form, info: Form4952FilingInfo): LineAmount {
  const interest = form1040Part(
    form,
    "form-1040.line.2b",
    info.interestPayers,
    info.passThroughInterest,
  );
  const dividends = form1040Part(
    form,
    "form-1040.line.3b",
    info.dividendPayers,
    info.passThroughDividends,
  );
  const childIncome = withForm8814(info.form8814Totals, 0, (figured) =>
    roundDollars(figured.line12LessAlaskaDividends),
  );
  const other = figuredPart(info.form4952OtherIncome);
  return sumWhenAllKnown(interest, dividends, childIncome, other);
}

/*
 * Line 4b: "the portion of ordinary dividends included on line 4a that are
 * qualified dividends" (irs-4952-form-2025::sec::line-4b::b01): Form 1040 line
 * 3a, with a K-1's and a child's (Form 8814 line 9). 0 when line 4a is known
 * and line 3a is blank.
 */
export function line4b(form: Form): LineAmount {
  const line3a = numberOrBlank(form["form-1040.line.3a"]);
  if (line3a !== undefined) return line3a;
  return form["0.line.4a_gross_investment_income"] === undefined ? undefined : 0;
}

/*
 * Line 5: the taxpayer's answer, plus the Schedule E expenses of the portfolio
 * royalties (otherIncome.ts). Blank while the answer is missing.
 */
export function line5(_: Form, info: Form4952FilingInfo): LineAmount {
  return sumWhenAllKnown(
    roundDollars(info.investmentExpenses),
    figuredPart(info.form4952RoyaltyExpenses),
  );
}
