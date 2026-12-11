/*
 * The answers and facts the limits on gifts to charity need, sorted into the
 * lines of Pub. 526 Worksheet 2 (giftLimits.ts). The resolver runs before AGI
 * is known, so the answers are asked of every return with a stated gift;
 * the bindings apply the limits only above 20% of AGI.
 */

import {
  ALL_TO_FIFTY_PERCENT_ORGANIZATIONS,
  getNoncashGiftFacts,
  type NoncashGiftFact,
  type NoncashGiftFactValue,
} from "../../facts/index.js";
import { num, type ResolverInputs } from "../../resolverInputs.js";
import { contributedPart, giftDeduction, type GiftTerms } from "../8283/deduction.js";
import { giftsOfTheYear } from "../8283/lines.js";
import {
  assumedNoGain,
  giftTermsOf,
  reducedToBasis,
  toFiftyPercentOrganization,
} from "../8283/reductions.js";
import type { GiftsByLimit } from "./giftLimits.js";

export { ALL_TO_FIFTY_PERCENT_ORGANIZATIONS } from "../../facts/index.js";
/*
 * When not all: the part of `charitable.cash` given to an organization that is
 * not a 50% limit organization, or "for the use of" any organization (the 30%
 * limit, irs-pub-526-2025::sec::limits-based-on-30-of-agi::b03). A number; 0 when none.
 */
export const CASH_TO_OTHER_ORGANIZATIONS = "charitable.cash_to_other_organizations";

const CASH = "charitable.cash";
const NONCASH = "charitable.noncash";
const CARRYOVER = "charitable.carryover";

export const NONCASH_TOTAL_GAP =
  "The gifts to charity are more than 20% of AGI and the gifts other than cash are one stated total (charitable.noncash): the limits by percentage of AGI depend on each gift's property and donee, so each gift needs its own Form 8283 fact.";
export const CARRYOVER_GAP =
  "The gifts to charity with the carryover from earlier years are more than 20% of AGI: the carryover's limit categories are not recorded, and Pub. 526 Worksheet 2 does not take a carryover, so the limits are not figured.";
const basisGap = (gift: NoncashGiftFact) =>
  `The gifts to charity are more than 20% of AGI and the gift ${gift.giftSlug} has no basis or no date acquired: the engine cannot tell whether it is capital gain property (the 30% and 20% limits, usc-26-2025::sec::s170::b-1-C-iv).`;

export interface GiftLimitInputs {
  /* The stated gifts by worksheet line; the K-1 cash gifts are added by the binding. */
  gifts?: GiftsByLimit;
  /* Why the limits cannot be figured; it applies only above 20% of AGI. */
  gap?: string;
  /* An answer the sorting needs is missing (and asked). */
  waits: boolean;
}

/*
 * Capital gain property deducted at FMV (Worksheet 2 line 8 or 4/6): a capital
 * asset held more than 1 year that would have sold at a gain
 * (usc-26-2025::sec::s170::b-1-C-iv), whose deduction is not reduced to its
 * basis (federal/8283/reductions.ts: ordinary income property, unrelated use,
 * intellectual property and the rest go on line 9 or 5/7:
 * irs-pub-526-2025::sec::worksheet-2-applying-the-deduction-limits::b03).
 * Personal-use property with no basis has no gain. Undefined when the facts do not tell.
 */
export function isCapitalGainAtFmv(
  gift: NoncashGiftFactValue,
  terms: GiftTerms = {},
): boolean | undefined {
  const part = contributedPart(gift);
  if (part === undefined) return undefined;
  if (part.basis === undefined && assumedNoGain(gift)) return false;
  if (part.basis !== undefined && part.basis >= part.value) return false;
  const toBasis = reducedToBasis(gift, part.value, terms);
  if (toBasis !== false) return toBasis === true ? false : undefined;
  return part.basis === undefined ? undefined : true;
}

type Sorted = Pick<
  GiftsByLimit,
  "conservation" | "capitalGainFifty" | "noncashFifty" | "capitalGainOther" | "noncashOther"
>;

const NONE: Sorted = {
  conservation: 0,
  capitalGainFifty: 0,
  noncashFifty: 0,
  capitalGainOther: 0,
  noncashOther: 0,
};

/* The worksheet line one gift goes on. */
function lineOf(gift: NoncashGiftFactValue, toFifty: boolean, capitalGain: boolean): keyof Sorted {
  if (gift.propertyType === "conservation") return "conservation";
  if (toFifty) return capitalGain ? "capitalGainFifty" : "noncashFifty";
  return capitalGain ? "capitalGainOther" : "noncashOther";
}

