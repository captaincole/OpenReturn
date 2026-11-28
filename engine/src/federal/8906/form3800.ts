/*
 * Form 8906's credit as Form 3800 sources: "All others, report this amount on
 * Form 3800, Part III, line 1n" (irs-8906-form-2025::sec::face-page-1::b01).
 * Line 5 is line 3 (the taxpayer's own businesses) plus line 4 (the K-1s). The
 * K-1 credits already are Form 3800 sources of their own (3800/sources.ts),
 * with each entity's EIN and passive answer, so this adds line 3 only, as one
 * source, and Form 3800 line 1n equals line 5.
 */

import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import type { CreditSource } from "../3800/filingInfo.js";
import { distilledSpiritsFiguresOf, resolve8906Info } from "./resolveInfo.js";

/* Part III line 1n, Form 8906 (3800/rows.ts). */
export const FORM_3800_LINE = "1n";

/*
 * A credit of a business the owner does not materially participate in is a
 * passive activity credit (Schedule C line G; column (d),
 * irs-3800-inst-2025::sec::transferees-of-eligible-credits-under-section::b05),
 * which Form 8582-CR limits by the tax on net passive income. The engine does
 * not figure a passive Schedule C business (as for Form 8826, 8826/form3800.ts),
 * so that limit is a gap.
 */
const PASSIVE_BUSINESS_GAP =
  "The distilled spirits credit is from a Schedule C business the owner did not materially participate in: a passive activity credit that Form 8582-CR limits by the tax on net passive income, and the engine does not figure a passive Schedule C business.";

/* One source that carries the gap, so line 1n and every total that adds it stay unsupported. */
function gapSource(key: string, reason: string): CreditSource {
  return { credit: { line: FORM_3800_LINE, key, amount: unsupported(reason), passive: false } };
}

/*
 * The line 1n source of the taxpayer's own businesses while Form 8906 files,
 * and the answers it waits on: a business's line G (materially participated),
 * which decides column (d) or (e), and a malformed fact. Line 3 is one Form
 * 8906 amount, not a pass-through entity, so column (a) counts it once
 * (irs-3800-inst-2025::sec::part-v-3::b01). A line 3 of 0 has no row.
 */
export function distilledSpiritsSourcesOf(inputs: ResolverInputs): {
  sources: CreditSource[];
  missing: string[];
} {
  if (resolve8906Info(inputs).mustFile?.["form-8906"]?.value !== true) {
    return { sources: [], missing: [] };
  }
  const figures = distilledSpiritsFiguresOf(inputs);
  const first = figures.factKeys[0];
  if (first === undefined) return { sources: [], missing: figures.malformedKeys };
  if (figures.gap !== undefined) return { sources: [gapSource(first, figures.gap)], missing: [] };
  const unknown = figures.credits.filter(
    (credit) => credit.business.materiallyParticipated === undefined,
  );
  const missing = [...figures.malformedKeys, ...unknown.map((credit) => credit.businessKey)];
  if (missing.length > 0) return { sources: [], missing };
  if (figures.credits.some((credit) => credit.business.materiallyParticipated === false)) {
    return { sources: [gapSource(first, PASSIVE_BUSINESS_GAP)], missing: [] };
  }
  const amount = figures.line3 ?? 0;
  if (amount === 0) return { sources: [], missing: [] };
  return {
    sources: [{ credit: { line: FORM_3800_LINE, key: first, amount, passive: false } }],
    missing: [],
  };
}
