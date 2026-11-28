import { roundDollars, sum } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { isJointForBusinesses } from "../8846/resolveInfo.js";
import { k1EntitiesWithRoute } from "../passThrough/receipts.js";
import { distilledSpiritsFigures, type DistilledSpiritsFigures } from "./figures.js";
import type { Form8906FilingInfo, K1DistilledSpiritsCredits } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8906";

/* The K-1 detail of box 15 (Form 1065) or box 13 (Form 1120-S) code AL (federal/passThrough). */
export const K1_DISTILLED_SPIRITS_DETAIL = "distilled_spirits";

const K1_AMOUNT_GAP =
  "A K-1 reports the distilled spirits credit (code AL) with no amount; the entity's statement gives it.";

/* The return's own figures; every resolver that reads them calls this one function. */
export const distilledSpiritsFiguresOf = (inputs: ResolverInputs): DistilledSpiritsFigures =>
  distilledSpiritsFigures(inputs.facts, isJointForBusinesses(inputs));

/*
 * Line 4: "Enter total distilled spirits credits from" Schedule K-1 (Form 1065)
 * box 15 and Schedule K-1 (Form 1120-S) box 13, code AL
 * (irs-8906-form-2025::sec::line-4::b01): each K-1 in whole dollars, as Form
 * 3800 takes it (3800/k1Credits.ts). Undefined with none.
 *
 * DECISION (2026-11-27, by the author): each K-1 rounds before the add, as row
 * A96 decides for Form 8846 line 5. Text A, the Form 1040 instructions: "If you
 * have to add two or more amounts to figure the amount to enter on a line,
 * include cents when adding the amounts and round off only the total"
 * (irs-1040-inst-2025::sec::rounding-off-to-whole::b01). Text B, line 5: "All
 * others, report this amount on Form 3800, Part III, line 1n"
 * (irs-8906-form-2025::sec::face-page-1::b01), where an aggregate "from more
 * than one pass-through entity" is broken down "by the EIN of the pass-through
 * entity ... in Part V" (irs-3800-inst-2025::sec::part-v-3::b01), one
 * whole-dollar amount for each K-1. The engine follows text B, so line 5
 * equals Form 3800 line 1n, the sum of its Part V amounts (docs/rule-decisions.md).
 */
export function k1DistilledSpiritsCreditsOf(
  inputs: ResolverInputs,
): K1DistilledSpiritsCredits | undefined {
  const items = k1EntitiesWithRoute(inputs, "form_3800").filter(
    ({ item }) => item.detail === K1_DISTILLED_SPIRITS_DETAIL,
  );
  if (items.length === 0) return undefined;
  if (items.some(({ item }) => item.amount === undefined)) return { gap: K1_AMOUNT_GAP };
  return { amount: sum(...items.map(({ item }) => roundDollars(item.amount))) };
}

/*
 * Who files: "Partnerships and S corporations must file this form to claim the
 * credit" (irs-8906-form-2025::sec::purpose-of-form::b01); an individual files
 * it for the cases of the taxpayer's own business. A distilled spirits fact
 * files it.
 *
 * DECISION (2026-11-27, by the author): a K-1 credit alone does not file Form
 * 8906, as row A126 decides for Form 8835. Text A, the K-1 instructions: "Code
 * AL. Distilled spirits credit. Report this amount on Form 8906; or Form 3800,
 * Part III, line 1n" (irs-1065k1-inst-2025::sec::box-15-credits::b10). Text B,
 * Form 8906: "All other taxpayers are not required to complete or file this
 * form if their only source for this credit is a partnership or S corporation.
 * Instead, they can report this credit directly on line 1n in Part III of Form
 * 3800" (irs-8906-form-2025::sec::purpose-of-form::b01; line-4::b01). The
 * engine follows text B, the form's own instructions: the K-1 goes on Form 3800
 * line 1n with the entity's EIN. The explicit decision still files the form,
 * and line 4 then holds the K-1 credits (docs/rule-decisions.md).
 */
export function resolve8906Info(inputs: ResolverInputs): Form8906FilingInfo {
  const figures = distilledSpiritsFiguresOf(inputs);
  const keys = [...figures.factKeys, ...figures.malformedKeys];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${keys.length} distilled spirits fact(s) of the taxpayer's own business`,
        value: keys.length > 0,
        triggeredByFactKeys: keys,
      },
    ],
  });
  const filed = { mustFile: { "form-8906": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8906": [] } };
  return {
    ...filed,
    missingInputs: { "form-8906": [...figures.malformedKeys] },
    form8906: {
      ownCredit: figures.factKeys.length > 0 || figures.malformedKeys.length > 0,
      line1: figures.line1,
      line3: figures.line3,
      gap: figures.gap,
      k1Credits: k1DistilledSpiritsCreditsOf(inputs),
    },
  };
}
