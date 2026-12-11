/*
 * Whose Schedules P this return prints. The filer's, for each Form 5471 copy
 * that completes one; and the other spouse's, on a joint return, for each copy
 * that names the spouse in item H. "All persons identified in item H must
 * attach a statement to their income tax return ... and must also complete a
 * separate Schedule P and attach it to that statement"
 * (irs-5471-inst-2025::sec::additional-filing-exceptions::b02): another
 * person's Schedule P goes on that person's return, and the spouse's on this
 * one, from the spouse's own fact (federal/5471/itemHSpouse.ts).
 */

import { foreignCorporationSlugOf } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import { coveredSpouseKeys, itemHSpouses, spousesOfInputs } from "../5471/itemHSpouse.js";

export interface SchedulePPeople {
  /* The copies to print a Schedule P for: the filer's, then the item H spouse's. */
  corporations: Form5471Copy[];
  /* The copy that files Form 5471 for an item H spouse's interest. */
  filerOf: (copy: Form5471Copy) => Form5471Copy | undefined;
  /* A copy that names the other spouse in item H with no fact of the spouse's own. */
  itemHGapOf: (copy: Form5471Copy) => Unsupported | undefined;
  /* Set when a corporation with no copy (another person files) carries Schedule P or PTEP data. */
  withoutCopyGap?: Unsupported;
  withoutCopyKeys: string[];
}

export function schedulePPeople(
  inputs: ResolverInputs,
  requiresScheduleP: (copy: Form5471Copy) => boolean,
  hasSchedulePFact: (slug: string) => boolean,
): SchedulePPeople {
  const form5471 = form5471Totals(inputs);
  const spouses = itemHSpouses(form5471, spousesOfInputs(inputs));
  const ofSpouse = spouses.covered.filter((each) => requiresScheduleP(each.namedOn));
  const spouseKeys = coveredSpouseKeys(spouses);
  const withoutCopy = (form5471?.withoutCopy ?? []).filter((each) => {
    if (spouseKeys.has(each.key)) return false;
    const slug = foreignCorporationSlugOf(each.key);
    const hasPartFact = slug !== undefined && hasSchedulePFact(slug);
    const hasStatedGain =
      roundDollars(each.fact.shareholderIncome?.ptepExchangeGainOrLoss ?? 0) !== 0;
    return hasPartFact || hasStatedGain;
  });
  return {
    corporations: [
      ...(form5471?.copies ?? []).filter(requiresScheduleP),
      ...ofSpouse.map((each) => each.interest),
    ],
    filerOf: (copy) => ofSpouse.find((each) => each.interest === copy)?.namedOn,
    itemHGapOf: (copy) =>
      spouses.uncovered.includes(copy)
        ? unsupported(
            `Form 5471 for ${copy.fact.name} names the other spouse in item H as a shareholder; the spouse's separate Schedule P (irs-5471-inst-2025::sec::additional-filing-exceptions::b02) needs the spouse's interest as a foreign corporation fact of their own, with no category and the same EIN or reference ID.`,
          )
        : undefined,
    withoutCopyGap:
      withoutCopy.length === 0
        ? undefined
        : unsupported(
            `The foreign corporation fact for ${withoutCopy[0]!.fact.name} carries Schedule P / PTEP data with no category of filer (another person files Form 5471); a separate Schedule P must still be attached to the filer's statement (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b02), which the engine does not print without a Form 5471 copy.`,
          ),
    withoutCopyKeys: withoutCopy.map((each) => each.key),
  };
}
