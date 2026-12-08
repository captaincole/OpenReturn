/*
 * Form 540 2EZ lines 26 to 38: use tax, the health coverage penalty, the
 * balances, the contributions, the amount owed, the refund and its direct
 * deposit. Block ids are in ca-540-2ez-booklet-2025::sec::.
 */

import { CA_CONTRIBUTION_CODES, type CaContributionCode } from "../../../facts/index.js";
import { refundAccountOf } from "../../../federal/8888/accounts.js";
import { numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { estimatedUseTax } from "../540/lines.js";
import { balances, depositAmounts, type Balances } from "./balances.js";
import { ftb3514Gap } from "./credits.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZForm, Form540TwoEZLine } from "./form540TwoEZBinding.js";
import { whenQualified } from "./income.js";
import { line18SeniorExemption } from "./lines.js";

/*
 * Line 26: "You are required to enter a number on this line. If the amount due
 * is zero, you must check the applicable box" (line-26-use-tax::b01). When the
 * Estimated Use Tax Lookup Table is elected, adds the lookup table amount for
 * line 16 to any stated worksheet use tax (estimated-use-tax-lookup-table::b02).
 * Otherwise, the stated use tax; 0 when the answer is the zero box's reason alone.
 */
export const line26UseTax: Form540TwoEZLine<"1.line.26_use_tax"> = (form, info) =>
  whenQualified(form, info, () => {
    if (info.ca2EZ?.useTaxLookupTable === true) {
      const line16 = numberOrBlank(form["1.line.16_total_income"]);
      if (line16 === undefined) return undefined;
      return sum(roundDollars(info.useTaxOwed), estimatedUseTax(line16));
    }
    if (typeof info.useTaxOwed === "number") return roundDollars(info.useTaxOwed);
    return info.useTaxZeroReason === undefined ? undefined : 0;
  });

/* The box under line 26, checked only when line 26 is zero: "No use tax is owed" or "paid ... directly to CDTFA". */
export const line26ZeroReason: Form540TwoEZLine<"1.line.26_no_use_tax_owed"> = (form, info) =>
  form["1.line.26_use_tax"] === 0 ? info.useTaxZeroReason : undefined;

/* Line 27's box: "If you and your household had full-year health care coverage, check the box". */
export const line27FullYearCoverage: Form540TwoEZLine<"2.line.27_full_year_health_coverage"> = (
  _,
  info,
) => info.fullYearMEC;

/*
 * Line 27: blank with the box checked ("you do not owe the individual shared
 * responsibility penalty"); otherwise "Enter your individual shared
 * responsibility penalty from form FTB 3853, Part IV, line 1"
 * (line-27-individual-shared-responsibility-isr-penalty::b01). The engine's FTB
 * 3853 reads Form 540 line 17 for the household income, not this form.
 */
const PENALTY_GAP = unsupported(
  "Without full-year coverage the penalty comes from FTB 3853, which the engine figures with Form 540 line 17 only, not yet with Form 540 2EZ line 16.",
);
export const line27Penalty: Form540TwoEZLine<"2.line.27_isr_penalty"> = (form, info) =>
  whenQualified(form, info, () => (info.fullYearMEC === false ? PENALTY_GAP : undefined));

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && (value as Unsupported).unsupported === true;

/*
 * Lines 28 to 36 from lines 21, 25, 26, 27 and 34; blank while one waits. A
 * gap reads as blank, so the gaps of lines 25 and 27 are tested here: each
 * makes every later balance a gap, never an amount that counts it as 0.
 */
function balanceLines(
  form: Form540TwoEZForm,
  info: Form540TwoEZFilingInfo,
): Balances | Unsupported | undefined {
  // Line 27 is blank both with the box checked and while the box waits: wait for the box.
  if (info.fullYearMEC === undefined) return undefined;
  if (info.fullYearMEC === false) return PENALTY_GAP;
  const creditGap = ftb3514Gap(form, info);
  if (creditGap !== undefined) return creditGap;
  const tax = numberOrBlank(form["1.line.21_tax_after_credits"]);
  const payments = numberOrBlank(form["1.line.25_total_payments"]);
  const useTax = numberOrBlank(form["1.line.26_use_tax"]);
  if (tax === undefined || payments === undefined || useTax === undefined) return undefined;
  return balances({
    line21Tax: tax,
    line25Payments: payments,
    line26UseTax: useTax,
    line27Penalty: 0,
    line34Contributions: numberOrBlank(form["3.line.34_total_contributions"]) ?? 0,
  });
}

const balanceLine =
  (key: keyof Balances) => (form: Form540TwoEZForm, info: Form540TwoEZFilingInfo) =>
    whenQualified(form, info, () => {
      const lines = balanceLines(form, info);
      return lines === undefined || isGap(lines) ? lines : lines[key];
    });

export const line28: Form540TwoEZLine<"2.line.28_payments_balance"> = balanceLine("line28");
export const line29: Form540TwoEZLine<"2.line.29_use_tax_balance"> = balanceLine("line29");
export const line30: Form540TwoEZLine<"2.line.30_payments_after_isr_penalty"> =
  balanceLine("line30");
export const line31: Form540TwoEZLine<"2.line.31_isr_penalty_balance"> = balanceLine("line31");
export const line32: Form540TwoEZLine<"2.line.32_overpaid_tax"> = balanceLine("line32");
export const line33: Form540TwoEZLine<"2.line.33_tax_due"> = balanceLine("line33");
export const line35: Form540TwoEZLine<"3.line.35_amount_you_owe"> = balanceLine("line35");
export const line36: Form540TwoEZLine<"3.line.36_refund_or_no_amount_due"> = balanceLine("line36");

/*
 * Codes 400 to 449: the amount the taxpayer gives to the fund (caContributions.ts);
 * blank with none. Code 400 (California Seniors Special Fund) requires age 65+
 * and Senior Exemption Credit eligibility, capped at $153 per eligible senior
 * ($306 combined, R&TC § 18771(a)-(b)).
 */
function contributionAmount(
  code: CaContributionCode,
  form: Form540TwoEZForm,
  info: Form540TwoEZFilingInfo,
): number | undefined {
  const stated = roundDollars(info.ca2EZ?.contributions[code]);
  if (stated === undefined || stated <= 0) return undefined;
  if (code !== 400) return stated;
  const claimed = form["0.header.claimed_as_dependent"];
  if (claimed === undefined) return undefined;
  const limit = line18SeniorExemption(
    numberOrBlank(form["1.line.7_senior_exemption_count"]) ?? 0,
    claimed === true,
  );
  if (limit === undefined) return undefined;
  const amount = stated < limit ? stated : limit;
  return amount > 0 ? amount : undefined;
}

export const contribution =
  (code: CaContributionCode) =>
  (form: Form540TwoEZForm, info: Form540TwoEZFilingInfo): number | undefined =>
    contributionAmount(code, form, info);

/* Line 34: "Add amounts in code 400 through code 449" (line-34-total-contributions::b01); blank with none. */
export const line34: Form540TwoEZLine<"3.line.34_total_contributions"> = (form, info) =>
  sumOrBlank(...CA_CONTRIBUTION_CODES.map((code) => contributionAmount(code, form, info)));

/*
 * The refund to deposit, when there is one: direct deposit is for a refund
 * only. Line 36 on an original return; on an amended return (Schedule X
 * files, the AMENDED box) "only complete the amended Form 540 2EZ through line
 * 36. Next, complete Schedule X. The amount from Schedule X, line 11 is your
 * additional refund amount. This amount will be carried over to your amended
 * Form 540 2EZ and will be entered on line 37 and line 38"
 * (important-information::b02), as Form 540 lines 116 and 117 do
 * (state/ca/540/directDeposit.ts).
 */
const refundOf = (form: Form540TwoEZForm, info: Form540TwoEZFilingInfo) => {
  const amended = info.mustFile?.["schedule-x"]?.value === true;
  const refund = numberOrBlank(
    form[amended ? "schedule-x.0.part1.11_refund" : "3.line.36_refund_or_no_amount_due"],
  );
  return refund !== undefined && refund > 0 ? refund : undefined;
};

const depositOf = (form: Form540TwoEZForm, info: Form540TwoEZFilingInfo) => {
  const refund = refundOf(form, info);
  const first = refundAccountOf(info.ca2EZ?.depositAccount1);
  if (refund === undefined || first === undefined) return undefined;
  const second = refundAccountOf(info.ca2EZ?.depositAccount2);
  return { first, second, ...depositAmounts(refund, first.amount, second !== undefined) };
};

/* Line 37: the first account, for all or part of the refund. */
export const line37Type: Form540TwoEZLine<"3.line.37_account_type"> = (form, info) =>
  depositOf(form, info)?.first.accountType;
export const line37Routing: Form540TwoEZLine<"3.line.37_routing_number"> = (form, info) =>
  depositOf(form, info)?.first.routingNumber;
export const line37Account: Form540TwoEZLine<"3.line.37_account_number"> = (form, info) =>
  depositOf(form, info)?.first.accountNumber;
export const line37Amount: Form540TwoEZLine<"3.line.37_direct_deposit_amount"> = (form, info) =>
  depositOf(form, info)?.line37;

/* Line 38: the second account takes the rest; blank when nothing is left for it. */
const secondOf = (form: Form540TwoEZForm, info: Form540TwoEZFilingInfo) => {
  const deposit = depositOf(form, info);
  return deposit?.line38 === undefined ? undefined : deposit;
};
export const line38Type: Form540TwoEZLine<"3.line.38_secondary_account_type"> = (form, info) =>
  secondOf(form, info)?.second?.accountType;
export const line38Routing: Form540TwoEZLine<"3.line.38_secondary_routing_number"> = (form, info) =>
  secondOf(form, info)?.second?.routingNumber;
export const line38Account: Form540TwoEZLine<"3.line.38_secondary_account_number"> = (form, info) =>
  secondOf(form, info)?.second?.accountNumber;
export const line38Amount: Form540TwoEZLine<"3.line.38_secondary_direct_deposit_amount"> = (
  form,
  info,
) => secondOf(form, info)?.line38;
