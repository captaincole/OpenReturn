/*
 * Where each Schedule A row reads its amounts. A row is a CFC the U.S.
 * shareholder states in cfc_tested_item.<slug>. Its pro rata shares, columns
 * (e) to (j), are the shareholder's, "as determined under Regulations section
 * 1.951A-1(d)" (irs-8992-inst-2025::sec::schedule-a::b03 to ::b05). Schedule
 * I-1 does not print them and no form of the engine computes them, so they
 * stay stated in that fact.
 *
 * The CFC's own amounts are its Schedule I-1's: column (c) or (d), "Enter
 * the U.S. dollar amount of tested income, if any, from line 6 of Schedule
 * I-1 (Form 5471)" (::b03). When the corporation of the same slug has its
 * Schedule I-1 answers stated on this return (federal/5471-schedule-i-1/
 * testedItems.ts), the row reads line 6 there, and its name, EIN or
 * reference ID and owner from the Form 5471 fact: "the reference ID number
 * on Form 5471 and the reference ID number used on Schedule A ... must be
 * the same" (::b03). A CFC with no Schedule I-1 answers on this return keeps
 * the fact as the source of every field.
 *
 * Line 6 stated in the fact too: when it agrees with Schedule I-1 to the
 * dollar, the row reads Schedule I-1, since the printed amount is the same
 * and one source stays; when it does not, the schedule is a gap that names
 * both amounts. A share above the CFC's own Schedule I-1 amount (lines 8,
 * 9c, 10c, 9d) does not hold, so the row waits for its fact again, as a
 * share above line 6 does (rows.ts).
 */

import {
  getCfcTestedItemFacts,
  type CfcTestedItemFact,
  type CfcTestedItemValue,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import {
  cfcTestedItemsInDollars,
  type CfcTestedItemsInDollars,
  type CfcTestedItemsResult,
} from "../5471-schedule-i-1/testedItems.js";

export interface ScheduleARowSource {
  /* cfc_tested_item.<slug>: the row's fact, which holds the pro rata shares. */
  key: string;
  /* The row's answers: the fact's, with the Schedule I-1 fields in their place when they are read. */
  value: CfcTestedItemValue;
  /* A share is above the CFC's own Schedule I-1 amount: the fact is asked again. */
  sharesExceedScheduleI1: boolean;
  /* Why the whole schedule is unsupported: line 6 stated twice, or Schedule I-1's rate is a gap. */
  gap?: string;
}

const slugOf = (fact: CfcTestedItemFact) => fact.key.slice(fact.key.indexOf(".") + 1);

/* The corporation's Schedule I-1, when its answers are stated on this return. */
function scheduleI1Of(
  items: readonly CfcTestedItemsResult[],
  slug: string,
): CfcTestedItemsResult | undefined {
  const item = items.find((each) => each.slug === slug);
  if (item === undefined || (!item.ok && !item.answersStated)) return undefined;
  return item;
}

/* Each share with the Schedule I-1 amount it is a share of: columns (g), (h), (i) and (j). */
function sharesExceed(value: CfcTestedItemValue, item: CfcTestedItemsInDollars): boolean {
  const pairs: Array<[number | undefined, number]> = [
    [value.proRataShareOfQbai, item.qualifiedBusinessAssetInvestment],
    [value.proRataShareOfTestedLossQbai, item.testedLossQbaiAmount],
    [value.proRataShareOfTestedInterestIncome, item.testedInterestIncome],
    [value.proRataShareOfTestedInterestExpense, item.testedInterestExpense],
  ];
  return pairs.some(([share, own]) => share !== undefined && (roundDollars(share) ?? 0) > own);
}

function statedTwiceGap(fact: CfcTestedItemFact, item: CfcTestedItemsInDollars): string {
  return `${item.name}: line 6 is stated twice, $${roundDollars(fact.value.testedIncomeOrLoss)} in ${fact.key} and $${item.testedIncomeOrLoss} on its Schedule I-1 (${item.key}). Column (c) or (d) is "the U.S. dollar amount ... from line 6 of Schedule I-1" (irs-8992-inst-2025::sec::schedule-a::b03): remove the stated line 6 or correct one of the two.`;
}

/* One row from its fact and the corporation's Schedule I-1. */
function sourceOf(fact: CfcTestedItemFact, item: CfcTestedItemsResult): ScheduleARowSource {
  if (!item.ok) {
    return { key: fact.key, value: fact.value, sharesExceedScheduleI1: false, gap: item.gap };
  }
  const stated = fact.value.testedIncomeOrLoss;
  const twice = stated !== undefined && roundDollars(stated) !== item.testedIncomeOrLoss;
  const value: CfcTestedItemValue = {
    ...fact.value,
    name: item.name,
    ein: item.ein,
    referenceId: item.referenceId,
    owner: item.owner,
    testedIncomeOrLoss: item.testedIncomeOrLoss,
  };
  return {
    key: fact.key,
    value,
    sharesExceedScheduleI1: sharesExceed(fact.value, item),
    gap: twice ? statedTwiceGap(fact, item) : undefined,
  };
}

/* Every row of Schedule A, in the order the facts were recorded. */
export function scheduleARowSources(inputs: ResolverInputs): ScheduleARowSource[] {
  const facts = getCfcTestedItemFacts(inputs.facts);
  if (facts.length === 0) return [];
  const items = cfcTestedItemsInDollars(inputs);
  return facts.map((fact) => {
    const item = scheduleI1Of(items, slugOf(fact));
    if (item === undefined) {
      return { key: fact.key, value: fact.value, sharesExceedScheduleI1: false };
    }
    return sourceOf(fact, item);
  });
}
