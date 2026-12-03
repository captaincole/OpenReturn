/*
 * Schedule P (540NR)'s `filesWhenItsLines` (spec.ts; the mechanism is
 * filesWhenItsLines.ts at the engine's root). "Complete Schedule P (540NR) to
 * see if AMT applies to you. Attach it to your Form 540NR only if any of the
 * following apply" (ca-540nr-sched-p-inst-2025::sec::b-who-must-file::b01):
 * - "You have AMT": line 45 above 0. While line 45 waits only on the AMTI
 *   exclusion, it is refigured without one, the most AMT it can show.
 * - "You have credits that are reported in Part III, Section A1": line 5.
 * - "The total of Part I, line 7 through line 13 is negative and you would be
 *   liable for AMT without taking those lines into account": line 45
 *   refigured by the bindings with lines 7 to 13 and their California parts
 *   (lines 29a to 29r) left out.
 * - "Schedule P (540NR), Part I, line 21 is more than Part II, line 22, and
 *   you have one or more adjustments on Part I, line 4 or line 7 through line 13l."
 * The tests are Schedule P (540)'s (schedule-p/whoFilesByLines.ts), read on
 * this schedule's lines, except AMT, which this schedule figures on its own
 * lines 25 to 45. The credits filed from facts (more than two, Sections A2
 * and C) are the resolver's (resolveInfo.ts). Law audit: the sister fix of
 * Schedule P (540), schedule-p-F2.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { LineLookup, LinesVerdict } from "../../../filesWhenItsLines.js";
import { numberOrBlank, sum } from "../../../money.js";
import { rdpLinesVerdict } from "../schedule-p/rdpWhoFiles.js";
import {
  adjustmentsOverExemption,
  firstOf,
  sectionA1Credit,
} from "../schedule-p/whoFilesByLines.js";
import { SCHEDULE_P_540NR_BINDINGS } from "./bindings.js";
import type { ScheduleP540NRFilingInfo } from "./filingInfo.js";
import { fullIdOnThisReturn } from "./fromScheduleP.js";
import type { ScheduleP540NR } from "./types.js";

type Info = ScheduleP540NRFilingInfo;
/* A line's amount; "gap" for an engine gap; undefined while it waits or is blank. */
type Amount = number | "gap" | undefined;

const FORM_PREFIX = "schedule-p-540nr.";
const fullId = (fieldId: string) =>
  fieldId.startsWith("form-") || fieldId.startsWith("schedule-")
    ? fieldId
    : `${FORM_PREFIX}${fieldId}`;
const LINE_45 = "1.line.45_alternative_minimum_tax";

const LINES_7_TO_13 = [
  "0.line.7_investment_interest_adjustment",
  "0.line.8_post_1986_depreciation",
  "0.line.9_adjusted_gain_loss",
  "0.line.10_iso_cqso",
  "0.line.11_passive_activities_adjustment",
  "0.line.12_estate_trust_beneficiaries",
  "0.line.13_other_adjustments_total",
];
/* Their California parts, and line 34e, which copies line 7. */
const CALIFORNIA_PARTS_OF_7_TO_13 = [
  "1.line.29a_investment_interest_expense",
  "1.line.29b_post_1986_depreciation",
  "1.line.29c_adjusted_gain_loss",
  "1.line.29d_iso_cqso",
  "1.line.29e_passive_activities",
  "1.line.29f_estate_trust_beneficiaries",
  "1.line.29g_circulation_expenditures",
  "1.line.29h_depletion",
  "1.line.29i_installment_sales",
  "1.line.29j_intangible_drilling_costs",
  "1.line.29k_long_term_contracts",
  "1.line.29l_loss_limitations",
  "1.line.29m_mining_costs",
  "1.line.29n_patrons_adjustment",
  "1.line.29o_pollution_control_facilities",
  "1.line.29p_research_experimental",
  "1.line.29q_tax_shelter_farm_activities",
  "1.line.29r_related_adjustments",
  "1.line.34e_investment_interest_adjustment",
];
/* The lines refigured, in order, up to line 45. */
const REFIGURED_TO_LINE_45 = [
  "0.line.14_total_adjustments_preferences",
  "0.line.19_combine_lines_14_through_18",
  "0.line.20_amt_nol_deduction",
  "0.line.21_alternative_minimum_taxable_income",
  "1.line.22_exemption_amount",
  "1.line.23_amti_less_exemption",
  "1.line.24_total_tentative_minimum_tax",
  "1.line.28_combine_lines_25_through_27",
  "1.line.29_adjustments_preferences_total",
  "1.line.30_combine_lines_28_and_29",
  "1.line.31_california_amt_nol_deduction",
  "1.line.32_california_amt_agi",
  "1.line.34_itemized_deductions_part1_total",
  "1.line.35_total_amt_itemized_deductions",
  "1.line.36_total_amti",
  "1.line.37_total_amt_agi",
  "1.line.38_amt_itemized_deduction_percentage",
  "1.line.39_prorated_amt_itemized_deductions",
  "1.line.40_california_amti",
  "1.line.41_total_tmt",
  "1.line.42_california_amt_rate",
  "1.line.43_california_tmt",
  LINE_45,
];

