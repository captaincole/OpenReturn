/*
 * The child's return as Form 8615 reads it: the amounts line 1 and the later
 * lines take from the child's Form 1040 and Schedule 1. Every read is by full
 * field id, so Form 1040 line 16 and Who Must File can call it with their own
 * accessors.
 */

import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { netLongTermGain } from "../1040/qdcgInputs.js";
import type { Form8615EarnedIncome } from "./filingInfo.js";
import type { PreferentialParts } from "./lines.js";
import { childSpecialGains } from "./scheduleDTax.js";

/* Any form's accessor: these functions read fields by their full id only. */
export type Accessor = { readonly [fieldId: string]: unknown };

const amount = (form: Accessor, id: string) => numberOrBlank(form[id]) ?? 0;

/* "not more than 30% of the child's share of the net profits" (irs-8615-inst-2025::sec::line-1::b01). */
const NET_PROFIT_SHARE = 0.3;

const SEVERAL_BUSINESSES =
  "Line 1: capital is a material income-producing factor in a business of a child with more than one business or farm. The 30% limit applies to each business's net profit after its own part of the deduction for one-half of self-employment tax (irs-8615-inst-2025::sec::line-1::b01), and the engine figures that deduction only for all businesses together (Schedule 1 line 15).";

/*
 * Earned income from the child's business and farm (::line-1::b01, ::b02;
 * ::alternate-worksheet-for-form-8615-line-1::b01, line D: a loss counts as
 * zero). Where capital is a material income-producing factor, a reasonable
 * allowance for the child's services, at most 30% of the net profit after the
 * deduction for one-half of self-employment tax (Schedule 1 line 15); the
 * limit does not apply with no net profit (usc-26-2025::sec::s911::d-2,
 * cfr-26-2025::sec::s1.911-3::b-2). Otherwise all of the profit.
 */
function businessEarnedIncome(
  form: Accessor,
  answers: Form8615EarnedIncome | undefined,
): number | Unsupported {
  const profit = sum(
    atLeast(0, amount(form, "schedule-1.0.line.3")),
    atLeast(0, amount(form, "schedule-1.0.line.6")),
  );
  const capital = answers?.capitalMaterial;
  if (capital === undefined || profit === 0) return profit;
  if (capital.businesses > 1) return unsupported(SEVERAL_BUSINESSES);
  const netProfit = atLeast(0, profit - amount(form, "schedule-1.1.line.15"));
  const limit = roundDollars(netProfit * NET_PROFIT_SHARE);
  return Math.min(atLeast(0, capital.servicesAllowance), limit);
}

/*
 * The Alternate Worksheet's line B: each self-employment loss and the net
 * operating loss deduction, as positive numbers. Schedule 1 line 8a holds the
 * deduction as a positive amount that line 9 subtracts
 * (federal/schedule-1/nolDeduction.ts).
 */
function alternateWorksheetLosses(form: Accessor): number {
  return sum(
    atLeast(0, -amount(form, "schedule-1.0.line.3")),
    atLeast(0, -amount(form, "schedule-1.0.line.6")),
    atLeast(0, amount(form, "schedule-1.0.line.8a")),
  );
}

/*
 * The child's return as the form reads it; undefined while a line it needs is
 * blank; unsupported when line 1's earned income cannot be figured.
 */
export function childReturn(form: Accessor, answers: Form8615EarnedIncome | undefined) {
  const totalIncome = numberOrBlank(form["form-1040.line.9"]);
  const agi = numberOrBlank(form["form-1040.line.11b"]);
  const taxableIncome = numberOrBlank(form["form-1040.line.15"]);
  const deductions = numberOrBlank(form["form-1040.line.12e"]);
  if ([totalIncome, agi, taxableIncome, deductions].includes(undefined)) return undefined;
  const business = businessEarnedIncome(form, answers);
  if (typeof business === "object") return business;
  return {
    totalIncome: totalIncome!,
    adjustedGrossIncome: agi!,
    taxableIncome: taxableIncome!,
    deductions: deductions!,
    // "Earned income also includes any taxable distribution from a qualified disability trust" (::line-1::b02).
    earnedIncome: sum(
      amount(form, "form-1040.line.1z"),
      business,
      answers?.qualifiedDisabilityTrust ?? 0,
    ),
    earlyWithdrawalPenalty: amount(form, "schedule-1.1.line.18"),
    alternateWorksheetLosses: alternateWorksheetLosses(form),
    parts: {
      qualifiedDividends: amount(form, "form-1040.line.3a"),
      netCapitalGain: netLongTermGain(form),
    } satisfies PreferentialParts,
    elected: amount(form, "form-4952.0.line.4g_elected_investment_income") > 0,
    // Schedule D lines 18 and 19 (::line-9::b01, ::line-15::b01).
    specialGains: childSpecialGains(form),
  };
}

export type Child = Exclude<ReturnType<typeof childReturn>, Unsupported | undefined>;
