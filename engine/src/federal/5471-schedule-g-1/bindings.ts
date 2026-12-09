/*
 * Schedule G-1 (Form 5471), one copy per cost sharing arrangement
 * (arrangements.ts, spec.ts). The header comes from the Form 5471 the
 * schedule is attached to; the lines come from the arrangement's answers.
 * A copy whose answers are not stated prints the header and blank lines, and
 * the form waits for the part fact (resolveInfo.ts).
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import {
  PLATFORM_CONTRIBUTION_PRICING_METHODS,
  type CostSharingArrangement,
  type PlatformContributionPricingMethod,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { noBox, percentText, yesBox } from "../5471/copy.js";
import { filerName, filerSsn } from "../5471/printed.js";
import { descriptionRow } from "../8886/copy.js";
import type { ScheduleG1Copy } from "./arrangements.js";
import type { Form5471ScheduleG1FilingInfo } from "./filingInfo.js";
import {
  allocatedIntangibleDevelopmentCosts,
  DESCRIPTION_ROW_WIDTH,
  DESCRIPTION_ROWS,
  hasMultipleRabShares,
  hasPerPeriodPlatformContributions,
  platformContributionShare,
  platformContributionShareFromPeriods,
  RAB_SHARE_MAX,
  RAB_SHARE_MIN,
  rabShareAtYearEnd,
  sharesAreValid,
  totalIntangibleDevelopmentCosts,
} from "./lines.js";
import type { Form5471ScheduleG1 } from "./types.js";

type Info = Form5471ScheduleG1FilingInfo;
type Fn = BindingFn<Form5471ScheduleG1, Info, keyof Form5471ScheduleG1>;
type FormBindings = Partial<{
  [K in keyof Form5471ScheduleG1]: BindingFn<Form5471ScheduleG1, Info, K>;
}>;

const copyOf = (info: Info): ScheduleG1Copy | undefined =>
  info.form5471ScheduleG1?.copies[info.form5471ScheduleG1CopyIndex ?? 0];

/* A header field: blank with no copy. */
const fromCopy =
  (pick: (copy: ScheduleG1Copy, info: Info) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/* A line: blank while the arrangement's answers are not stated. */
const fromArrangement =
  (pick: (arrangement: CostSharingArrangement) => unknown): Fn =>
  (_, info) => {
    const arrangement = copyOf(info)?.arrangement;
    return arrangement === undefined ? undefined : (pick(arrangement) as never);
  };

const INVALID_SHARE = unsupported(
  "A stated RAB share is outside 0% to 100%; the engine cannot figure the line from it.",
);

/* Line 1: the description over the four rows. */
function descriptionBindings(): Record<string, Fn> {
  const layout = { width: DESCRIPTION_ROW_WIDTH, rowCount: DESCRIPTION_ROWS, line: "1" };
  const out: Record<string, Fn> = {};
  for (let row = 1; row <= DESCRIPTION_ROWS; row++) {
    out[`0.line.1_csa_description_row_${row}`] = fromArrangement((arrangement) =>
      descriptionRow(arrangement.description?.trim() || undefined, row, layout),
    );
  }
  return out;
}

/* Line 5c: the boxes of the methods selected, after a "Yes" on line 5a (irs-5471-inst-2025::sec::schedule-g-1::b04). */
const METHOD_FIELDS: Record<PlatformContributionPricingMethod, string> = {
  comparable_uncontrolled_transaction: "0.line.5c_comparable_uncontrolled_transaction",
  income: "0.line.5c_income_method",
  acquisition_price: "0.line.5c_acquisition_price_method",
  market_capitalization: "0.line.5c_market_capitalization_method",
  residual_profit_split: "0.line.5c_residual_profit_split_method",
  unspecified: "0.line.5c_unspecified_method",
};

function methodBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (const method of PLATFORM_CONTRIBUTION_PRICING_METHODS) {
    out[METHOD_FIELDS[method]] = fromArrangement((arrangement) =>
      arrangement.platformContributions === true &&
      (arrangement.pricingMethods ?? []).includes(method)
        ? true
        : undefined,
    );
  }
  return out;
}

/* Line 4 (irs-5471-inst-2025::sec::schedule-g-1::b02): the share applied at the end of the year. */
function line4(arrangement: CostSharingArrangement) {
  const periods = arrangement.periods ?? [];
  if (!sharesAreValid(periods)) return INVALID_SHARE;
  return percentText(rabShareAtYearEnd(periods));
}

