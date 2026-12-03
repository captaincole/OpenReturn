/* Form 8889 Part II, HSA distributions, for one holder. Block ids are in irs-8889-inst-2025. */

import { isUnsupported } from "../../lineAmount.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import type { HsaHolder } from "./filingInfo.js";
import { line17bTax, twentyPercentSubject } from "./lines.js";
import type { Form8889 } from "./types.js";

type Lines = { [K in keyof Form8889]?: Form8889[K] | Unsupported };

/*
 * Line 15: "distributions from your HSA that were used to pay you for qualified
 * medical expenses" (::line-15::b01): all of line 14c when every distribution
 * did, else the stated part, never more than line 14c ("Any part of a
 * distribution not used to pay qualified medical expenses is includible",
 * ::distributions-from-an-hsa::b01). Blank while an answer is missing
 * (missing.ts asks for it), with none, or with a stated part of 0.
 */
function line15(holder: HsaHolder, line14c: number): number | undefined {
  if (holder.distributionsAllQualified === true) return line14c;
  if (holder.distributionsAllQualified !== false) return undefined;
  const paid = roundDollars(holder.qualifiedMedicalExpensesPaid);
  return paid !== undefined && paid > 0 ? Math.min(paid, line14c) : undefined;
}

/* Lines 14a to 16. Line 14c and line 16 print 0 with no distribution, as they did before. */
function distributionLines(holder: HsaHolder): Lines {
  const line14a = roundDollars(holder.distributionsTotal);
  const line14b = roundDollars(holder.rolledOverOrExcessWithdrawn);
  const line14c = sum(line14a, line14b === undefined ? 0 : -line14b);
  const qualified = line15(holder, line14c);
  return {
    "0.line.14a_total_distributions": line14a,
    "0.line.14b_distributions_rolled_over": line14b,
    "0.line.14c_subtract_14b_from_14a": line14c,
    "0.line.15_qualified_medical_expenses": qualified,
    "0.line.16_taxable_hsa_distributions": atLeast(
      0,
      sum(line14c, qualified === undefined ? 0 : -qualified),
    ),
  };
}

/* Line 16, the taxable distributions. */
export function line16Of(holder: HsaHolder): number {
  const value = distributionLines(holder)["0.line.16_taxable_hsa_distributions"];
  return typeof value === "number" ? value : 0;
}

/*
 * Lines 17a and 17b (::lines-17a-and-17b::b01,
 * ::exceptions-to-the-additional-20-tax::b01); both blank while an answer they
 * need (the date of birth, the disability answer) is missing.
 */
function additionalTax(holder: HsaHolder, line16: number): Lines {
  const { age65, disabled } = holder;
  const waits =
    line16 > 0 && (age65 === undefined || (age65 !== "before_year" && disabled === undefined));
  if (waits) return {};
  const { subject, excepted } = twentyPercentSubject(line16, {
    age65: age65 ?? "not_reached",
    disabled: disabled === true,
    taxableBeforeException: holder.taxableBeforeException,
  });
  return {
    "0.line.17a_exception_to_additional_tax": excepted ? true : undefined,
    "0.line.17b_additional_20pct_tax": subject === undefined ? undefined : line17bTax(subject),
  };
}

/* Part II. */
export function partTwo(holder: HsaHolder): Lines {
  const lines = distributionLines(holder);
  const line16 = lines["0.line.16_taxable_hsa_distributions"];
  const taxable = typeof line16 === "number" && !isUnsupported(line16) ? line16 : 0;
  return { ...lines, ...additionalTax(holder, taxable) };
}
