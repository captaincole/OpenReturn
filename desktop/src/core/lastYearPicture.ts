/*
 * Last year's return as the Home screen draws it: where the facts of its picture
 * (taxPicture.ts) come from, a return or a reading on the document shelf.
 */
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import { FILED_RETURN_READER, type ShelfReading } from "./documentShelf";
import { filedReturnIn } from "./filedReturn";
import {
  buildTaxPicture,
  type PictureOwner,
  type PriorYearFactsInput,
  type TaxPictureData,
} from "./taxPicture";

export type { TaxPictureData };

const FACT_OF: Record<string, keyof PriorYearFactsInput> = {
  "prior_year_return.form_1040": "form1040",
  "prior_year_return.schedule_1": "schedule1",
  "prior_year_return.form_540": "form540",
  "prior_year_return.schedule_a": "scheduleA",
  "prior_year_return.recurring_sources": "recurringSources",
};

/** The picture of the newest filed return on the shelf; null when the shelf has none. */
export function pictureOfShelf(readings: ShelfReading[]): TaxPictureData | null {
  const filedReturns = readings
    .filter((reading) => reading.toolName === FILED_RETURN_READER && reading.input !== null)
    .sort((left, right) => (right.taxYear ?? 0) - (left.taxYear ?? 0));
  for (const reading of filedReturns) {
    const picture = lastYearPicture(filedReturnIn(reading.input)?.facts ?? []);
    if (picture) return picture;
  }
  return null;
}

/** The picture of last year from facts, newest first; null with no Form 1040 fact. */
export function lastYearPicture(
  factsNewestFirst: readonly Pick<TaxFactRow, "key" | "value">[],
  owner: PictureOwner = "you",
): TaxPictureData | null {
  const input: Record<string, unknown> = {};
  for (const fact of factsNewestFirst) {
    const slot = FACT_OF[fact.key];
    if (slot && !(slot in input)) input[slot] = fact.value;
  }
  return buildTaxPicture(input as PriorYearFactsInput, owner);
}
