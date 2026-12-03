/*
 * Line 10 is federal Form 1040 line 7a, so it holds every amount other forms
 * send federal Schedule D. Lines 1 to 3 hold California's amount for each, or
 * the line is a gap: an amount in line 10 and not in line 11 would move to
 * Schedule CA line 7a as a California difference in silence
 * (ca-540-sched-d-face-2025::sec::face-page-4::b02).
 *
 * - Form 6781: California applies "Subchapter P ... relating to capital gains
 *   and losses" (ca-rtc-2025::sec::s18151::text), section 1256 and 1092 among
 *   it, so the federal gain or loss is California's, with one difference: a
 *   loss carried back on line 6, "Federal law allows a deduction for carrybacks
 *   of certain capital losses. California law has no similar provision"
 *   (ftb-pub-1001-2025::sec::capital-gains-or-losses::b04). California keeps
 *   that loss in 2025. One line 1 row with the net amount.
 * - Form 8824: California limits like-kind exchanges to real property only for
 *   a taxpayer whose adjusted gross income is $500,000 or more ($250,000 on an
 *   individual return; ca-rtc-2025::sec::s18031.5::b), and the property given
 *   up can have a California basis of its own (::line-1::b02); the engine has
 *   no California Form 8824. A gap.
 * - Form 8621: a reference to "A foreign corporation" does not apply in
 *   California (ca-rtc-2025::sec::s17024.5::b-8), so a qualified electing
 *   fund's net capital gain is not California's as figured federally. A gap.
 * - Form 8814: "you must report part or all of your child's capital gain
 *   distributions on your Schedule D instead of on form FTB 3803, line 6"
 *   (ca-3803-inst-2025::sec::line-6::b01), and the text does not say how much
 *   (schedule-ca/childIncome.ts CHILD_CAPITAL_GAIN_GAP). A gap.
 */

import { resolve6781Info } from "../../../federal/6781/resolveInfo.js";
import { form8621Feeds } from "../../../federal/8621/totals.js";
import { resolve8814Info } from "../../../federal/8814/resolveInfo.js";
import { sendsToScheduleD } from "../../../federal/8824/receivers.js";
import { resolve8824Info } from "../../../federal/8824/resolveInfo.js";
import { isUnsupported, sumOfSentParts } from "../../../lineAmount.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { CHILD_CAPITAL_GAIN_GAP } from "../schedule-ca/childIncome.js";
import type { Line1Row } from "./lines.js";

export const SECTION_1256_ROW = "Form 6781, section 1256 contracts and straddles";

export const LIKE_KIND_GAP =
  "Form 8824 sends federal Schedule D a like-kind exchange gain or loss. California's can differ (the real-property limit applies only above $500,000 of adjusted gross income, ca-rtc-2025::sec::s18031.5::b; the property's California basis, ca-540-sched-d-inst-2025::sec::line-1::b02), and the engine has no California Form 8824.";

export const QEF_GAIN_GAP =
  "Form 8621 sends federal Schedule D a qualified electing fund's net capital gain. A reference to a foreign corporation does not apply in California (ca-rtc-2025::sec::s17024.5::b-8), and the engine has no California amount for the inclusion.";

/* What the other forms add to line 1: rows, a gap, or a wait. */
export interface OtherSources {
  rows: Line1Row[];
  gap?: string;
  waits: boolean;
}

/* A line 1 row with only column (d) or (e), as the Schedule D-1 row has. */
function netRow(description: string, net: number): Line1Row {
  return {
    description,
    salesPrice: undefined,
    basis: undefined,
    loss: net < 0 ? -net : undefined,
    gain: net > 0 ? net : undefined,
    gap: undefined,
    waits: false,
  };
}

/* Form 6781's net gain or loss to Schedule D, with a loss carried back kept in 2025. */
function section1256(inputs: ResolverInputs): OtherSources {
  const info = resolve6781Info(inputs);
  const plan = info.form6781;
  if (info.mustFile?.["form-6781"]?.value !== true || plan === undefined) {
    return { rows: [], waits: false };
  }
  const federal = sumOfSentParts(plan.scheduleDLine4, plan.scheduleDLine11);
  if (isUnsupported(federal))
    return { rows: [], gap: `Form 6781: ${federal.reason}`, waits: false };
  const carriedBack = plan.line6;
  if (isUnsupported(carriedBack)) {
    return { rows: [], gap: `Form 6781: ${carriedBack.reason}`, waits: false };
  }
  // While line 6 waits for the carryback answer, every line waits (6781/plan.ts): federal is blank.
  if (federal === undefined) {
    const sends = plan.scheduleDLine4 !== "none" || plan.scheduleDLine11 !== "none";
    return { rows: [], waits: sends };
  }
  const net = federal - (carriedBack ?? 0);
  return { rows: net === 0 ? [] : [netRow(SECTION_1256_ROW, net)], waits: false };
}

/* The first form that sends federal Schedule D an amount with no California amount. */
function otherGap(inputs: ResolverInputs): string | undefined {
  if (sendsToScheduleD(resolve8824Info(inputs).form8824Totals)) return LIKE_KIND_GAP;
  if (form8621Feeds(inputs).scheduleDFallback.value) return QEF_GAIN_GAP;
  const child = resolve8814Info(inputs).form8814Totals;
  const childGain = child !== undefined && (child.kind !== "figured" || child.line10 > 0);
  return childGain ? CHILD_CAPITAL_GAIN_GAP : undefined;
}

/* Lines 1 and the totals: what Forms 6781, 8824, 8621 and 8814 add. */
export function otherSources(inputs: ResolverInputs): OtherSources {
  const gap = otherGap(inputs);
  if (gap !== undefined) return { rows: [], gap, waits: false };
  return section1256(inputs);
}