const isGapValue = (value: unknown) => typeof value === "object" && value !== null;

function amountOf(lines: LineLookup, fieldId: string): Amount {
  const result = lines(fullId(fieldId));
  if (result === undefined) return undefined;
  if (result.ok) return numberOrBlank(result.value);
  // A line blank behind a gap is as unknown as the gap: the schedule files and shows it.
  return result.unsupported === true || result.behindGap !== undefined ? "gap" : undefined;
}

/* A settled line the bindings read that is a gap, or blank behind one (gapsOnRead.ts). */
function passesGap(lines: LineLookup, id: string): boolean {
  const result = lines(id);
  if (result === undefined || result.ok) return false;
  return result.behindGap !== undefined || (result.unsupported === true && !result.assumedNone);
}

/*
 * The lines as the bindings read them, with some lines replaced. A read of a
 * line that is a gap, or blank behind one, sets `gap`: the refigured line
 * would be blank behind it, as the engine marks it.
 */
function viewOf(
  lines: LineLookup,
  replaced: Record<string, unknown>,
  seen: { gap: boolean },
): FormAccessor<ScheduleP540NR> {
  const view = new Proxy(
    {},
    {
      get(_target, key) {
        if (typeof key !== "string") return undefined;
        const id = fullId(key);
        if (Object.hasOwn(replaced, id)) return replaced[id];
        if (passesGap(lines, id)) seen.gap = true;
        const result = lines(id);
        return result?.ok ? result.value : undefined;
      },
    },
  );
  return view as FormAccessor<ScheduleP540NR>;
}

/* Line 45 refigured by the bindings in order, with the lines replaced and the info given. */
function line45Refigured(lines: LineLookup, info: Info, replaced: Record<string, unknown>): Amount {
  const values: Record<string, unknown> = { ...replaced };
  const seen = { gap: false };
  for (const line of REFIGURED_TO_LINE_45) {
    const value = SCHEDULE_P_540NR_BINDINGS[line]!(viewOf(lines, values, seen), info);
    if (isGapValue(value) || seen.gap) return "gap";
    values[fullId(line)] = value;
  }
  return numberOrBlank(values[fullId(LINE_45)]);
}

const verdictOf = (amount: Amount): LinesVerdict => {
  if (amount === "gap") return "gap";
  if (amount === undefined) return "waits";
  return amount > 0 ? "files" : "does_not_file";
};

/* "You have AMT": line 45; while it waits only on the AMTI exclusion, line 45 with none. */
function owesAmt(lines: LineLookup, info: Info): LinesVerdict {
  const line45 = verdictOf(amountOf(lines, LINE_45));
  if (line45 !== "waits" || info.caAmtiExclusionWaits !== true) return line45;
  const most = verdictOf(line45Refigured(lines, { ...info, caAmtiExclusionWaits: false }, {}));
  return most === "files" ? "waits" : most;
}

/* "The total of Part I, line 7 through line 13 is negative and you would be liable for AMT without" them. */
function liableWithoutNegativeLines(lines: LineLookup, info: Info): LinesVerdict {
  const amounts = LINES_7_TO_13.map((line) => amountOf(lines, line));
  if (amounts.includes("gap")) return "gap";
  if (sum(...amounts) >= 0) return "does_not_file";
  const leftOut = [...LINES_7_TO_13, ...CALIFORNIA_PARTS_OF_7_TO_13].map((line) => [
    fullId(line),
    undefined,
  ]);
  return verdictOf(line45Refigured(lines, info, Object.fromEntries(leftOut)));
}

/* Who must file, read from the schedule's lines on the settled return. */
export function scheduleP540NRLinesVerdict(lines: LineLookup, info: Info): LinesVerdict {
  if (info.mustFile?.["form-540nr"]?.value !== true) return "does_not_file";
  // Schedule P (540)'s tests read Schedule P (540) ids: each is this schedule's line of the same amount.
  const asResident: LineLookup = (fieldId) => lines(fullIdOnThisReturn(fieldId));
  const rdp = rdpLinesVerdict(asResident, info);
  if (rdp !== undefined) return rdp;
  return firstOf([
    sectionA1Credit(asResident),
    owesAmt(lines, info),
    adjustmentsOverExemption(asResident, info),
    liableWithoutNegativeLines(lines, info),
  ]);
}
