/*
 * Where each Schedule A row reads its amounts. A row is a CFC of the U.S.
 * shareholder: one stated in cfc_tested_item.<slug>, or one whose Schedule
 * I-1 answers are stated on this return by a filer who must file Form 8992
 * for it (below). Its pro rata shares, columns (e) to (j), are the
 * shareholder's, "as determined under Regulations section 1.951A-1(d)"
 * (irs-8992-inst-2025::sec::schedule-a::b03 to ::b05). Schedule I-1 does not
 * print them and no form of the engine computes them, so they stay stated in
 * that fact.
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
 * Schedule I-1 answers with no cfc_tested_item fact: the row is still there
 * when the filer's categories on the Form 5471 fact make the filer a U.S.
 * shareholder who owns section 958(a) stock of the CFC. Form 8992 is for "A
 * person who was a U.S. shareholder ... of at least one foreign corporation
 * ... and who owned, within the meaning of section 958(a), stock in that
 * foreign corporation on the last day in the foreign corporation's tax year
 * in which it was a CFC" (irs-8992-inst-2025::sec::who-must-file::b01). A
 * Category 5 filer is "a person who was a U.S. shareholder ... that owned
 * stock in a foreign corporation that was a CFC ... and who owned that stock
 * on the last day in that year in which the foreign corporation was a CFC"
 * (irs-5471-inst-2025::sec::category-5-filers::b01); a Category 5b filer
 * "Owns, within the meaning of section 958(a), stock" (::b04); a Category 5c
 * filer "Does not own, within the meaning of section 958(a), stock" (::b06).
 * So Categories 4, 5a and 5b file Form 8992 for the CFC when the filer owns
 * section 958(a) stock, and 5c alone does not. Category 4 control
 * (irs-5471-inst-2025::sec::category-4-filer::b01) means >50% ownership, which
 * makes the foreign corporation a CFC under section 957(a) and the U.S. person
 * a U.S. shareholder under section 951(b), and Form 5471 Item B directs filers
 * satisfying both Category 4 and Category 5a to check only Category 4
 * (::item-b-category-of-filer::b01). A filer with purely constructive ownership
 * under section 958(b) (ownsSection958aStock === false) is exempt from Form
 * 8992 under 26 CFR § 1.6038-5(d). Such a row prints what Schedule I-1 gives
 * and waits for its cfc_tested_item fact: the shares.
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
  makeCfcTestedItemFactKey,
  type CfcTestedItemFact,
  type CfcTestedItemValue,
  type ForeignCorporationFilerCategory,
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
  /* The facts that make the row: the cfc_tested_item fact, or the Form 5471 fact and its Schedule I-1 part. */
  triggerKeys: string[];
  /* The row's answers: the fact's, with the Schedule I-1 fields in their place when they are read. */
  value: CfcTestedItemValue;
  /* A share is above the CFC's own Schedule I-1 amount: the fact is asked again. */
  sharesExceedScheduleI1: boolean;
  /* No cfc_tested_item fact: the row is Schedule I-1's alone, and the fact is asked. */
  sharesMissing: boolean;
  /* Why the whole schedule is unsupported: line 6 stated twice, or Schedule I-1's rate is a gap. */
  gap?: string;
}

const slugOf = (fact: CfcTestedItemFact) => fact.key.slice(fact.key.indexOf(".") + 1);

/* The Categories 4, 5a and 5b filers who may own section 958(a) stock of the CFC (above). */
const FORM_8992_CATEGORIES: readonly ForeignCorporationFilerCategory[] = ["4", "5a", "5b"];

const filesForm8992 = (item: CfcTestedItemsResult) =>
  item.ownsSection958aStock &&
  item.categories.some((category) => FORM_8992_CATEGORIES.includes(category));

/* A row from a stated fact with no Schedule I-1 to read. */
const factRow = (fact: CfcTestedItemFact): ScheduleARowSource => ({
  key: fact.key,
  triggerKeys: [fact.key],
  value: fact.value,
  sharesExceedScheduleI1: false,
  sharesMissing: false,
});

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
  if (!item.ok) return { ...factRow(fact), gap: item.gap };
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
    ...factRow(fact),
    value,
    sharesExceedScheduleI1: sharesExceed(fact.value, item),
    gap: twice ? statedTwiceGap(fact, item) : undefined,
  };
}

/* A row from Schedule I-1 alone: what it prints, and no share yet. */
function scheduleI1Row(item: CfcTestedItemsResult): ScheduleARowSource {
  const key = makeCfcTestedItemFactKey(item.slug);
  const shared = {
    key,
    triggerKeys: [item.corporationKey, item.key],
    sharesExceedScheduleI1: false,
    sharesMissing: true,
  };
  if (!item.ok) return { ...shared, value: { owner: item.owner }, gap: item.gap };
  const value: CfcTestedItemValue = {
    name: item.name,
    ein: item.ein,
    referenceId: item.referenceId,
    owner: item.owner,
    testedIncomeOrLoss: item.testedIncomeOrLoss,
  };
  return { ...shared, value };
}

/*
 * Every row of Schedule A: the facts in the order they were recorded, then
 * each CFC with Schedule I-1 answers and no fact whose filer files Form 8992
 * for it, in the order of the Forms 5471.
 */
export function scheduleARowSources(inputs: ResolverInputs): ScheduleARowSource[] {
  const facts = getCfcTestedItemFacts(inputs.facts);
  const items = cfcTestedItemsInDollars(inputs);
  const fromFacts = facts.map((fact) => {
    const item = scheduleI1Of(items, slugOf(fact));
    return item === undefined ? factRow(fact) : sourceOf(fact, item);
  });
  const stated = new Set(facts.map(slugOf));
  const fromScheduleI1 = items
    .filter((item) => !stated.has(item.slug))
    .filter((item) => item.ok || item.answersStated)
    .filter(filesForm8992)
    .map(scheduleI1Row);
  return [...fromFacts, ...fromScheduleI1];
}
