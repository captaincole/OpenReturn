/*
 * Form 8908's credit as Form 3800 sources: "All others, report this amount on
 * Form 3800, Part III, line 1p" (irs-8908-face-2025::sec::face-page-2::b01).
 * Line 8 is lines 1b to 6b (the taxpayer's own homes) plus line 7 (the K-1s).
 * The K-1 credits already are Form 3800 sources of their own (3800/sources.ts),
 * with each entity's EIN and passive answer, so this adds the own homes only:
 * one source for the homes of each activity's passive answer. Line 1p then
 * equals line 8. A stated line 1p credit is a gap of its own (3800/rows.ts
 * ENGINE_FORM_LINES).
 *
 * The credit lowers the cost of each home (figures.ts). When the engine cannot
 * place that reduction (a sold home's cost of goods sold, an asset that is not
 * on the return), the source is a gap, so the return never takes the credit
 * with a cost the credit should have lowered.
 */

import { businessesBeforeHomeCredits } from "../../facts/kinds/activitiesOnReturn.js";
import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import type { CreditSource } from "../3800/filingInfo.js";
import { isJointForBusinesses } from "../8846/resolveInfo.js";
import { costPlacementGap, energyEfficientHomes, type HomeOnReturn } from "./figures.js";
import { resolve8908Info } from "./resolveInfo.js";

/* Part III line 1p, Form 8908 (3800/rows.ts). */
export const FORM_3800_LINE = "1p";

/*
 * The decision decisions.scope.must_file_8908 = false takes Form 8908 off the
 * return, but the cost of a leased home is lowered from the facts alone
 * (facts/kinds/activitiesOnReturn.ts reads no decision). Until the two agree,
 * line 1p is a gap, so the return never loses the basis and the credit
 * together (as Form 8826 does, 8826/form3800.ts).
 */
const DECISION_CONFLICT_GAP = (key: string) =>
  `The decision decisions.scope.must_file_8908 is false, but the energy efficient home fact ${key} claims the credit, and the cost of the home is lowered by it (irs-8908-inst-2025::sec::part-i-information-about-your::b01). To not claim the credit, remove the fact; to claim it, remove the decision.`;

function gapSource(key: string, reason: string): CreditSource {
  return { credit: { line: FORM_3800_LINE, key, amount: unsupported(reason), passive: false } };
}

/* The homes of one passive answer: the taxpayer's own homes, or one passive activity's. */
const groupOf = (home: HomeOnReturn) =>
  home.value.passive ? `passive|${home.value.passiveActivity?.name ?? ""}` : "nonpassive";

function groupSource(homes: HomeOnReturn[]): CreditSource {
  const { key, value } = homes[0];
  return {
    credit: {
      line: FORM_3800_LINE,
      key,
      amount: sum(...homes.map((home) => home.credit)),
      passive: value.passive,
      activity: value.passive ? value.passiveActivity : undefined,
    },
  };
}

/* The leased homes whose cost the facts lower while the form does not file. */
function conflictSources(inputs: ResolverInputs): CreditSource[] {
  const lowered = energyEfficientHomes(inputs.facts).homes.filter(
    (home) => home.credit !== undefined && home.value.costIn.kind !== "inventory",
  );
  return lowered.map((home) => gapSource(home.key, DECISION_CONFLICT_GAP(home.key)));
}

/* The line 1p sources of the taxpayer's own homes while Form 8908 files, as filed with a figured line 8. */
export function energyEfficientHomeSources(inputs: ResolverInputs): {
  sources: CreditSource[];
  missing: string[];
} {
  const info = resolve8908Info(inputs);
  if (info.mustFile?.["form-8908"]?.value !== true) {
    return { sources: conflictSources(inputs), missing: [] };
  }
  const claimed = info.form8908?.claimed ?? [];
  if (info.form8908?.rows === undefined || claimed.length === 0)
    return { sources: [], missing: [] };
  // A home whose increased credit has no Form 7220 to cover it (form7220.ts): line 1p cannot take it.
  const uncovered = claimed.find((home) => home.pwaGap !== undefined);
  if (uncovered?.pwaGap !== undefined) {
    return { sources: [gapSource(uncovered.key, uncovered.pwaGap)], missing: [] };
  }
  const joint = isJointForBusinesses(inputs);
  const scopedBusinesses = businessesBeforeHomeCredits(inputs.facts, joint);
  const placement = claimed
    .map((home) => ({ home, gap: costPlacementGap(home, inputs.facts, joint, scopedBusinesses) }))
    .find((each) => each.gap !== undefined);
  if (placement?.gap !== undefined) {
    return { sources: [gapSource(placement.home.key, placement.gap)], missing: [] };
  }
  const groups = new Map<string, HomeOnReturn[]>();
  for (const home of claimed)
    groups.set(groupOf(home), [...(groups.get(groupOf(home)) ?? []), home]);
  return { sources: [...groups.values()].map(groupSource), missing: [] };
}
