/*
 * Separate Schedule H (Form 5471), one copy per corporation (spec.ts). The
 * header comes from the corporation's Form 5471; lines 1 to 5e from its
 * schedule_h fact through corporations.ts and lines.ts. While the copy waits
 * for an answer its lines are blank and the fact key is in missingInputs.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { overflowGap } from "../5471/copy.js";
import { filerName, filerSsn } from "../5471/printed.js";
import { printedRate } from "./averageRate.js";
import type { ScheduleHCopy } from "./corporations.js";
import type { Form5471ScheduleHFilingInfo } from "./filingInfo.js";
import {
  ADJUSTMENT_LINES,
  categoryLine,
  line5dDollars,
  type AdjustmentLine,
  type ScheduleHLines,
} from "./lines.js";
import type { Form5471ScheduleH } from "./types.js";

type Fn = BindingFn<Form5471ScheduleH, Form5471ScheduleHFilingInfo, keyof Form5471ScheduleH>;
type FormBindings = Partial<{
  [K in keyof Form5471ScheduleH]: BindingFn<Form5471ScheduleH, Form5471ScheduleHFilingInfo, K>;
}>;

export function copyOf(info: Form5471ScheduleHFilingInfo): ScheduleHCopy | undefined {
  return info.form5471ScheduleH?.[info.form5471ScheduleHCopyIndex ?? 0];
}

const fromCopy =
  (pick: (copy: ScheduleHCopy, info: Form5471ScheduleHFilingInfo) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

const fromLines = (pick: (lines: ScheduleHLines) => unknown): Fn =>
  fromCopy((copy) => (copy.lines === undefined ? undefined : pick(copy.lines)));

/* The field stem of each of lines 2a to 2i (catalog.json). */
const ADJUSTMENT_FIELDS: Record<AdjustmentLine, string> = {
  capitalGains: "2a",
  depreciation: "2b",
  depletion: "2c",
  investmentAllowance: "2d",
  statutoryReserves: "2e",
  inventory: "2f",
  incomeTaxes: "2g",
  currencyGains: "2h",
  other: "2i",
};

function adjustmentBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (const line of ADJUSTMENT_LINES) {
    const stem = ADJUSTMENT_FIELDS[line];
    out[`0.line.${stem}_col_net_additions`] = fromLines((lines) => lines.line2[line].netAddition);
    out[`0.line.${stem}_col_net_subtractions`] = fromLines(
      (lines) => lines.line2[line].netSubtraction,
    );
  }
  return out;
}

/* Lines 5c(iii)(A) to (D) print four sanctioned countries. */
const SECTION_901J_ROWS = ["a", "b", "c", "d"] as const;

/* One 5c(iii) row, or the gap on row (D) when more countries than rows are stated. */
function section901jBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  SECTION_901J_ROWS.forEach((letter, index) => {
    const row = (pick: (amount: { countryCode: string; amount: number }) => unknown): Fn =>
      fromLines((lines) => {
        const rows = lines.section901jCategory;
        const last = index === SECTION_901J_ROWS.length - 1;
        if (last && rows.length > SECTION_901J_ROWS.length) {
          return overflowGap("section 901(j) countries", rows.length, SECTION_901J_ROWS.length);
        }
        const found = rows[index];
        return found === undefined ? undefined : pick(found);
      });
    out[`0.line.5c_iii_${letter}_country_code`] = row((found) => found.countryCode);
    out[`0.line.5c_iii_${letter}_amount`] = row((found) => found.amount);
  });
  return out;
}

/* Line 5d: line 5c at the line 5e rate; the rate's gap when the engine has no rate. */
const line5d: Fn = fromCopy((copy) => {
  if (copy.lines === undefined || copy.rate === undefined) return undefined;
  if (!copy.rate.ok) return unsupported(copy.rate.gap);
  return line5dDollars(copy.lines.line5c, copy.rate.rate);
});

const line5e: Fn = fromCopy((copy) => {
  if (copy.rate === undefined) return undefined;
  return copy.rate.ok ? printedRate(copy.rate.rate) : unsupported(copy.rate.gap);
});

const bindings: Record<string, Fn> = {
  // "The name of the person filing Form 5471 is generally the name of the U.S. person described in the applicable category" (::schedule-h::b01).
  "0.header.filer_name": fromCopy((copy, info) => filerName(copy.form5471, info)),
  "0.header.filer_identifying_number": fromCopy((copy, info) => filerSsn(copy.form5471, info)),
  "0.header.foreign_corporation_name": fromCopy((copy) => copy.form5471.fact.name),
  "0.header.foreign_corporation_ein": fromCopy((copy) => copy.form5471.fact.ein),
  // "If applicable, use the reference ID number shown on Form 5471, page 1, item 1b(2)" (::schedule-h::b02).
  "0.header.reference_id_number": fromCopy((copy) => copy.form5471.fact.referenceId),
  "0.line.1_net_income_foreign_books": fromLines((lines) => lines.line1),
  ...adjustmentBindings(),
  "0.line.3_total_net_additions": fromLines((lines) => lines.line3),
  "0.line.4_total_net_subtractions": fromLines((lines) => lines.line4),
  "0.line.5a_current_earnings_profits": fromLines((lines) => lines.line5a),
  // "DASTM gain or (loss) ... should be entered on line 5b only for foreign corporations that use DASTM" (::line-5b-2::b01).
  "0.line.5b_dastm_gain_or_loss": fromLines((lines) => lines.line5b),
  "0.line.5c_combined_earnings_profits": fromLines((lines) => lines.line5c),
  "0.line.5c_i_general_category": fromLines((lines) => categoryLine(lines.generalCategory)),
  "0.line.5c_ii_passive_category": fromLines((lines) => categoryLine(lines.passiveCategory)),
  ...section901jBindings(),
  "0.line.5d_earnings_profits_usd": line5d,
  "0.line.5e_exchange_rate": line5e,
};

export function register(): void {
  defineForm<Form5471ScheduleH, Form5471ScheduleHFilingInfo>("form-5471-schedule-h", {
    // Keyed by the catalog's field ids (types.ts); the record types the set once for defineForm.
    bindings: bindings as FormBindings,
  });
}
