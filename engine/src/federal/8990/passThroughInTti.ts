/*
 * The K-1 losses of lines 12 and 7 as far as tentative taxable income took
 * them (law audit 8990-F22): "Do not include amounts that were not taken into
 * account in tentative taxable income on line 6"
 * (irs-8990-inst-2025::sec::additions-lines-7-through-16::b01), and line 7's
 * additions are "limited to the amount the additional item affected tentative
 * taxable income" (::line-7::b01). Two limits take part of a K-1 loss before
 * line 6: the $3,000 limit on a net capital loss (Form 1040 line 7a), and the
 * excess business loss that Form 461 adds back (Schedule 1 line 8p). Line 22
 * does not change: line 17 is what the other lines leave (lines.ts).
 */

import { roundDollars, sum } from "../../money.js";
import type { PassThroughOnReturn } from "./filingInfo.js";

type Read = Record<string, unknown>;

const number = (value: unknown) => (typeof value === "number" ? value : undefined);

/* Line 12 (the K-1 losses in tentative taxable income) and line 7's own net capital loss. */
export interface PassThroughInTti {
  line12: number;
  ownCapitalLoss: number;
}

/*
 * The capital losses tentative taxable income took: every capital gain, and
 * the net capital loss line 7a deducts. With a net loss on line 7a the K-1's
 * capital losses and the taxpayer's own net capital loss share what was taken.
 *
 * DECISION (2026-12-11, by the author, 8990-2): how a net capital loss limited
 * to $3,000 is split between a K-1's capital losses (line 12) and the
 * taxpayer's own (line 7). Text A: line 12 takes "any amount of loss or
 * deduction items from pass-through entities" (line-12::b01). Text B: "Do not
 * include amounts that were not taken into account in tentative taxable
 * income" (additions-lines-7-through-16::b01). Schedule D nets every gain and
 * loss before the limit, and no text says which loss the $3,000 and the gains
 * absorb. The engine follows Text B and splits what was taken in proportion to
 * the losses: the K-1's capital losses, and the taxpayer's own net capital
 * loss (Schedule D line 16 less the K-1's net capital items). One rule the same
 * way every time (docs/rule-decisions.md, principles).
 */
function capitalSplit(
  form: Read,
  passThrough: PassThroughOnReturn | undefined,
): { line12: number; ownCapitalLoss: number } | undefined {
  const line7a = number(form["form-1040.line.7a"]) ?? 0;
  const k1Losses = passThrough?.capitalLossItems ?? 0;
  const deducted = line7a < 0 ? -line7a : 0;
  if (k1Losses === 0 || deducted === 0) return { line12: k1Losses, ownCapitalLoss: deducted };
  const combined = number(form["schedule-d.1.line.16_combined_gain_loss"]);
  if (combined === undefined) return undefined;
  const k1Gains = passThrough?.capitalGainItems ?? 0;
  const own = combined - (k1Gains - k1Losses);
  const losses = k1Losses + Math.max(0, -own);
  const taken = k1Gains + Math.max(0, own) + deducted;
  const k1Taken = roundDollars((k1Losses * taken) / losses);
  return { line12: k1Taken, ownCapitalLoss: own < 0 ? taken - k1Taken : 0 };
}

/*
 * The K-1's other losses less the excess business loss Form 461 adds back,
 * when they are the only business losses that limit cuts: the excess is "the
 * amount by which the total deductions ... from your trades or businesses are
 * more than your total gross income or gains from your trades or businesses,
 * plus the threshold amount", and "Losses from sales or exchanges of capital
 * assets are not included" (irs-461-inst-2025::sec::who-must-file::b02). With
 * no other business loss the excess comes out of the K-1's. Next to another
 * business loss outside the limit (line 7) no text splits it: a gap.
 */
function ordinaryInTti(
  form: Read,
  passThrough: PassThroughOnReturn | undefined,
  outsideBusinessLosses: number,
): number | string {
  const ordinary = sum(passThrough?.lossItems) - sum(passThrough?.capitalLossItems);
  const excess = number(form["schedule-1.0.line.8p"]) ?? 0;
  if (ordinary === 0 || excess === 0) return ordinary;
  if (outsideBusinessLosses > 0 || excess > ordinary)
    return "Form 461 adds an excess business loss back (Schedule 1 line 8p) that a K-1 loss shares with another business loss; no text splits it, so the part of the K-1 loss tentative taxable income took (line 12) is not known.";
  return ordinary - excess;
}

/* Lines 12 and 7's parts; a gap's reason, or undefined while Schedule D waits. */
export function passThroughInTti(
  form: Read,
  passThrough: PassThroughOnReturn | undefined,
  outsideBusinessLosses: number,
): PassThroughInTti | string | undefined {
  const ordinary = ordinaryInTti(form, passThrough, outsideBusinessLosses);
  if (typeof ordinary === "string") return ordinary;
  const capital = capitalSplit(form, passThrough);
  if (capital === undefined) return undefined;
  return {
    line12: roundDollars(ordinary + capital.line12),
    ownCapitalLoss: capital.ownCapitalLoss,
  };
}
