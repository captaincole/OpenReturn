/*
 * Line 4's exemption boxes (irs-1040-inst-2025::sec::line-4-3::b01, ::b02), from
 * the stated self-employment answers (facts/kinds/selfEmploymentTax.ts) and
 * whether Schedule SE files. The answers are the taxpayer's: a spouse's
 * Schedule SE is not modeled.
 */

import type { SelfEmploymentTaxAnswers } from "../../facts/index.js";
import { formatDollars } from "../../money.js";

export interface LineFourExemptions {
  form4361?: true;
  form4029?: true;
  other?: true;
  /* The entry space next to box 3: the codes, "; " between two. */
  otherText?: string;
  /* Some box is checked. */
  anyBox: boolean;
  /*
   * A notary's fees next to a Schedule SE that files: Schedule SE line 3 must
   * subtract the notary net profit, and the engine's Schedule SE does not.
   */
  notaryOnScheduleSE: boolean;
}

/*
 * DECISION (2026-12-02, by the author, schedule-2-1): the entry space next to
 * box 3 takes the codes of the Schedule 2 instructions.
 * - Form 1040 instructions: 'check box 3, and enter "EAS" on the entry space
 *   next to box 3', '"EN" and the amount of your net profit as a notary public
 *   from Schedule C on the entry space next to box 3' (irs-1040-inst-2025::sec::line-4-3::b01, ::b02).
 * - Schedule SE instructions: 'check box number 3 and enter "Exempt, see
 *   attached statement."' (irs-1040sse-inst-2025::sec::u-s-citizens-or-resident-aliens-living-outside::b02);
 *   'check box number 3 and enter "Exempt—Notary"', and with other earnings of
 *   $400 or more, "Exempt—Notary" and the amount on the dotted line of Schedule
 *   SE line 3 (::income-and-losses-not-included-in-net::b01).
 * The engine follows the Form 1040 instructions: they are Schedule 2's own
 * instructions, and a form's own instructions decide how it is filled.
 */
const AGREEMENT_CODE = "EAS";
const COMMUNITY_INCOME_CODE = "ECI";
const NOTARY_CODE = "EN";

/*
 * Box 3's codes. "EAS": the income is exempt under a social security agreement.
 * "ECI": community income of a business the other spouse carried on, and "no
 * other income subject to self-employment tax", so no Schedule SE files. "EN":
 * notary fees; "If you did have other earnings of $400 or more subject to
 * self-employment tax, check box 3 and enter "EN" and the amount of your net
 * profit", which is when Schedule SE files.
 */
function otherCodes(answers: SelfEmploymentTaxAnswers, scheduleSEFiles: boolean): string[] {
  const codes: string[] = [];
  if (answers.socialSecurityAgreementExempt === true) codes.push(AGREEMENT_CODE);
  if (answers.exemptCommunityIncome === true && !scheduleSEFiles) codes.push(COMMUNITY_INCOME_CODE);
  if (answers.notaryNetProfit !== undefined) {
    codes.push(
      scheduleSEFiles ? `${NOTARY_CODE} ${formatDollars(answers.notaryNetProfit)}` : NOTARY_CODE,
    );
  }
  return codes;
}

/* Some answer makes a box depend on whether Schedule SE files. */
const needsScheduleSE = (answers: SelfEmploymentTaxAnswers): boolean =>
  answers.form4361Approved === true ||
  answers.exemptCommunityIncome === true ||
  answers.notaryNetProfit !== undefined;

/*
 * Box 1: "If you filed Form 4361, received IRS approval, and had no other income
 * subject to self-employment tax": no Schedule SE files. Box 2: "If you filed
 * Form 4029 and received IRS approval". Undefined while Schedule SE's must-file
 * answer is open and a box depends on it.
 */
export function lineFourExemptions(
  answers: SelfEmploymentTaxAnswers,
  scheduleSEFiles: boolean | undefined,
): LineFourExemptions | undefined {
  if (scheduleSEFiles === undefined && needsScheduleSE(answers)) return undefined;
  const files = scheduleSEFiles === true;
  const form4361 = answers.form4361Approved === true && !files;
  const form4029 = answers.form4029Approved === true;
  const codes = otherCodes(answers, files);
  return {
    form4361: form4361 ? true : undefined,
    form4029: form4029 ? true : undefined,
    other: codes.length > 0 ? true : undefined,
    otherText: codes.length > 0 ? codes.join("; ") : undefined,
    anyBox: form4361 || form4029 || codes.length > 0,
    notaryOnScheduleSE: answers.notaryNetProfit !== undefined && files,
  };
}