/* Line 5b (::schedule-g-1::b03; 26 CFR 1.482-7(e)(1)(i)): the PCT-date RAB share of the platform contributions' present value, after a "Yes". */
function line5b(arrangement: CostSharingArrangement) {
  if (arrangement.platformContributions !== true) return undefined;
  if (arrangement.presentValueStatementAttached === true) {
    return unsupported(
      "A present value cannot be estimated for one or more platform contribution transactions, so a statement of the reasons goes with line 5b; the engine writes no statement.",
    );
  }
  const periods = arrangement.periods ?? [];
  if (!sharesAreValid(periods)) return INVALID_SHARE;
  if (hasPerPeriodPlatformContributions(periods)) {
    return platformContributionShareFromPeriods(periods);
  }
  const presentValue = arrangement.platformContributionsPresentValue;
  if (presentValue === undefined) return undefined;
  const pctShare = arrangement.platformContributionsRabSharePercentage;
  if (pctShare !== undefined) {
    if (pctShare < RAB_SHARE_MIN || pctShare > RAB_SHARE_MAX) return INVALID_SHARE;
    return platformContributionShare(presentValue, pctShare);
  }
  if (hasMultipleRabShares(periods)) {
    return unsupported(
      "The RAB share changed during the tax year, and neither a PCT-date RAB share nor per-period platform contributions are stated: Regulations section 1.482-7(e)(1)(i) prohibits recomputing a PCT's RAB share using a later year-end share.",
    );
  }
  const share = rabShareAtYearEnd(periods);
  if (share === undefined) return undefined;
  return platformContributionShare(presentValue, share);
}

/* Line 6b (::schedule-g-1::b05): with the election, a statement goes with Form 5471. */
function line6b(arrangement: CostSharingArrangement) {
  if (arrangement.stockCompensationElection === true) {
    return unsupported(
      "The stock-based compensation election of Regulations section 1.482-7(d)(3)(iii)(B) or Notice 2005-99 needs a statement with Form 5471 that explains it and gives the amount; the engine writes no statement.",
    );
  }
  return roundDollars(arrangement.identifiedStockCompensation);
}

/* Lines 7a and 7b (::schedule-g-1::b06): blank until the periods are stated. */
function line7(arrangement: CostSharingArrangement, allocated: boolean) {
  const periods = arrangement.periods ?? [];
  if (periods.length === 0) return undefined;
  if (!allocated) return totalIntangibleDevelopmentCosts(periods);
  if (!sharesAreValid(periods)) return INVALID_SHARE;
  return allocatedIntangibleDevelopmentCosts(periods);
}

const bindings: Record<string, Fn> = {
  // The header (irs-5471-inst-2025::sec::schedule-g-1::b02): the filer and the corporation of the Form 5471.
  "0.header.filer_name": fromCopy((copy, info) => filerName(copy.corporation, info)),
  "0.header.filer_identifying_number": fromCopy((copy, info) => filerSsn(copy.corporation, info)),
  "0.header.foreign_corporation_name": fromCopy((copy) => copy.corporation.fact.name),
  "0.header.foreign_corporation_ein": fromCopy((copy) => copy.corporation.fact.ein),
  // "If applicable, use the reference ID number shown on Form 5471, page 1, item 1b(2)."
  "0.header.reference_id_number": fromCopy((copy) => copy.corporation.fact.referenceId),
  ...descriptionBindings(),
  "0.line.2_became_participant_yes": fromArrangement((each) => yesBox(each.becameParticipant)),
  "0.line.2_became_participant_no": fromArrangement((each) => noBox(each.becameParticipant)),
  "0.line.3_csa_before_2009_yes": fromArrangement((each) => yesBox(each.inEffectBefore2009)),
  "0.line.3_csa_before_2009_no": fromArrangement((each) => noBox(each.inEffectBefore2009)),
  "0.line.4_share_anticipated_benefits": fromArrangement(line4),
  "0.line.5a_platform_contributions_yes": fromArrangement((each) =>
    yesBox(each.platformContributions),
  ),
  "0.line.5a_platform_contributions_no": fromArrangement((each) =>
    noBox(each.platformContributions),
  ),
  "0.line.5b_platform_contributions_present_value": fromArrangement(line5b),
  ...methodBindings(),
  // Line 6a: absent means the filer claimed none (QUESTIONS.md).
  "0.line.6a_stock_comp_deductions_filer": fromArrangement((each) =>
    roundDollars(each.filerStockCompensationDeductions ?? 0),
  ),
  "0.line.6b_stock_comp_deductions_csa": fromArrangement(line6b),
  "0.line.6c_unidentified_stock_comp_yes": fromArrangement((each) =>
    yesBox(each.unidentifiedStockCompensation),
  ),
  "0.line.6c_unidentified_stock_comp_no": fromArrangement((each) =>
    noBox(each.unidentifiedStockCompensation),
  ),
  "0.line.7a_intangible_development_costs": fromArrangement((each) => line7(each, false)),
  "0.line.7b_costs_allocable_foreign_corp": fromArrangement((each) => line7(each, true)),
};

export function register(): void {
  defineForm<Form5471ScheduleG1, Form5471ScheduleG1FilingInfo>("form-5471-schedule-g-1", {
    bindings: bindings as FormBindings,
  });
}
