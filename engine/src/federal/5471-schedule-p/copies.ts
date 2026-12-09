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
  getForeignCorporationScheduleJFacts,
  getForeignCorporationSchedulePFacts,
  isIsoDate,
  makeForeignCorporationSchedulePFactKey,
  PTEP_GROUPS,
  SCHEDULE_P_CATEGORY_CODES,
  type ForeignCorporationFilerCategory,
  type ForeignCorporationScheduleJValue,
  type ForeignCorporationSchedulePFactValue,
  type PtepDistribution,
  type PtepGroup,
  type ScheduleJColumn,
  type SchedulePCategory,
} from "../../facts/index.js";
import { roundDollars, sum, type UnitsPerDollar } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import {
  categoryEntries,
  partIGrid,
  totalEntries,
  type EntryGrid,
  type PartIGrid,
  type ScheduleJLine,
} from "../5471-schedule-j/lines.js";
import { scheduleRPtepFor } from "../5471-schedule-r/distributions.js";
import { form5471Totals, usesUsDollar, type Form5471Copy } from "../5471/corporations.js";
import {
  aggregatedLines,
  distributionExchangeGain,
  distributionOrderGaps,
  distributionsRow,
  GROUPS_WITHOUT_EXCHANGE_GAIN,
  partLines,
  section965aShare,
  SECTION_965A_GROUPS,
  statedLinesOf,
  totalColumn,
  type PartLines,
  type SchedulePLine,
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

/* Per-cell gaps on a printed part (columns (a)-(j) and column (k) total). */
export type PartGaps = Partial<
  Record<SchedulePLine, Partial<Record<PtepGroup | "k", Unsupported>>>
>;

export interface SchedulePCopy {
  /* The corporation's Form 5471 copy: the header comes from its fact. */
  corporation: Form5471Copy;
  /* Line a; undefined while the fact is missing (the lines stay blank). */
  code?: string;
  /* Line b, with code 901j. */
  sanctionedCountry?: string;
  partI?: PartLines;
  partII?: PartLines;
  partIGaps?: PartGaps;
  partIIGaps?: PartGaps;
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

function setGap(
  gaps: PartGaps,
  line: SchedulePLine,
  column: PtepGroup | "k",
  gap: Unsupported,
): void {
  const row = (gaps[line] ??= {});
  if (row[column] === undefined) row[column] = gap;
}

function applyOrderingGaps(
  partIGaps: PartGaps,
  partIIGaps: PartGaps,
  groupGaps: Partial<Record<PtepGroup, Unsupported>>,
): void {
  for (const group of PTEP_GROUPS) {
    const gap = groupGaps[group];
    if (gap === undefined) continue;
    setGap(partIGaps, "8", group, gap);
    setGap(partIGaps, "12", group, gap);
    setGap(partIIGaps, "8", group, gap);
    setGap(partIIGaps, "12", group, gap);
  }
}

function firstGroupGap(
  groupGaps: Partial<Record<PtepGroup, Unsupported>>,
): Unsupported | undefined {
  for (const group of PTEP_GROUPS) {
    if (groupGaps[group] !== undefined) return groupGaps[group];
  }
  return undefined;
}

/* Schedule P Part I columns (a)-(j) map 1-to-1 to Schedule J Part I columns (e)(i)-(e)(x). */
const SCHEDULE_J_COLUMN: Record<PtepGroup, ScheduleJColumn> = {
  a: "e_i",
  b: "e_ii",
  c: "e_iii",
  d: "e_iv",
  e: "e_v",
  f: "e_vi",
  g: "e_vii",
  h: "e_viii",
  i: "e_ix",
  j: "e_x",
};

const SCHEDULE_J_LINE_PAIRS: ReadonlyArray<[SchedulePLine, ScheduleJLine]> = [
  ["1a", "1a"],
  ["1b", "1b"],
  ["1c", "1c"],
  ["2", "2a"],
  ["3", "4"],
  ["4", "5a"],
  ["5", "6"],
  ["6", "7"],
  ["7", "8"],
  ["8", "9"],
  ["9", "10"],
  ["10", "11"],
  ["11", "12"],
  ["12", "14"],
];

const DEPENDENT_TOTAL_LINES: Partial<Record<SchedulePLine, readonly SchedulePLine[]>> = {
  "1a": ["1c", "6", "12"],
  "1b": ["1c", "6", "12"],
  "1c": ["6", "12"],
  "2": ["6", "12"],
  "3": ["6", "12"],
  "4": ["6", "12"],
  "5": ["6", "12"],
  "6": ["12"],
  "7": ["12"],
  "8": ["12"],
  "9": ["12"],
  "10": ["12"],
  "11": ["12"],
};

const categoryKey = (code: string, sanctioned: string | undefined) =>
  code === "901j" ? `901j:${sanctioned ?? ""}` : code;

const EMPTY_PART_LINES: PartLines = partLines(statedLinesOf(undefined, {}));

function reconcilePartIWithScheduleJ(
  partI: PartLines,
  jGrid: PartIGrid | undefined,
  partIGaps: PartGaps,
  label: string,
): Unsupported | undefined {
  let line8Gap: Unsupported | undefined;
  for (const [pLine, jLine] of SCHEDULE_J_LINE_PAIRS) {
    for (const group of PTEP_GROUPS) {
      const jCol = SCHEDULE_J_COLUMN[group];
      const pVal = partI[pLine][group] ?? 0;
      const jCell = jGrid?.[jLine]?.[jCol];
      let gap: Unsupported | undefined;
      if (typeof jCell === "object") {
        gap = unsupported(
          `Wholly owned CFC (${label}): Schedule P Part I line ${pLine}, column (${group}) cannot reconcile with Schedule J Part I line ${jLine}, column (${jCol}) because Schedule J has a gap: ${jCell.reason}`,
        );
      } else {
        const jVal = jCell ?? 0;
        if (pVal !== jVal) {
          gap = unsupported(
            `Wholly owned CFC (${label}): Schedule P Part I line ${pLine}, column (${group}) is ${pVal}, which disagrees with Schedule J Part I line ${jLine}, column (${jCol}) (${jVal}) (irs-5471-inst-2025::sec::schedule-p::b01).`,
          );
        }
      }
      if (gap !== undefined) {
        setGap(partIGaps, pLine, group, gap);
        for (const dep of DEPENDENT_TOTAL_LINES[pLine] ?? []) setGap(partIGaps, dep, group, gap);
        if (pLine === "8" && line8Gap === undefined) line8Gap = gap;
      }
    }
  }
  return line8Gap;
}

interface CorporationBuild {
  copies: SchedulePCopy[];
  reconciliationGap?: Unsupported;
}

/* The copies of one corporation: each category, then TOTAL when there are several, with F3, F9, and R-F8 checks. */
function buildCorporation(
  corporation: Form5471Copy,
  fact: ForeignCorporationSchedulePFactValue | undefined,
  scheduleJ: ForeignCorporationScheduleJValue | undefined,
  scheduleRPtep: { total: number | Unsupported | undefined } | undefined,
): CorporationBuild {
  const itemHGap = itemHShareholderGap(corporation);
  const categories = fact?.categories ?? [];
  if (categories.length === 0) return { copies: [{ corporation, itemHGap }] };

  const stated = categories.map(statedPartsOf);
  const categoryPartI = stated.map((each) => partLines(each.partI));
  const categoryPartII = stated.map((each) => partLines(each.partII));
  const aggregatePartI =
    categories.length === 1
      ? categoryPartI[0]!
      : partLines(aggregatedLines(stated.map((each) => each.partI)));
  const aggregatePartII =
    categories.length === 1
      ? categoryPartII[0]!
      : partLines(aggregatedLines(stated.map((each) => each.partII)));

  const copyPartIGaps: PartGaps[] = categories.map(() => ({}));
  const copyPartIIGaps: PartGaps[] = categories.map(() => ({}));
  const totalPartIGaps: PartGaps = {};
  const totalPartIIGaps: PartGaps = {};

  // F3: per-category and full-year aggregate IRC 959(c)(1)-before-(c)(2) ordering & balance checks.
  for (let i = 0; i < categories.length; i++) {
    applyOrderingGaps(
      copyPartIGaps[i]!,
      copyPartIIGaps[i]!,
      distributionOrderGaps(categoryPartI[i]!),
    );
  }
  const aggOrderGaps = distributionOrderGaps(aggregatePartI);
  if (categories.length > 1) {
    applyOrderingGaps(totalPartIGaps, totalPartIIGaps, aggOrderGaps);
    for (const group of PTEP_GROUPS) {
      const gap = aggOrderGaps[group];
      if (gap === undefined) continue;
      for (let i = 0; i < categories.length; i++) {
        if (-(categoryPartI[i]!["8"][group] ?? 0) > 0) {
          setGap(copyPartIGaps[i]!, "8", group, gap);
          setGap(copyPartIGaps[i]!, "12", group, gap);
          setGap(copyPartIIGaps[i]!, "8", group, gap);
          setGap(copyPartIIGaps[i]!, "12", group, gap);
        }
      }
    }
  }

  let reconciliationGap: Unsupported | undefined;

  // F9: wholly owned CFC Schedule P Part I reconciliation against Schedule J Part I col (e).
  if (
    corporation.fact.votingStockPercentage === 100 &&
    scheduleJ !== undefined &&
    scheduleJ.categories.length > 0
  ) {
    const jEntriesByKey = new Map<string, EntryGrid[]>();
    const allJEntries: EntryGrid[] = [];
    for (const jCat of scheduleJ.categories) {
      const key = categoryKey(jCat.code, jCat.sanctionedCountryCode);
      const grid = categoryEntries(jCat);
      allJEntries.push(grid);
      jEntriesByKey.set(key, [...(jEntriesByKey.get(key) ?? []), grid]);
    }
    const jGridByKey = new Map<string, PartIGrid>();
    for (const [key, grids] of jEntriesByKey) {
      jGridByKey.set(key, partIGrid(grids.length === 1 ? grids[0]! : totalEntries(grids)));
    }
    const seenKeys = new Set<string>();
    for (let i = 0; i < categories.length; i++) {
      const cat = categories[i]!;
      const key = categoryKey(cat.code, cat.sanctionedCountry);
      seenKeys.add(key);
      const line8Gap = reconcilePartIWithScheduleJ(
        categoryPartI[i]!,
        jGridByKey.get(key),
        copyPartIGaps[i]!,
        cat.code,
      );
      if (line8Gap !== undefined && reconciliationGap === undefined) reconciliationGap = line8Gap;
    }
    const targetGaps = categories.length > 1 ? totalPartIGaps : copyPartIGaps[0]!;
    if (categories.length > 1) {
      const jTotalGrid = partIGrid(totalEntries(allJEntries));
      const line8Gap = reconcilePartIWithScheduleJ(
        aggregatePartI,
        jTotalGrid,
        totalPartIGaps,
        TOTAL_CODE,
      );
      if (line8Gap !== undefined && reconciliationGap === undefined) reconciliationGap = line8Gap;
    }
    for (const [key, jGrid] of jGridByKey) {
      if (seenKeys.has(key)) continue;
      const line8Gap = reconcilePartIWithScheduleJ(EMPTY_PART_LINES, jGrid, targetGaps, key);
      if (line8Gap !== undefined && reconciliationGap === undefined) reconciliationGap = line8Gap;
    }
  }

  // R-F8: reconcile Schedule P Part I line 8 PTEP distributions against Schedule R column (d) PTEP.
  if (scheduleRPtep !== undefined && scheduleRPtep.total !== undefined) {
    const pPtep = -(totalColumn(aggregatePartI["8"]) ?? 0);
    let scheduleRGap: Unsupported | undefined;
    if (isGap(scheduleRPtep.total)) {
      scheduleRGap = scheduleRPtep.total;
    } else if (corporation.fact.votingStockPercentage === 100 && pPtep !== scheduleRPtep.total) {
      scheduleRGap = unsupported(
        `Wholly owned CFC: Schedule P Part I line 8 PTEP distributions (${pPtep}) must equal Schedule R column (d) PTEP distributions (${scheduleRPtep.total}) (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b04; ::schedule-p::b01).`,
      );
    } else if (corporation.fact.votingStockPercentage < 100 && pPtep > scheduleRPtep.total) {
      scheduleRGap = unsupported(
        `Schedule P Part I line 8 PTEP distributions (${pPtep}) exceed the foreign corporation's Schedule R column (d) PTEP distributions (${scheduleRPtep.total}) (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b04).`,
      );
    }
    if (scheduleRGap !== undefined) {
      const targetGaps = categories.length > 1 ? totalPartIGaps : copyPartIGaps[0]!;
      setGap(targetGaps, "8", "k", scheduleRGap);
      setGap(targetGaps, "12", "k", scheduleRGap);
      if (reconciliationGap === undefined) reconciliationGap = scheduleRGap;
    }
  }

  const copies: SchedulePCopy[] = categories.map((category, index) => ({
    corporation,
    code: category.code,
    sanctionedCountry: category.sanctionedCountry,
    partI: categoryPartI[index],
    partII: categoryPartII[index],
    partIGaps: copyPartIGaps[index],
    partIIGaps: copyPartIIGaps[index],
    itemHGap,
  }));
  if (categories.length === 1) return { copies, reconciliationGap };
  const total: SchedulePCopy = {
    corporation,
    code: TOTAL_CODE,
    partI: aggregatePartI,
    partII: aggregatePartII,
    partIGaps: totalPartIGaps,
    partIIGaps: totalPartIIGaps,
    itemHGap,
  };
  return { copies: [...copies, total], reconciliationGap };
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
 * cents and rounded once. Checks IRC 959(c) ordering/balances (F3) and any
 * Schedule J / Schedule R distribution reconciliation gap (F9, R-F8).
 */
export function exchangeGainOf(
  corporation: Form5471Copy,
  fact: ForeignCorporationSchedulePFactValue,
  reconciliationGap?: Unsupported,
): number | Unsupported | undefined {
  const stated = fact.categories.map(statedPartsOf);
  for (const each of stated) {
    const orderGap = firstGroupGap(distributionOrderGaps(partLines(each.partI)));
    if (orderGap !== undefined) return orderGap;
  }
  if (stated.length > 1) {
    const aggOrderGap = firstGroupGap(
      distributionOrderGaps(partLines(aggregatedLines(stated.map((each) => each.partI)))),
    );
    if (aggOrderGap !== undefined) return aggOrderGap;
  }
  if (reconciliationGap !== undefined) return reconciliationGap;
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
  const scheduleJFacts = getForeignCorporationScheduleJFacts(inputs.facts);
  const factOf = (slug: string) => facts.find((each) => each.slug === slug)?.value;
  const scheduleJOf = (slug: string) => scheduleJFacts.find((each) => each.slug === slug)?.value;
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

  const copies: SchedulePCopy[] = [];
  const accounts: SchedulePCorporation[] = [];
  for (const corporation of corporations) {
    const fact = factOf(corporation.slug);
    const waits = factWaits(fact);
    const built = buildCorporation(
      corporation,
      fact,
      scheduleJOf(corporation.slug),
      scheduleRPtepFor(inputs, corporation.slug),
    );
    copies.push(...built.copies);
    accounts.push({
      slug: corporation.slug,
      factKey: makeForeignCorporationSchedulePFactKey(corporation.slug),
      waits,
      exchangeGain:
        waits || fact === undefined
          ? undefined
          : exchangeGainOf(corporation, fact, built.reconciliationGap),
    });
  }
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