/*
 * The worksheet line one gift's deduction goes on, as sortGifts places it;
 * undefined while its donee, deduction or gain is not known. Schedule CA (540)
 * line 12 takes an FTB 3503 gift off this line (FTB 3503's resolver).
 */
export function giftLimitLineOf(
  gift: NoncashGiftFactValue,
  terms: GiftTerms,
): keyof Sorted | undefined {
  const toFifty = toFiftyPercentOrganization(gift, terms);
  const deduction = giftDeduction(gift, terms);
  if (toFifty === undefined || deduction === undefined) return undefined;
  const capitalGain = deduction > 0 ? isCapitalGainAtFmv(gift, terms) : false;
  return capitalGain === undefined ? undefined : lineOf(gift, toFifty, capitalGain);
}

interface SortedGifts {
  sorted: Sorted;
  gap?: string;
  waits: boolean;
}

function sortGifts(gifts: NoncashGiftFact[], terms: GiftTerms): SortedGifts {
  const sorted = { ...NONE };
  for (const fact of gifts) {
    const toFifty = toFiftyPercentOrganization(fact.gift, terms);
    const deduction = giftDeduction(fact.gift, terms);
    if (toFifty === undefined || deduction === undefined) return { sorted, waits: true };
    const capitalGain = deduction > 0 ? isCapitalGainAtFmv(fact.gift, terms) : false;
    if (capitalGain === undefined) return { sorted, gap: basisGap(fact), waits: false };
    sorted[lineOf(fact.gift, toFifty, capitalGain)] += deduction;
  }
  return { sorted, waits: false };
}

/* The stated answer, when it is a boolean. */
function allToFiftyAnswer(inputs: ResolverInputs): boolean | undefined {
  const value = inputs.factByKey.get(ALL_TO_FIFTY_PERCENT_ORGANIZATIONS);
  return typeof value === "boolean" ? value : undefined;
}

/* A stated gift of the year (the K-1 gifts are not stated: their code gives their limit). */
function anyStatedGift(inputs: ResolverInputs): boolean {
  return (
    (num(inputs, CASH) ?? 0) > 0 ||
    (num(inputs, NONCASH) ?? 0) > 0 ||
    giftsOfTheYear(getNoncashGiftFacts(inputs.facts)).length > 0
  );
}

/* The sorted gifts, or why they cannot be sorted; `carryover` is the amount line 13 takes. */
export function giftLimitInputs(
  inputs: ResolverInputs,
  carryover: number | undefined = num(inputs, CARRYOVER),
): GiftLimitInputs {
  const answer = allToFiftyAnswer(inputs);
  const cash = num(inputs, CASH) ?? 0;
  const cashOther = answer === true ? 0 : num(inputs, CASH_TO_OTHER_ORGANIZATIONS);
  const giftFacts = giftsOfTheYear(getNoncashGiftFacts(inputs.facts));
  if ((carryover ?? 0) > 0) return { gap: CARRYOVER_GAP, waits: false };
  if (giftFacts.length === 0 && (num(inputs, NONCASH) ?? 0) > 0) {
    return { gap: NONCASH_TOTAL_GAP, waits: false };
  }
  const { sorted, gap, waits } = sortGifts(giftFacts, giftTermsOf(inputs));
  if (gap) return { gap, waits: false };
  const unanswered = anyStatedGift(inputs) && answer === undefined;
  if (waits || unanswered || (cash > 0 && cashOther === undefined)) return { waits: true };
  const other = Math.min(cash, cashOther ?? 0);
  return { gifts: { ...sorted, cashOther: other, cashFifty: cash - other }, waits: false };
}

/*
 * The answers the limits ask of a return with a stated gift: whether all went
 * to 50% limit organizations, and when not, the cash to other organizations
 * and each gift's donee (its fact key while `fiftyPercentOrganization` is missing).
 */
export function giftLimitAnswers(inputs: ResolverInputs): Record<string, unknown> {
  if (!anyStatedGift(inputs)) return {};
  const answer = allToFiftyAnswer(inputs);
  if (answer !== false) return { [ALL_TO_FIFTY_PERCENT_ORGANIZATIONS]: answer };
  const unsorted = giftsOfTheYear(getNoncashGiftFacts(inputs.facts)).filter(
    (fact) => fact.gift.fiftyPercentOrganization === undefined,
  );
  return {
    ...((num(inputs, CASH) ?? 0) > 0
      ? { [CASH_TO_OTHER_ORGANIZATIONS]: num(inputs, CASH_TO_OTHER_ORGANIZATIONS) }
      : {}),
    ...Object.fromEntries(unsorted.map((fact) => [fact.factKey, undefined])),
  };
}
