/*
 * Form 540NR lines 51 to 55: the credits for joint custody head of household
 * (code 170), dependent parent (code 173) and senior head of household (code
 * 163), each on its worksheet, then prorated by the line 38 percentage. The
 * taxpayer's answers are the household credits fact
 * (facts/kinds/caHouseholdCredits.ts); the filing status tests are Schedule P
 * (540)'s (schedule-p/sectionB1.ts), the same texts on both returns. Block
 * ids are in ca-540nr-booklet-2025::sec:: unless named.
 */

import { isUnsupported } from "../../../lineAmount.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { jointCustodyCredit, seniorHouseholdCredit } from "../schedule-p/lines.js";
import { claimsDependentParent, claimsJointCustody } from "../schedule-p/sectionB1.js";
import type { Form540NRFilingInfo } from "./filingInfo.js";
import { gapFor, type Form540NRForm, type Form540NRLine } from "./form540NRBinding.js";
import { custodyWorksheetLine3, proratedHouseholdCredits, ratioDigits } from "./lines.js";
import { exemptionCreditPercentage, exemptionCreditsAfterLimit } from "./tax.js";

/* A credit line: an amount, null with no credit, a gap, or undefined while it waits. */
export type CreditOutcome = number | null | Unsupported | undefined;

export const filesSchedulePNR = (info: Form540NRFilingInfo) =>
  info.mustFile?.["schedule-p-540nr"]?.value === true;

/* The forms lines 31 and 41 take: with one needed, the worksheet's lines 1 and 2 are gaps. */
const TAX_LINE_FORMS = ["form-3800-ca", "form-3803", "schedule-g-1", "form-5870a"];

const positiveOrNull = (amount: number): number | null => (amount > 0 ? amount : null);

/*
 * "If you need to complete Schedule P (540NR) and you claim any of the credits
 * on line 51 through line 53, do not enter an amount on line 51 through line
 * 53. Instead, enter the total amount of these credits from Schedule P
 * (540NR), Part III, Section B1, line 12 through line 14, on Form 540NR, line
 * 55" (::schedule-p-540nr::b01).
 */
const claimedHere = (info: Form540NRFilingInfo, claimed: boolean) =>
  claimed && !filesSchedulePNR(info);

/*
 * Lines 51 and 52: the worksheet (::line-51-credit-for-joint-custody-head-of-household::b01,
 * ::b02; ::line-52-credit-for-dependent-parent-code-173::b01: "use the
 * worksheet for the Credit for Joint Custody Head of Household"). Line 1 takes
 * line 11, or above the AGI limit the AGI Limitation Worksheet's line n: the
 * exemption credits line 39 prorates (tax.ts).
 */
function custodyCredit(form: Form540NRForm, info: Form540NRFilingInfo, claimed: boolean) {
  if (!claimedHere(info, claimed)) return null;
  const gap = gapFor(info, ...TAX_LINE_FORMS);
  if (gap) return gap;
  const line31 = numberOrBlank(form["1.line.31_tax_amount"]);
  const credits = exemptionCreditsAfterLimit(form, info);
  if (isUnsupported(credits)) return credits;
  if (line31 === undefined || typeof credits !== "number") return undefined;
  const line41 = numberOrBlank(form["1.line.41_tax_amount"]) ?? 0;
  return positiveOrNull(jointCustodyCredit(custodyWorksheetLine3(line31, credits, line41)));
}

/*
 * "If you qualify for both the Credit for Joint Custody Head of Household and
 * the Credit for Dependent Parent, you are only allowed to claim one or the
 * other" (::line-51-credit-for-joint-custody-head-of-household::b02): one
 * worksheet, so the same amount; Schedule P (540)'s test takes line 51.
 */
export const jointCustodyOutcome = (form: Form540NRForm, info: Form540NRFilingInfo) =>
  custodyCredit(form, info, claimsJointCustody(info));
export const dependentParentOutcome = (form: Form540NRForm, info: Form540NRFilingInfo) =>
  custodyCredit(form, info, claimsDependentParent(info));

/*
 * Line 53: "Did not have AGI over $98,652 for 2025"; "1. Enter the amount from
 * Form 540NR, line 19 ... 2% ... the result or $1,860, whichever is less"
 * (::line-53-credit-for-senior-head-of-household-code-163::b01, ::b02).
 * The AGI is line 17, AGI from all sources (QUESTIONS.md).
 */
