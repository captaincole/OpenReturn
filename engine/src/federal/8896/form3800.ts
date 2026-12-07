/*
 * Form 8896's credit as a Form 3800 source: "All others, stop here and report
 * this amount on Form 3800, Part III, line 1m" (irs-8896-form-2025::sec::face-page-1::b01,
 * line 8). Form 3800 takes line 6 here, the facility's own credit, and the
 * credits of line 7 as its own sources (3800/sources.ts: each K-1 with its
 * entity's EIN and passive answer, and each stated credit that names its
 * entity), so its line 1m adds to Form 8896 line 8.
 */

import type { GeneralBusinessCreditFactValue } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import type { CreditSource } from "../3800/filingInfo.js";
import {
  COOP_DEDUCTION_GAP,
  COOP_ELECTED_OUT_GAP,
  FORM_3800_LINE,
  STATED_OWN_GAP,
  lowSulfurDieselFiguresOf,
  resolve8896Info,
} from "./resolveInfo.js";

/*
 * Why a stated Part III line 1m credit cannot be placed; undefined when it can
 * (3800/sources.ts). Own production is figured on Form 8896 lines 1 to 6;
 * cooperative patron allocations (passThroughEin) are included in the patron's
 * section 45H(a) credit (section 45H(f)(2)(B)), so they are barred by any
 * section 45H(g) opt-out and otherwise require a section 280C(d) reduction.
 */
export function statedOwnLowSulfurGap(
  value: GeneralBusinessCreditFactValue,
  inputs?: ResolverInputs,
): string | undefined {
  if (value.line !== FORM_3800_LINE) return undefined;
  if (value.passThroughEin === undefined) return STATED_OWN_GAP;
  return inputs !== undefined && lowSulfurDieselFiguresOf(inputs).electedOut
    ? COOP_ELECTED_OUT_GAP
    : COOP_DEDUCTION_GAP;
}

/*
 * A credit of a business the owner does not materially participate in is a
 * passive activity credit (column (d)), which Form 8582-CR limits by the tax
 * on net passive income. The engine does not figure a passive Schedule C
 * business, so that limit is a gap (as Form 8846's, 8846/form3800.ts).
 */
const PASSIVE_BUSINESS_GAP =
  "The low sulfur diesel credit is from a Schedule C business the owner did not materially participate in: a passive activity credit that Form 8582-CR limits by the tax on net passive income, and the engine does not figure a passive Schedule C business.";

/*
 * The decision decisions.scope.must_file_8896 = false takes Form 8896 off the
 * return, but the business deduction is lowered from the facility fact alone
 * (facts/kinds/activitiesOnReturn.ts reads no decision). With no form, nothing
 * is claimed and nothing lowers the deduction. Until the two agree, line 1m is
 * a gap, so the return never loses the deduction and the credit together.
 */
const DECISION_CONFLICT_GAP = (key: string) =>
  `The decision decisions.scope.must_file_8896 is false, but the low sulfur diesel fact ${key} claims the credit, and the business's deduction is lowered by it (section 280C(d); irs-8896-form-2025::sec::qualified-costs::b02). To elect not to take the credit, record electNotToClaim on the fact (section 45H(g)); to claim it, remove the decision.`;

/* One source that carries the gap, so line 1m and every total that adds it stay unsupported. */
const gapSource = (key: string, reason: string): CreditSource => ({
  credit: { line: FORM_3800_LINE, key, amount: unsupported(reason), passive: false },
});

/*
 * The line 1m source of the taxpayer's own facility, and the answer it waits
 * on: the business's line G (materially participated), which decides column
 * (d) or (e).
 */
export function lowSulfurDieselSourcesOf(inputs: ResolverInputs): {
  sources: CreditSource[];
  missing: string[];
} {
  const figures = lowSulfurDieselFiguresOf(inputs);
  const first = figures.factKeys[0];
  if (resolve8896Info(inputs).mustFile?.["form-8896"]?.value !== true) {
    const reduced = figures.facility !== undefined && (figures.lines?.line6 ?? 0) > 0;
    return {
      sources: reduced && first ? [gapSource(first, DECISION_CONFLICT_GAP(first))] : [],
      missing: [],
    };
  }
  if (figures.gap !== undefined && first !== undefined) {
    return { sources: [gapSource(first, figures.gap)], missing: [] };
  }
  const { facility, lines } = figures;
  if (facility === undefined || lines === undefined || lines.line6 === 0) {
    return { sources: [], missing: [] };
  }
  const participated = facility.business.materiallyParticipated;
  if (participated === undefined)
    return { sources: [], missing: [facility.fact.value.businessKey] };
  if (participated === false) {
    return { sources: [gapSource(facility.fact.key, PASSIVE_BUSINESS_GAP)], missing: [] };
  }
  const credit = {
    line: FORM_3800_LINE,
    key: facility.fact.key,
    amount: lines.line6,
    passive: false,
  };
  return { sources: [{ credit }], missing: [] };
}
