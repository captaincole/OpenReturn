/*
 * The Schedules P of the return: one for each separate category of each
 * corporation whose Form 5471 copy needs one, and a "TOTAL" Schedule P when a
 * corporation has more than one category (irs-5471-inst-2025::sec::schedule-p::b04,
 * b05). "A separate Schedule P must be completed by each Category 1a, 1b, 4,
 * 5a, or 5b filer" (::schedule-p::b01). Each corporation also carries the
 * section 986(c) gain or loss on its distributions of PTEP, the amount of its
 * Form 5471 Schedule I line 6 (::line-6::b01).
 */

import { dailyRate } from "../../currency/rates.js";
import {
  foreignCorporationSlugOf,
  getForeignCorporationSchedulePFacts,
  isIsoDate,
  makeForeignCorporationSchedulePFactKey,
  SCHEDULE_P_CATEGORY_CODES,
  type ForeignCorporationFilerCategory,
  type ForeignCorporationSchedulePFactValue,
  type PtepDistribution,
  type SchedulePCategory,
} from "../../facts/index.js";
import { roundDollars, sum, type UnitsPerDollar } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form5471Totals, usesUsDollar, type Form5471Copy } from "../5471/corporations.js";
import {
  aggregatedLines,
  distributionExchangeGain,
  distributionsRow,
  GROUPS_WITHOUT_EXCHANGE_GAIN,
  partLines,
  section965aShare,
  SECTION_965A_GROUPS,
  statedLinesOf,
  type PartLines,
  type StatedLines,
} from "./lines.js";

/* The categories of filer that complete Schedule P (::schedule-p::b01). */
export const SCHEDULE_P_FILER_CATEGORIES: readonly ForeignCorporationFilerCategory[] = [
  "1a",
  "1b",
  "4",
  "5a",
  "5b",
];

/* Line a of the Schedule P that adds the others (::schedule-p::b05). */
export const TOTAL_CODE = "TOTAL";

export interface SchedulePCopy {
  /* The corporation's Form 5471 copy: the header comes from its fact. */
  corporation: Form5471Copy;
  /* Line a; undefined while the fact is missing (the lines stay blank). */
  code?: string;
  /* Line b, with code 901j. */
  sanctionedCountry?: string;
  partI?: PartLines;
  partII?: PartLines;
  /* Set when this Category 1a/1b/4/5a/5b copy lists an Item H shareholder whose separate Schedule P is not printed (5471-F7). */
  itemHGap?: Unsupported;
}

export interface SchedulePCorporation {
  slug: string;
  /* foreign_corporation.<slug>.schedule_p */
  factKey: string;
  /* An answer is missing: the fact key is in the form's missingInputs. */
  waits: boolean;
  /* Schedule I line 6, in whole dollars; undefined with no distribution of PTEP or while an answer is missing. */
  exchangeGain: number | Unsupported | undefined;
}

export interface Form5471SchedulePTotals {
  copies: SchedulePCopy[];
  corporations: SchedulePCorporation[];
  /* Set when a withoutCopy corporation (another person files Form 5471) carries Schedule P or PTEP data (5471-F7). */
  withoutCopyGap?: Unsupported;
  withoutCopyKeys: string[];
}

/* The Form 5471 copies whose categories complete Schedule P; a dormant corporation's summary filing is page 1 only. */
function requiresScheduleP(copy: Form5471Copy): boolean {
  if (copy.fact.dormantSummaryFiling === true) return false;
  return copy.fact.categories.some((category) => SCHEDULE_P_FILER_CATEGORIES.includes(category));
}

const isAmount = (value: unknown) => typeof value === "number" && Number.isFinite(value);

const validDistribution = (distribution: PtepDistribution) =>
  isIsoDate(distribution.date) &&
  isAmount(distribution.functionalCurrency) &&
  isAmount(distribution.dollarBasis);

const drawsOn965a = (category: SchedulePCategory) =>
  (category.distributions ?? []).some((each) => SECTION_965A_GROUPS.includes(each.group));