export function seniorHouseholdOutcome(
  form: Form540NRForm,
  info: Form540NRFilingInfo,
): CreditOutcome {
  if (!claimedHere(info, info.caHouseholdCredits?.seniorHeadOfHousehold === true)) return null;
  const line19 = numberOrBlank(form["1.line.19_total_taxable_income"]);
  const line17 = numberOrBlank(form["1.line.17_agi_all_sources"]);
  if (line19 === undefined || line17 === undefined) return undefined;
  return positiveOrNull(seniorHouseholdCredit(line19, line17));
}

const asLine = (outcome: CreditOutcome) => (outcome === null ? undefined : outcome);

export const line51JointCustodyCredit: Form540NRLine<"1.line.51_joint_custody_hoh_credit"> = (
  form,
  info,
) => asLine(jointCustodyOutcome(form, info));
export const line52DependentParentCredit: Form540NRLine<"1.line.52_dependent_parent_credit"> = (
  form,
  info,
) => asLine(dependentParentOutcome(form, info));
export const line53SeniorHouseholdCredit: Form540NRLine<"1.line.53_senior_hoh_credit"> = (
  form,
  info,
) => asLine(seniorHouseholdOutcome(form, info));

const outcomesOf = (form: Form540NRForm, info: Form540NRFilingInfo) => [
  jointCustodyOutcome(form, info),
  dependentParentOutcome(form, info),
  seniorHouseholdOutcome(form, info),
];

/*
 * Line 54: "If you claimed credits on line 51, line 52, or line 53, complete
 * the following worksheet"; Part I: "Enter the percentage amount from line 38
 * here and on Form 540NR, line 54. If more than 1, enter 1.0000"
 * (::line-54-and-line-55::b01, ::part-i::b01). Blank with no credit there.
 */
function line54Percentage(form: Form540NRForm, info: Form540NRFilingInfo): number | undefined {
  const claimed = outcomesOf(form, info).some((outcome) => typeof outcome === "number");
  return claimed ? exemptionCreditPercentage(form) : undefined;
}

export const line54PercentageWholeDigit: Form540NRLine<
  "1.line.54_credit_percentage_whole_digit"
> = (form, info) => {
  const percentage = line54Percentage(form, info);
  return percentage === undefined ? undefined : ratioDigits(percentage).whole;
};
export const line54PercentageDecimalDigits: Form540NRLine<
  "1.line.54_credit_percentage_decimal_digits"
> = (form, info) => {
  const percentage = line54Percentage(form, info);
  return percentage === undefined ? undefined : ratioDigits(percentage).decimals;
};

const SCHEDULE_P_540NR_CREDITS = unsupported(
  "Schedule P (540NR) is completed: line 55 takes its Section B1 lines 12 to 14 (ca-540nr-booklet-2025::sec::schedule-p-540nr::b01), which the engine does not figure on Schedule P (540NR) yet.",
);

const claimsAny = (info: Form540NRFilingInfo) =>
  claimsJointCustody(info) ||
  claimsDependentParent(info) ||
  info.caHouseholdCredits?.seniorHeadOfHousehold === true;

/*
 * Line 55, Part II line 13: the three prorated credits, each up to its cap
 * (::part-ii::b01; lines.ts). A gap or a wait on one line is the line's.
 */
export function line55Outcome(form: Form540NRForm, info: Form540NRFilingInfo): CreditOutcome {
  if (filesSchedulePNR(info) && claimsAny(info)) return SCHEDULE_P_540NR_CREDITS;
  const [jointCustody, dependentParent, seniorHeadOfHousehold] = outcomesOf(form, info);
  const all = [jointCustody, dependentParent, seniorHeadOfHousehold];
  const gap = all.find(isUnsupported);
  if (gap !== undefined) return gap;
  if (all.some((outcome) => outcome === undefined)) return undefined;
  if (all.every((outcome) => outcome === null)) return null;
  const percentage = exemptionCreditPercentage(form);
  if (percentage === undefined) return undefined;
  const amount = (outcome: CreditOutcome) => (typeof outcome === "number" ? outcome : undefined);
  return proratedHouseholdCredits(
    {
      jointCustody: amount(jointCustody),
      dependentParent: amount(dependentParent),
      seniorHeadOfHousehold: amount(seniorHeadOfHousehold),
    },
    percentage,
  );
}

export const line55CreditAmount: Form540NRLine<"1.line.55_credit_amount"> = (form, info) =>
  asLine(line55Outcome(form, info));
