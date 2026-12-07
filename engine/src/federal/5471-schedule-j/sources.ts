/*
 * The two Schedule J amounts another schedule of the same corporation
 * computes. Each is read from that schedule when it files for the
 * corporation; when it does not (a Category 1a filer files Schedule J but
 * neither Schedule H nor Schedule R), the stated line stays the source.
 *
 * - Line 3: "Enter the current-year E&P (or deficit in E&P) amount from the
 *   applicable line 5c of Schedule H (Form 5471)"
 *   (irs-5471-inst-2025::sec::line-3-4::b01).
 * - Line 9, column (f), of the TOTAL copy (or the only copy): "The total of
 *   all amounts entered in column (d) of Schedule R (Form 5471), must equal
 *   the amount on line 9, column (f)" (irs-5471-inst-2025::sec::line-9-3::b01).
 */

import type { ScheduleJCategory, ScheduleJCategoryCode } from "../../facts/index.js";
import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { scheduleHCopyFor, type ScheduleHCopy } from "../5471-schedule-h/corporations.js";
import { categoryLine, type ScheduleHLines } from "../5471-schedule-h/lines.js";
import { scheduleRColumnDFor } from "../5471-schedule-r/distributions.js";
import { WAITING, type EntryCell } from "./lines.js";

export interface ScheduleJSources {
  /* The corporation's separate Schedule H, when one files: line 3 reads its line 5c. */
  scheduleH?: ScheduleHCopy;
  /* Separate Schedule R's column (d) total, when one files: line 9 column (f) must equal its negative. */
  scheduleR?: { total: number | Unsupported | undefined };
}

export function scheduleJSourcesFor(inputs: ResolverInputs, slug: string): ScheduleJSources {
  return {
    scheduleH: scheduleHCopyFor(inputs, slug),
    scheduleR: scheduleRColumnDFor(inputs, slug),
  };
}

/* The category each re-sourced-by-treaty code is part of on Schedule H, which has no line of its own for it. */
const RE_SOURCED: Partial<Record<ScheduleJCategoryCode, ScheduleJCategoryCode>> = {
  "RBT GEN": "GEN",
  "RBT PAS": "PAS",
};

/* Line 5c(iii)(A) to (D) of the category's sanctioned country; 0 when Schedule H lists none for it. */
const section901jAmount = (lines: ScheduleHLines, country: string | undefined) =>
  sum(
    ...lines.section901jCategory
      .filter((row) => row.countryCode === country)
      .map((row) => row.amount),
  );

/* The line 5c amount of one separate category: 5c(i) general, 5c(ii) passive, 5c(iii) by country. */
function line5cOf(lines: ScheduleHLines, category: ScheduleJCategory): number | undefined {
  if (category.code === "GEN") return lines.generalCategory;
  if (category.code === "PAS") return lines.passiveCategory;
  if (category.code === "901j") return section901jAmount(lines, category.sanctionedCountryCode);
  return undefined;
}

/*
 * Line 3, column (a), of one category from Schedule H. "Schedule H is only
 * prepared for the general, passive, and section 901(j) categories of income"
 * (irs-5471-inst-2025::sec::line-2i::b01): its line 5c(i) holds the general
 * category's re-sourced income too, so a corporation with an RBT category has
 * no line 5c amount for the RBT copy or for the category it is part of.
 *
 * Column (a): a 2025 tax year begins after December 31, 2017, so its current
 * E&P is "E&P described in section 959(c)(3) and earned after the repeal of
 * section 902" (::part-i-accumulated-e-p-of-controlled-foreign::b03).
 * Columns (b) and (c) hold E&P of the years before. A category with no amount
 * on Schedule H leaves line 3 blank, as Schedule H leaves its own line blank
 * (categoryLine). Undefined while Schedule H waits for an answer.
 */
export function line3FromScheduleH(
  scheduleH: ScheduleHCopy,
  category: ScheduleJCategory,
  categories: readonly ScheduleJCategory[],
): EntryCell {
  const reSourced = categories.find((each) => {
    const base = RE_SOURCED[each.code];
    return base !== undefined && (each === category || base === category.code);
  });
  if (reSourced !== undefined) {
    return unsupported(
      `Line 3 comes from separate Schedule H line 5c (irs-5471-inst-2025::sec::line-3-4::b01), which has no line for income re-sourced by treaty (${reSourced.code}): its line 5c(i) or 5c(ii) holds that income with the rest of the category, so neither Schedule J's amount is known.`,
    );
  }
  if (scheduleH.lines === undefined) return WAITING;
  const amount = line5cOf(scheduleH.lines, category);
  return amount === undefined ? undefined : categoryLine(amount);
}
