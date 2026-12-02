/*
 * Part II (gains and losses from straddles) and Part III (unrecognized gains at
 * year end) of Form 6781, pure arithmetic in whole dollars.
 */

import type {
  KeyedFact,
  StraddleCharacter,
  StraddlePositionFactValue,
  YearEndPositionFactValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";

/* Lines 10, 12 and 14 print two, two and three rows (the blank form). */
export const LINE_10_ROW_COUNT = 2;
export const LINE_12_ROW_COUNT = 2;
export const LINE_14_ROW_COUNT = 3;

interface RowBase {
  key: string;
  description: string;
  dateEntered?: string;
  dateClosed?: string;
  /* Columns (d) and (e), whole dollars. */
  grossSalesPrice?: number;
  costOrBasis?: number;
  character: StraddleCharacter;
  collectible: boolean;
  carriedLoss: number;
}

/* A line 10 row: columns (f), (g) and (h). */
export interface LossRow extends RowBase {
  loss: number;
  unrecognizedGain: number;
  recognizedLoss: number;
}

/* A line 12 row: column (f). */
export interface GainRow extends RowBase {
  gain: number;
}

/* A fact a row cannot be figured from: no price or basis, or a loss row with no column (g). */
function isIncomplete(value: StraddlePositionFactValue, isLoss: boolean): boolean {
  const carriedOnly = value.grossSalesPrice === undefined && value.costOrBasis === undefined;
  const priced = typeof value.grossSalesPrice === "number" && typeof value.costOrBasis === "number";
  const carried = (value.priorYearDisallowedLoss ?? 0) > 0;
  if (!value.description) return true;
  if (!priced && !(carriedOnly && carried)) return true;
  if (priced && (!value.dateEntered || !value.dateClosed)) return true;
  return isLoss && typeof value.unrecognizedGainOnOffsettingPositions !== "number";
}

/*
 * Line 10 column (f): "If column (e) is more than (d), enter difference.
 * Otherwise, enter -0-" (irs-6781-form-2025::sec::face-part-ii::b01), plus "any
 * loss not allowed in the prior year" (line-10-column-a::b01). Column (h): "If
 * column (f) is more than (g), enter difference. Otherwise, enter -0-".
 * Line 12 column (f): "If column (d) is more than (e), enter difference".
 */
function rowOf({ key, value }: KeyedFact<StraddlePositionFactValue>): LossRow | GainRow {
  const grossSalesPrice = roundDollars(value.grossSalesPrice);
  const costOrBasis = roundDollars(value.costOrBasis);
  const carriedLoss = atLeast(0, roundDollars(value.priorYearDisallowedLoss));
  const base: RowBase = {
    key,
    description: value.description,
    dateEntered: value.dateEntered,
    dateClosed: value.dateClosed,
    grossSalesPrice,
    costOrBasis,
    character: value.character,
    collectible: value.collectible === true,
    carriedLoss,
  };
  const loss = atLeast(0, sum(costOrBasis) - sum(grossSalesPrice)) + carriedLoss;
  if (loss > 0) {
    const unrecognizedGain = atLeast(0, roundDollars(value.unrecognizedGainOnOffsettingPositions));
    return { ...base, loss, unrecognizedGain, recognizedLoss: atLeast(0, loss - unrecognizedGain) };
  }
  return { ...base, gain: atLeast(0, sum(grossSalesPrice) - sum(costOrBasis)) };
}

export const isLossRow = (row: LossRow | GainRow): row is LossRow => "loss" in row;

export interface PartIIResult {
  lossRows: LossRow[];
  gainRows: GainRow[];
  /* Facts a row cannot be figured from: Cade records them again. */
  incompleteKeys: string[];
  /* Lines 11a, 11b, 13a, 13b as printed (losses positive, in the form's parentheses). */
  line11a?: number;
  line11b?: number;
  line13a?: number;
  line13b?: number;
  /* Line 4's part from Part II: the deferred section 1256 loss added back, less the 60/40 losses. */
  line4Part?: number;
  /* Rows that take the general rule (no election): section_1256 and sixty_forty loss rows. */
  generalRuleRows: boolean;
  /* A section_1256 row that also carries a 2024 loss (its own sixty_forty row instead). */
  carriedSection1256Loss: boolean;
  /* A sixty_forty gain row: the form has no 60/40 split of a straddle gain. */
  sixtyFortyGain: boolean;
  /* A position closed at a gain that also states a 2024 loss: one row cannot show both. */
  carriedLossOnGain: boolean;
  /*
   * The long-term collectibles gain or (loss) of Part II: its gains less its
   * recognized losses, the deductible part (line 3 of the 28% Rate Gain
   * Worksheet; irs-6781-form-2025::sec::line-13b::b02). Undefined with no such row.
   */
  collectibles?: number;
}

const recognizedOf = (rows: LossRow[], character: StraddleCharacter) =>
  rows.filter((row) => row.character === character).map((row) => row.recognizedLoss);
const gainsOf = (rows: GainRow[], character: StraddleCharacter) =>
  rows.filter((row) => row.character === character).map((row) => row.gain);

/*
 * Column (f) of line 10 takes "any loss not allowed in the prior year"
 * (line-10-column-a::b01), and line 12 has no column for it. A position closed
 * at a gain that also states a 2024 loss would print only one of them, so the
 * carried loss must be its own row (QUESTIONS.md, question 7).
 */
function hasCarriedLossOnGain({ value }: KeyedFact<StraddlePositionFactValue>): boolean {
  const pricedGain =
    sum(roundDollars(value.grossSalesPrice)) - sum(roundDollars(value.costOrBasis));
  return pricedGain > 0 && sum(roundDollars(value.priorYearDisallowedLoss)) > 0;
}

/*
 * Lines 11 and 13: "Separate recognized gains and losses into short term and
 * long term" (irs-6781-form-2025::sec::lines-11-and-13::b01). The section 1256
 * part of a straddle goes in Part I and "Do not include it on line 11 or 13"
 * (irs-pub-550-2025::sec::mixed-straddle-elections::b01); a 60/40 loss goes in
 * Part I too (irs-6781-form-2025::sec::line-4::b02; DECISIONS.md, 6781-2).
 */
export function partII(facts: ReadonlyArray<KeyedFact<StraddlePositionFactValue>>): PartIIResult {
  const rows = facts.map(rowOf);
  const lossRows = rows.filter(isLossRow);
  const gainRows = rows.filter((row): row is GainRow => !isLossRow(row));
  const incompleteKeys = facts
    .filter((fact, index) => isIncomplete(fact.value, isLossRow(rows[index]!)))
    .map((fact) => fact.key);
  const general = lossRows.filter(
    (row) => row.character === "section_1256" || row.character === "sixty_forty",
  );
  /*
   * DECISION (2026-11-29, by the author, 6781-1): Publication 550 says to enter
   * the section 1256 part's "recognized loss (line 10, column (h)) ... in Part I
   * of Form 6781, on line 1" (irs-pub-550-2025::sec::mixed-straddle-elections::b01);
   * the form's line 4 instructions keep the 1099-B amount on line 1 and enter "The
   * amount of the loss ... If the unrecognized gain is less than the loss, enter
   * the unrecognized gain" (irs-6781-form-2025::sec::line-4::b01). The engine
   * follows the form's own instructions: line 4 adds back min(f, g) = f − h.
   */
  const deferred = lossRows
    .filter((row) => row.character === "section_1256")
    .map((row) => row.loss - row.recognizedLoss);
  /*
   * DECISION (2026-11-29, by the author, 6781-2): lines 11a and 11b take "the
   * short-term portion" and "the long-term portion" of column (h)
   * (irs-6781-form-2025::sec::face-part-ii::b01), but "Use Part I for a loss on
   * the disposition of one or more positions that are part of a mixed straddle
   * and that are non-section 1256 positions if ..." (line-4::b02). The engine
   * follows the line 4 instruction for every 60/40 loss: column (h) enters Part I
   * as a negative line 4 amount, and lines 8 and 9 split it.
   */
  const sixtyForty = recognizedOf(lossRows, "sixty_forty");
  const isLongTermCollectible = (row: LossRow | GainRow) =>
    row.character === "long_term" && row.collectible;
  return {
    lossRows,
    gainRows,
    incompleteKeys,
    line11a: sumOrBlank(...recognizedOf(lossRows, "short_term")),
    line11b: sumOrBlank(...recognizedOf(lossRows, "long_term")),
    line13a: sumOrBlank(...gainsOf(gainRows, "short_term")),
    line13b: sumOrBlank(...gainsOf(gainRows, "long_term")),
    line4Part: general.length > 0 ? sum(...deferred) - sum(...sixtyForty) : undefined,
    generalRuleRows: general.length > 0,
    carriedSection1256Loss: general.some(
      (row) => row.character === "section_1256" && row.carriedLoss > 0,
    ),
    sixtyFortyGain: gainRows.some((row) => row.character === "sixty_forty"),
    carriedLossOnGain: facts.some(hasCarriedLossOnGain),
    collectibles: sumOrBlank(
      ...gainRows.filter(isLongTermCollectible).map((row) => row.gain),
      ...lossRows.filter(isLongTermCollectible).map((row) => -row.recognizedLoss),
    ),
  };
}

/* A Part III row: columns (a) through (e). */
export interface YearEndRow {
  key: string;
  description: string;
  dateAcquired: string;
  fairMarketValue: number;
  adjustedBasis: number;
  unrecognizedGain: number;
}

const isYearEndIncomplete = ({ value }: KeyedFact<YearEndPositionFactValue>) =>
  !value.description ||
  !value.dateAcquired ||
  typeof value.fairMarketValue !== "number" ||
  typeof value.adjustedBasis !== "number";

export const incompleteYearEndKeys = (facts: ReadonlyArray<KeyedFact<YearEndPositionFactValue>>) =>
  facts.filter(isYearEndIncomplete).map((fact) => fact.key);

/*
 * Part III lists "each position ... that you held at the end of the tax year ...
 * if the FMV of the position at such time exceeds your cost or other basis as
 * adjusted", and "Don't complete Part III if you don't have a recognized loss on
 * any position (including section 1256 contracts)"
 * (irs-6781-form-2025::sec::part-iii::b01). Column (e): "If column (c) is more
 * than (d), enter difference" (face-part-iii::b01).
 */
export function partIII(
  facts: ReadonlyArray<KeyedFact<YearEndPositionFactValue>>,
  hasRecognizedLoss: boolean,
): YearEndRow[] {
  if (!hasRecognizedLoss) return [];
  return facts
    .filter((fact) => !isYearEndIncomplete(fact))
    .map(({ key, value }) => {
      const fairMarketValue = roundDollars(value.fairMarketValue);
      const adjustedBasis = roundDollars(value.adjustedBasis);
      return {
        key,
        description: value.description,
        dateAcquired: value.dateAcquired,
        fairMarketValue,
        adjustedBasis,
        unrecognizedGain: atLeast(0, fairMarketValue - adjustedBasis),
      };
    })
    .filter((row) => row.unrecognizedGain > 0);
}
