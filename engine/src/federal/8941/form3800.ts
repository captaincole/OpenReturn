/*
 * Form 8941's credit as Form 3800 sources: "All others, stop here and report
 * this amount on Form 3800, Part III, line 4h"
 * (irs-8941-face-2025::sec::face-page-1::b04). Form 3800 takes each Form 8941
 * copy's line 12 here — one source per Schedule C business or Schedule F farm
 * (checking each activity's material participation) plus a non-passive source
 * for any household / nonbusiness employee credit share — and the K-1 credits
 * of line 15 as its own K-1 sources (3800/sources.ts, with each entity's EIN
 * and passive answer), so Form 3800 line 4h adds to the Form 8941 line 16 total.
 */

import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import type { CreditSource } from "../3800/filingInfo.js";
import { healthCreditReturnFiguresOf, resolve8941Info } from "./resolveInfo.js";

/* Part III line 4h, Form 8941 (3800/rows.ts). */
export const FORM_3800_LINE = "4h";

/*
 * A credit of a business the owner does not materially participate in is a
 * passive activity credit (column (d)), which Form 8582-CR limits by the tax
 * on net passive income. The engine does not figure a passive Schedule C
 * business or farm, so that limit is a gap.
 */
const PASSIVE_ACTIVITY_GAP =
  "The small employer health credit is from a business or farm the owner did not materially participate in: a passive activity credit that Form 8582-CR limits by the tax on net passive income, and the engine does not figure a passive business or farm.";

/* One source that carries the gap, so line 4h and every total that adds it stay unsupported. */
function gapSource(key: string, reason: string): CreditSource {
  return { credit: { line: FORM_3800_LINE, key, amount: unsupported(reason), passive: false } };
}

/*
 * The decision decisions.scope.must_file_8941 = false takes Form 8941 off the
 * return, but the premiums deduction is reduced from the fact alone
 * (facts/kinds/activitiesOnReturn.ts and farm.ts read no decision). The
 * deduction goes down "by the amount of any credit ... allowed"
 * (irs-8941-inst-2025::sec::premium-deduction-reduced::b01): with no form,
 * nothing is claimed and nothing reduces the deduction. Until the two agree,
 * line 4h is a gap, so the return never loses the deduction and the credit together.
 */
const DECISION_CONFLICT_GAP = (key: string) =>
  `The decision decisions.scope.must_file_8941 is false, but the small employer health credit fact ${key} claims the credit, and the premiums deduction is reduced by it (irs-8941-inst-2025::sec::premium-deduction-reduced::b01). To not claim the credit, remove the fact; to claim it, remove the decision.`;

/*
 * The line 4h sources of the taxpayer's own employees across all Form 8941
 * copies while Form 8941 files, and the answers they wait on: each activity's
 * material participation (Schedule C line G, Schedule F line E), which decides
 * column (d) or (e). Household / nonbusiness employee shares are non-passive
 * without requiring any business or farm activity.
 */
export function smallEmployerHealthSourcesOf(inputs: ResolverInputs): {
  sources: CreditSource[];
  missing: string[];
} {
  const { copies } = healthCreditReturnFiguresOf(inputs);
  const files8941 = resolve8941Info(inputs).mustFile?.["form-8941"]?.value === true;
  const sources: CreditSource[] = [];
  const missing: string[] = [];

  for (const copy of copies) {
    if (!copy.claimsCredit) continue;
    const credit = copy.lines?.line12 ?? 0;
    if (!files8941) {
      const reducedBusiness = copy.activityCredits.some((alloc) => alloc.credit > 0);
      if (copy.gap === undefined && reducedBusiness) {
        sources.push(gapSource(copy.fact.key, DECISION_CONFLICT_GAP(copy.fact.key)));
      }
      continue;
    }
    if (copy.gap !== undefined) {
      sources.push(gapSource(copy.fact.key, copy.gap));
      continue;
    }
    if (credit <= 0) continue;

    const withCredit = copy.activityCredits.filter((alloc) => alloc.credit > 0);
    const unknownKeys = withCredit
      .filter((alloc) => alloc.activity.materiallyParticipated === undefined)
      .map((alloc) => alloc.activity.key);
    if (unknownKeys.length > 0) {
      missing.push(...unknownKeys);
      continue;
    }

    for (const alloc of withCredit) {
      if (alloc.activity.materiallyParticipated === false) {
        sources.push(gapSource(copy.fact.key, PASSIVE_ACTIVITY_GAP));
      } else {
        sources.push({
          credit: {
            line: FORM_3800_LINE,
            key: copy.fact.key,
            amount: alloc.credit,
            passive: false,
          },
        });
      }
    }
    if (copy.householdCredit > 0) {
      sources.push({
        credit: {
          line: FORM_3800_LINE,
          key: copy.fact.key,
          amount: copy.householdCredit,
          passive: false,
        },
      });
    }
  }

  return { sources, missing };
}