/* An answer the category still needs: a distribution's day and amounts, line b, the section 965 amounts. */
function categoryWaits(category: SchedulePCategory): boolean {
  if (!(category.distributions ?? []).every(validDistribution)) return true;
  if (category.code === "901j" && !category.sanctionedCountry) return true;
  return drawsOn965a(category) && category.section965 === undefined;
}

function factWaits(fact: ForeignCorporationSchedulePFactValue | undefined): boolean {
  if (fact === undefined || (fact.categories ?? []).length === 0) return true;
  return fact.categories.some(categoryWaits);
}

/* The stated lines of one category's Part I and Part II. */
function statedPartsOf(category: SchedulePCategory): { partI: StatedLines; partII: StatedLines } {
  const distributions = category.distributions ?? [];
  return {
    partI: statedLinesOf(
      category.functionalCurrency,
      distributionsRow(distributions, (each) => each.functionalCurrency),
    ),
    partII: statedLinesOf(
      category.usDollars,
      distributionsRow(distributions, (each) => each.dollarBasis),
    ),
  };
}

/*
 * Every person identified in Item H as a shareholder on a Category 1a, 1b, 4,
 * 5a, or 5b Form 5471 must complete a separate Schedule P
 * (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b02).
 */
function itemHShareholderGap(corporation: Form5471Copy): Unsupported | undefined {
  const named = (corporation.fact.otherFilers ?? []).find((person) => person.shareholder === true);
  return named === undefined
    ? undefined
    : unsupported(
        `Form 5471 for ${corporation.fact.name} lists shareholder ${named.name} in item H; a separate Schedule P must be completed for each Category 1a, 1b, 4, 5a, or 5b shareholder listed in item H (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b02), which the engine does not print.`,
      );
}

/* The copies of one corporation: each category, then TOTAL when there are several. */
function copiesOf(
  corporation: Form5471Copy,
  fact: ForeignCorporationSchedulePFactValue | undefined,
): SchedulePCopy[] {
  const itemHGap = itemHShareholderGap(corporation);
  const categories = fact?.categories ?? [];
  if (categories.length === 0) return [{ corporation, itemHGap }];
  const stated = categories.map(statedPartsOf);
  const copies: SchedulePCopy[] = categories.map((category, index) => ({
    corporation,
    code: category.code,
    sanctionedCountry: category.sanctionedCountry,
    partI: partLines(stated[index]!.partI),
    partII: partLines(stated[index]!.partII),
    itemHGap,
  }));
  if (categories.length === 1) return copies;
  const total: SchedulePCopy = {
    corporation,
    code: TOTAL_CODE,
    partI: partLines(aggregatedLines(stated.map((each) => each.partI))),
    partII: partLines(aggregatedLines(stated.map((each) => each.partII))),
    itemHGap,
  };
  return [...copies, total];
}

/* The spot rate of a distribution's day, or a gap; undefined for a U.S. dollar corporation. */
function spotRateOf(
  corporation: Form5471Copy,
  distribution: PtepDistribution,
): UnitsPerDollar | undefined | Unsupported {
  if (usesUsDollar(corporation.fact)) return undefined;
  const lookup = dailyRate(corporation.fact.functionalCurrency, distribution.date);
  return lookup.ok ? lookup.rate : unsupported(lookup.gap);
}

const isGap = (value: unknown): value is Unsupported =>
  (value as Unsupported | undefined)?.unsupported === true;

/* The recognized share of a 965(a) group's gain, or a gap when the stated amounts cannot give one. */
function section965aShareOf(category: SchedulePCategory): number | Unsupported {
  const reduction = category.section965;
  if (reduction === undefined) return 1;
  const valid =
    reduction.inclusionAmount > 0 &&
    reduction.deductionAmount >= 0 &&
    reduction.deductionAmount <= reduction.inclusionAmount;
  return valid
    ? section965aShare(reduction)
    : unsupported(
        "The section 965(c) deduction amount must be between 0 and the section 965(a) inclusion amount, which must be above 0 (Regs. 1.986(c)-1(b)).",
      );
}

