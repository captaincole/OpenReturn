/* The federal amounts FTB 3526 reads: the Form 4952 election (line 4e) and deduction (line 9). */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank } from "../../../money.js";

/* A binding of any form reads another form's lines through this part of its accessor. */
type CrossFormReader = { readonly [crossFormFieldId: string]: unknown };

/*
 * The net capital gain part of the federal election: Form 4952 line 4g "is
 * generally treated as being attributable first to net capital gain from
 * property held for investment (line 4e), and then to qualified dividends"
 * (irs-4952-form-2025::sec::line-4g::b03). Qualified dividends are already in
 * FTB 3526 line 4a, so only that part carries over. Undefined with no election.
 */
export function federalElectedNetCapitalGain(form: CrossFormReader): number | undefined {
  const line4g = numberOrBlank(form["form-4952.0.line.4g_elected_investment_income"]);
  if (line4g === undefined) return undefined;
  const line4e = numberOrBlank(form["form-4952.0.line.4e_smaller_net_gain_or_capital_gain"]) ?? 0;
  return Math.min(line4g, line4e);
}

/*
 * Line 9, "the amount from federal Form 4952, line 8": the federal deduction is
 * Schedule A line 9, which is Form 4952 line 8 or, under the federal Who Must
 * File exception, the interest paid; without a Schedule A the Form 4952 line
 * itself. With no federal deduction at all (Form 4952 does not file and
 * Schedule A line 9 is blank), the line is 0, so line 10 and Schedule CA line 9
 * column C still take a California-only deduction (ca-3526-inst-2025::sec::line-10::b01).
 * Blank while Form 4952 files and its line 8 waits.
 */
export function federalInvestmentInterestDeduction(
  form: CrossFormReader,
  info: BaseFilingInfo,
): number | undefined {
  const scheduleA = numberOrBlank(form["schedule-a.0.line.9_investment_interest"]);
  if (scheduleA !== undefined) return scheduleA;
  const form4952 = numberOrBlank(form["form-4952.0.line.8_investment_interest_deduction"]);
  if (form4952 !== undefined) return form4952;
  return info.mustFile?.["form-4952"]?.value === true ? undefined : 0;
}
