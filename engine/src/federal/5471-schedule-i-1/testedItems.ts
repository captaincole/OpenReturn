/*
 * What Schedule A (Form 8992) reads from each corporation's Schedule I-1, in
 * U.S. dollars: column (c) or (d) from line 6, (g) from line 8, (h) from
 * line 9c, (i) from line 10c and (j) from line 9d
 * (irs-8992-inst-2025::sec::schedule-a::b03 to b05). Schedule A applies the
 * filer's pro rata share; these are the corporation's own amounts.
 *
 * A filer who does not file Schedule I-1 for a corporation "will still need
 * to provide amounts with respect to each CFC as if the U.S. shareholder
 * filed Schedule I-1" (::schedule-a::b02), so a corporation with no Form 5471
 * copy (another person files for the filer) is here too when its part fact
 * is stated. Schedule A reads it (federal/8992-schedule-a/sources.ts).
 */

import {
  foreignCorporationSlugOf,
  makeForeignCorporationFactKey,
  type ForeignCorporationFactValue,
  type ForeignCorporationFilerCategory,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals } from "../5471/corporations.js";
import { requiresScheduleI1, testedIncomeFigures, type TestedIncomeFigures } from "./copies.js";

export interface CfcTestedItemsInDollars {
  /* The Schedule I-1 part fact: foreign_corporation.<slug>.schedule_i_1. */
  key: string;
  slug: string;
  /* The corporation's Form 5471 fact and its filer categories (item B): Schedule A reads who files Form 8992. */
  corporationKey: string;
  categories: readonly ForeignCorporationFilerCategory[];
  /* Whether the filer owns section 958(a) stock (26 CFR § 1.6038-5(d)); defaults to true when omitted. */
  ownsSection958aStock: boolean;
  /* Whose stock it is: the Form 5471 fact's owner. */
  owner: "taxpayer" | "spouse";
  /* Schedule A columns (a) and (b): the EIN, or else the reference ID number. */
  name: string;
  ein?: string;
  referenceId?: string;
  /* Line 6 in U.S. dollars: above 0 is tested income (column (c)), 0 or less a tested loss (column (d)). */
  testedIncomeOrLoss: number;
  /* Line 7. */
  testedForeignIncomeTaxes: number;
  /* Line 8: 0 for a tested loss CFC. */
  qualifiedBusinessAssetInvestment: number;
  /* Line 9c, converted at the line 6 rate: the form prints it in functional currency only. */
  testedLossQbaiAmount: number;
  /* Line 9d. */
  testedInterestExpense: number;
  /* Line 10c. */
  testedInterestIncome: number;
}

/* A gap: the answers are not stated (answersStated false), or the rate is missing. */
export type CfcTestedItemsResult =
  | ({ ok: true } & CfcTestedItemsInDollars)
  | ({ ok: false; gap: string; answersStated: boolean } & Pick<
      CfcTestedItemsInDollars,
      "key" | "slug" | "corporationKey" | "categories" | "ownsSection958aStock" | "owner"
    >);

const NO_ANSWERS = "The corporation's Schedule I-1 answers are not stated yet.";

interface Corporation {
  slug: string;
  fact: ForeignCorporationFactValue;
  /* A Form 5471 copy of this return requires its Schedule I-1. */
  required: boolean;
}

function itemsOf(corporation: Corporation, figures: TestedIncomeFigures): CfcTestedItemsResult {
  const { slug, fact } = corporation;
  const answersStated = figures.answers !== undefined;
  const ids = {
    key: figures.key,
    slug,
    corporationKey: makeForeignCorporationFactKey(slug),
    categories: fact.categories ?? [],
    ownsSection958aStock: fact.ownsSection958aStock ?? true,
    owner: fact.owner,
  };
  if (!figures.conversion.ok)
    return { ok: false, ...ids, gap: figures.conversion.gap, answersStated };
  if (figures.line7Gap !== undefined)
    return { ok: false, ...ids, gap: figures.line7Gap, answersStated };
  if (figures.line7WaitsFor !== undefined)
    return {
      ok: false,
      ...ids,
      gap: `Line 7 waits for ${figures.line7WaitsFor.join(", ")}.`,
      answersStated,
    };
  const dollars = figures.dollars;
  if (dollars === undefined) return { ok: false, ...ids, gap: NO_ANSWERS, answersStated };
  return {
    ok: true,
    ...ids,
    name: fact.name,
    ein: fact.ein,
    referenceId: fact.referenceId,
    testedIncomeOrLoss: dollars.line6,
    testedForeignIncomeTaxes: dollars.line7,
    qualifiedBusinessAssetInvestment: dollars.line8,
    testedLossQbaiAmount: dollars.line9c,
    testedInterestExpense: dollars.line9d,
    testedInterestIncome: dollars.line10c,
  };
}

/*
 * Every corporation on this return whose Schedule I-1 counts, in the order
 * recorded: each one a Form 5471 copy requires (a gap while its answers are
 * missing), and each one with no copy whose answers are stated.
 */
export function cfcTestedItemsInDollars(inputs: ResolverInputs): CfcTestedItemsResult[] {
  const totals = form5471Totals(inputs);
  if (totals === undefined) return [];
  const withCopy: Corporation[] = totals.copies
    .filter((copy) => requiresScheduleI1(copy.fact))
    .map((copy) => ({ slug: copy.slug, fact: copy.fact, required: true }));
  const withoutCopy: Corporation[] = totals.withoutCopy.map((other) => ({
    slug: foreignCorporationSlugOf(other.key) ?? other.key,
    fact: other.fact,
    required: false,
  }));
  const figured = [...withCopy, ...withoutCopy].map((corporation) => ({
    corporation,
    figures: testedIncomeFigures(inputs, corporation.slug, corporation.fact),
  }));
  const counted = figured.filter(
    ({ corporation, figures }) => corporation.required || figures.answers !== undefined,
  );
  return counted.map(({ corporation, figures }) => itemsOf(corporation, figures));
}