/* One category's gains with cents, or the first gap. */
function categoryGains(
  corporation: Form5471Copy,
  category: SchedulePCategory,
): number[] | Unsupported {
  const gains: number[] = [];
  for (const distribution of category.distributions ?? []) {
    if (GROUPS_WITHOUT_EXCHANGE_GAIN.includes(distribution.group)) continue;
    const rate = spotRateOf(corporation, distribution);
    if (isGap(rate)) return rate;
    const share = SECTION_965A_GROUPS.includes(distribution.group)
      ? section965aShareOf(category)
      : 1;
    if (isGap(share)) return share;
    gains.push(distributionExchangeGain(distribution, rate, share));
  }
  return gains;
}

/*
 * Schedule I line 6: the gain or loss on every distribution of PTEP in the
 * year, each category's Schedule P once (never the TOTAL copy), added with
 * cents and rounded once.
 */
export function exchangeGainOf(
  corporation: Form5471Copy,
  fact: ForeignCorporationSchedulePFactValue,
): number | Unsupported | undefined {
  const distributions = fact.categories.flatMap((category) => category.distributions ?? []);
  if (distributions.length === 0) return undefined;
  const gains: number[] = [];
  for (const category of fact.categories) {
    const own = categoryGains(corporation, category);
    if (isGap(own)) return own;
    gains.push(...own);
  }
  return roundDollars(sum(...gains));
}

/* Every Schedule P from the facts, or undefined with no Form 5471 copy that needs one and no withoutCopy PTEP data. */
export function schedulePTotals(inputs: ResolverInputs): Form5471SchedulePTotals | undefined {
  const form5471 = form5471Totals(inputs);
  const corporations = (form5471?.copies ?? []).filter(requiresScheduleP);
  const facts = getForeignCorporationSchedulePFacts(inputs.facts);
  const factOf = (slug: string) => facts.find((each) => each.slug === slug)?.value;
  const withoutCopyWithPtep = (form5471?.withoutCopy ?? []).filter((each) => {
    const slug = foreignCorporationSlugOf(each.key);
    const hasPartFact = slug !== undefined && factOf(slug) !== undefined;
    const hasStatedGain =
      roundDollars(each.fact.shareholderIncome?.ptepExchangeGainOrLoss ?? 0) !== 0;
    return hasPartFact || hasStatedGain;
  });
  const withoutCopyGap =
    withoutCopyWithPtep.length === 0
      ? undefined
      : unsupported(
          `The foreign corporation fact for ${withoutCopyWithPtep[0]!.fact.name} carries Schedule P / PTEP data with no category of filer (another person files Form 5471); a separate Schedule P must still be attached to the filer's statement (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b02), which the engine does not print without a Form 5471 copy.`,
        );
  if (corporations.length === 0 && withoutCopyGap === undefined) return undefined;
  const copies = corporations.flatMap((corporation) =>
    copiesOf(corporation, factOf(corporation.slug)),
  );
  const accounts = corporations.map((corporation) => {
    const fact = factOf(corporation.slug);
    const waits = factWaits(fact);
    return {
      slug: corporation.slug,
      factKey: makeForeignCorporationSchedulePFactKey(corporation.slug),
      waits,
      exchangeGain: waits || fact === undefined ? undefined : exchangeGainOf(corporation, fact),
    };
  });
  return {
    copies,
    corporations: accounts,
    withoutCopyGap,
    withoutCopyKeys: withoutCopyWithPtep.map((each) => each.key),
  };
}

/* A stated code that is not a separate category Schedule P can hold. */
export function codeGap(code: string | undefined): Unsupported | undefined {
  if (code === undefined || code === TOTAL_CODE) return undefined;
  const known = (SCHEDULE_P_CATEGORY_CODES as readonly string[]).includes(code);
  return known
    ? undefined
    : unsupported(
        `Code ${code} is not a separate category that Schedule P holds: no Schedule P for the section 951A category or foreign branch category income; section 951A PTEP goes on the general category Schedule P (irs-5471-inst-2025::sec::schedule-p::b05).`,
      );
}
