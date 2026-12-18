import { roundDollars, sum } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form7220Inputs } from "../7220/creditCheck.js";
import { k1EntitiesWithRoute } from "../passThrough/receipts.js";
import { energyEfficientHomes, investmentCreditOverlapGap, type HomeOnReturn } from "./figures.js";
import type { Form8908FilingInfo, K1EnergyEfficientHomeCredits } from "./filingInfo.js";
import {
  certifierRowsOf,
  partIRows,
  rowOfHome,
  waitsOnPrevailingWage,
  type CreditLine,
  type Item,
} from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8908";

/* The K-1 detail of box 15 (Form 1065) or box 13 (Form 1120-S) code AM (federal/passThrough). */
export const K1_ENERGY_EFFICIENT_HOME_DETAIL = "energy_efficient_home";

const K1_AMOUNT_GAP =
  "A K-1 reports the energy efficient home credit (code AM) with no amount; the entity's statement gives it.";

/*
 * Line 7: "Enter the total energy efficient home credits from: Schedule K-1
 * (Form 1065) ... box 15 (code AM); and Schedule K-1 (Form 1120-S) ... box 13
 * (code AM)" (irs-8908-inst-2025::sec::line-7::b01). Undefined with none.
 *
 * DECISION (2026-11-27, by the author): each K-1 rounds before the add, as
 * Form 8826 line 7 and Form 8846 line 5 do. Text A, the Form 1040
 * instructions: "include cents when adding the amounts and round off only the
 * total" (irs-1040-inst-2025::sec::rounding-off-to-whole::b01). Text B, line
 * 8: "All others, report this amount on Form 3800, Part III, line 1p"
 * (irs-8908-face-2025::sec::face-page-2::b01), where amounts from "more than
 * one pass-through entity" are listed by each entity's EIN in Part V
 * (irs-3800-inst-2025::sec::part-v-3::b01), one whole-dollar amount each. The
 * engine follows text B, so line 8 equals Form 3800 line 1p (docs/rule-decisions.md).
 */
export function k1EnergyEfficientHomeCreditsOf(
  inputs: ResolverInputs,
): K1EnergyEfficientHomeCredits | undefined {
  const items = k1EntitiesWithRoute(inputs, "form_3800").filter(
    ({ item }) => item.detail === K1_ENERGY_EFFICIENT_HOME_DETAIL,
  );
  if (items.length === 0) return undefined;
  if (items.some(({ item }) => item.amount === undefined)) return { gap: K1_AMOUNT_GAP };
  return { amount: sum(...items.map(({ item }) => roundDollars(item.amount))) };
}

/* Line 3b or 4b of each home whose increased credit is a gap (form7220.ts). */
function pwaRowGaps(claimed: HomeOnReturn[]): Partial<Record<CreditLine, string>> {
  const gaps: Partial<Record<CreditLine, string>> = {};
  for (const home of claimed) {
    const line = rowOfHome(home.value)?.line;
    if (home.pwaGap !== undefined && line !== undefined) gaps[line] ??= home.pwaGap;
  }
  return gaps;
}

const ITEMS: ReadonlyArray<Item> = ["A", "B", "C"];

/*
 * Items A to C: Yes for the homes the return claims. With none claimed, each
 * item is the answer of every home, so the item a home fails shows No and the
 * form stops there.
 *
 * DECISION (2026-11-27, by the author): a home that answers No is not claimed;
 * the other homes are. Text A, the items: "For each home for which you are
 * claiming the credit, ..." (irs-8908-inst-2025::sec::specific-instructions::b01).
 * Text B, the form: "If you answered 'No' to question A, B, or C, STOP, you
 * cannot claim the credit" (irs-8908-face-2025::sec::face-page-1::b02). The
 * engine follows text A, because the credit is "for each qualified new energy
 * efficient home" (purpose-of-form::b01), so one home that fails does not take
 * the others' credit away (docs/rule-decisions.md).
 */
function itemsOf(homes: HomeOnReturn[], claimed: HomeOnReturn[]) {
  if (homes.length === 0) return undefined;
  const answering = claimed.length > 0 ? claimed : homes;
  const every = (item: Item) => answering.every((home) => home.items[item]);
  return Object.fromEntries(ITEMS.map((item) => [item, every(item)])) as Record<Item, boolean>;
}

/*
 * Who files: "Eligible contractors use Form 8908 to claim a credit for each
 * qualified new energy efficient home acquired by another person during the
 * tax year for use as a residence" (irs-8908-inst-2025::sec::purpose-of-form::b01).
 * A home fact the return claims files it, and so does a home fact Cade must
 * record again. A home that answers No to an item has no credit, so it does not
 * file the form alone. "All other taxpayers aren't required to complete or
 * file this form if their only source for this credit is a partnership or an
 * S corporation" (same block): a K-1 alone does not file it. The explicit
 * decision still wins; with it true, line 7 holds the K-1 credits.
 *
 * A home on line 3 or 4 waits for the Form 7220 that covers it (form7220.ts),
 * like a home that waits on its prevailing wage answer: lines 1 to 6 wait, and
 * the form lists the Form 7220 fact. A home whose Form 7220 does not file or
 * names another form on line 6 is a gap on its line "b" and on line 8.
 */
export function resolve8908Info(inputs: ResolverInputs): Form8908FilingInfo {
  const pwa = form7220Inputs(inputs.facts, inputs.decisionByKey);
  const { homes, malformedKeys } = energyEfficientHomes(inputs.facts, pwa);
  const claimed = homes.filter((home) => home.claimed);
  const waiting = claimed.filter((home) => waitsOnPrevailingWage(home.value));
  const waitsFor = claimed.flatMap((home) => (home.waitsFor ? [home.waitsFor] : []));
  const keys = [...claimed.map((home) => home.key), ...malformedKeys];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${keys.length} energy efficient home fact(s) the return claims (or records again)`,
        value: keys.length > 0,
        triggeredByFactKeys: keys,
      },
    ],
  });
  const filed = { mustFile: { "form-8908": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8908": [] } };
  const ready = claimed.length > 0 && waiting.length === 0 && waitsFor.length === 0;
  const gap =
    claimed
      .map((home) => investmentCreditOverlapGap(home, inputs.facts))
      .find((each) => each !== undefined) ?? claimed.find((home) => home.pwaGap)?.pwaGap;
  return {
    ...filed,
    missingInputs: {
      "form-8908": [...malformedKeys, ...waiting.map((home) => home.key), ...new Set(waitsFor)],
    },
    form8908: {
      claimed,
      items: itemsOf(homes, claimed),
      rows: ready ? partIRows(claimed.map((home) => home.value)) : undefined,
      certifiers: certifierRowsOf(claimed.map((home) => home.value)),
      k1Credits: k1EnergyEfficientHomeCreditsOf(inputs),
      gap,
      rowGaps: pwaRowGaps(claimed),
    },
  };
}
