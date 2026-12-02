/*
 * Straddles and the other stated answers of Form 6781 (irs-6781-form-2025). No
 * official IRS document reports them, so each is a stated answer:
 *
 * - a straddle position: one row of Part II (line 10 for a loss, line 12 for a
 *   gain), one fact per position disposed of in 2025 or per loss carried from
 *   2024 (irs-6781-form-2025::sec::part-ii::b01, line-10-column-a::b01);
 * - a year-end position: one row of Part III, a position held at the end of 2025
 *   with an unrecognized gain (part-iii::b01);
 * - a line 4 adjustment: one item of the line 4 statement (line-4::b01, b02);
 * - the straddle elections, boxes A, B and C (box-a-…, box-b-…, box-c-…::b01);
 * - the box D answer: whether the filer carries a net section 1256 contracts
 *   loss back, and how much (box-c-mixed-straddle-account::b02, b03).
 */

import { atLeast, sum } from "../../money.js";
import { getSection1256Facts } from "./section1256.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Where a Part II row's recognized gain or loss goes ("Separate recognized gains
 * and losses into short term and long term", lines-11-and-13::b01):
 * - short_term, long_term: line 11a or 11b (a loss), 13a or 13b (a gain);
 * - sixty_forty: a loss treated as 60% long term and 40% short term, a loss on a
 *   non-section 1256 position of a mixed straddle with no election, or a
 *   section 1256 loss carried from 2024 (irs-pub-550-2025::sec::holding-period-and-loss-treatment-rules::b02,
 *   coordination-of-loss-deferral-rules-and::b06); it enters Part I through line 4;
 * - section_1256: the section 1256 contract part of a mixed straddle with no
 *   election, whose whole loss or gain is already on line 1 (a 1099-B box 11 or
 *   a contract fact); line 4 adds back the loss Part II defers.
 */
export type StraddleCharacter = "short_term" | "long_term" | "sixty_forty" | "section_1256";

export interface StraddlePositionFactValue {
  /* Column (a): the property, its delivery date, and whether it is a long or short position. */
  description: string;
  /* Column (b), MM/DD/YYYY. Absent for a loss carried from 2024 alone. */
  dateEntered?: string;
  /* Column (c), MM/DD/YYYY. */
  dateClosed?: string;
  /* Column (d): the closing or sales price. */
  grossSalesPrice?: number;
  /* Column (e): cost or other basis plus commissions, carrying charges and any basis increase. */
  costOrBasis?: number;
  /*
   * Column (g), a loss row only: the unrecognized gain at the end of 2025 on the
   * positions that offset this one, a related party's included (settlement price
   * less basis). 0 when there is none; a loss row waits without it.
   */
  unrecognizedGainOnOffsettingPositions?: number;
  /* A loss not allowed in 2024, which column (f) includes (line-10-column-a::b01). */
  priorYearDisallowedLoss?: number;
  character: StraddleCharacter;
  /* A collectible (gold, silver, art) held long term: its gain or loss goes on the 28% Rate Gain Worksheet (line-13b::b01). */
  collectible?: boolean;
}

/* Part III: a position held on the last business day of 2025 whose FMV is more than its adjusted basis. */
export interface YearEndPositionFactValue {
  description: string;
  dateAcquired: string;
  fairMarketValue: number;
  adjustedBasis: number;
}

/* One item of the line 4 statement: a hedge, an elected mixed straddle's section 1256 part. Signed: + reduces a loss. */
export interface Form6781AdjustmentFactValue {
  description: string;
  amount: number;
}

/* Boxes A, B and C: each true when the filer is making or has made that election. */
export interface StraddleElectionsFactValue {
  mixedStraddle: boolean;
  straddleByStraddle: boolean;
  mixedStraddleAccount: boolean;
}

/* Box D: whether the filer carries the net section 1256 contracts loss back, and the amount (line 6). */
export interface Section1256CarrybackFactValue {
  elects: boolean;
  amount?: number;
}

export interface KeyedFact<T> {
  key: string;
  value: T;
}

const CATEGORY = "capital_gains";
const POSITION_PREFIX = "capital_gains.straddle_position.";
const YEAR_END_PREFIX = "capital_gains.straddle_year_end_position.";
const ADJUSTMENT_PREFIX = "capital_gains.form_6781_adjustment.";
export const STRADDLE_ELECTIONS_KEY = "capital_gains.form_6781_straddle_elections";
export const SECTION_1256_CARRYBACK_KEY = "capital_gains.form_6781_loss_carryback";

export const makeStraddlePositionFactKey = (slug: string) => `${POSITION_PREFIX}${slug}`;
export const makeYearEndPositionFactKey = (slug: string) => `${YEAR_END_PREFIX}${slug}`;
export const makeForm6781AdjustmentFactKey = (slug: string) => `${ADJUSTMENT_PREFIX}${slug}`;

/* A key of the prefix with one more part. */
function hasPrefix(key: string, prefix: string): boolean {
  return key.startsWith(prefix) && key.split(".").length === 3 && key.length > prefix.length;
}

function factsWithPrefix<T>(facts: ReadonlyArray<FactRow>, prefix: string): KeyedFact<T>[] {
  return facts
    .filter((row) => row.category === CATEGORY && hasPrefix(row.key, prefix))
    .map((row) => ({ key: row.key, value: row.value as T }));
}

/* Every straddle position, in the order recorded: the order of the Part II rows. */
export const getStraddlePositionFacts = (facts: ReadonlyArray<FactRow>) =>
  factsWithPrefix<StraddlePositionFactValue>(facts, POSITION_PREFIX);

export const getYearEndPositionFacts = (facts: ReadonlyArray<FactRow>) =>
  factsWithPrefix<YearEndPositionFactValue>(facts, YEAR_END_PREFIX);

export const getForm6781AdjustmentFacts = (facts: ReadonlyArray<FactRow>) =>
  factsWithPrefix<Form6781AdjustmentFactValue>(facts, ADJUSTMENT_PREFIX);

/*
 * The facts that file Form 6781 (irs-6781-form-2025::sec::general-instructions::b01):
 * a section 1256 contract, a straddle position, a line 4 item, or a box C
 * election, which the filer makes by checking box C and attaching the form
 * (box-c-mixed-straddle-account::b01). A year-end position alone files nothing.
 */
export function form6781FactKeys(facts: ReadonlyArray<FactRow>): string[] {
  const electsAccount = facts.some(
    (row) =>
      row.key === STRADDLE_ELECTIONS_KEY &&
      (row.value as StraddleElectionsFactValue | undefined)?.mixedStraddleAccount === true,
  );
  return [...form6781AmountFactKeys(facts), ...(electsAccount ? [STRADDLE_ELECTIONS_KEY] : [])];
}

/* The facts that give Form 6781 an amount for Schedule D lines 4 and 11 (and so for income). */
export function form6781AmountFactKeys(facts: ReadonlyArray<FactRow>): string[] {
  return [
    ...getSection1256Facts(facts).map((fact) => fact.key),
    ...getStraddlePositionFacts(facts).map((fact) => fact.key),
    ...getForm6781AdjustmentFacts(facts).map((fact) => fact.key),
  ];
}

/* The most a straddle position adds to income: its gain, column (d) less (e), when more than 0. */
export function straddleGainUpperBound(facts: ReadonlyArray<FactRow>): number {
  const gains = getStraddlePositionFacts(facts).map(({ value }) =>
    atLeast(0, sum(value.grossSalesPrice) - sum(value.costOrBasis)),
  );
  return sum(...gains);
}
