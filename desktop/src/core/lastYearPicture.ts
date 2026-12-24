/*
 * Last year's return as the Home screen draws it. The picture itself is the web app's own
 * code (web/lib/taxPicture.ts), so both apps show the same figures from the same facts.
 */
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import {
  buildTaxPicture,
  type PictureOwner,
  type PriorYearFactsInput,
  type TaxPictureData,
} from "../../../web/lib/taxPicture";
import { FILED_RETURN_READER, type ShelfReading } from "./documentShelf";

export type { TaxPictureData };

const FACT_OF: Record<string, keyof PriorYearFactsInput> = {
  "prior_year_return.form_1040": "form1040",
  "prior_year_return.schedule_1": "schedule1",
  "prior_year_return.form_540": "form540",
  "prior_year_return.schedule_a": "scheduleA",
  "prior_year_return.recurring_sources": "recurringSources",
};

/** The values of a filed return's reading: the shape the reader of a filed return stores. */
interface FiledReturnReading {
  returnYear?: number;
  federalForm1040?: Record<string, unknown> | null;
  schedule1?: Record<string, unknown> | null;
  scheduleA?: Record<string, unknown> | null;
  caForm540?: { returnForm?: string; lines?: Record<string, number | undefined> } | null;
  recurringSources?: Record<string, unknown> | null;
}

/**
 * The picture of a filed return straight from its reading on the document shelf. It needs
 * no return: a person who only added last year's return sees last year at once.
 */
export function pictureOfReading(
  reading: Record<string, unknown>,
  owner: PictureOwner = "you",
): TaxPictureData | null {
  const filed = reading as FiledReturnReading;
  if (!filed.federalForm1040) return null;
  return buildTaxPicture(
    {
      form1040: { returnYear: filed.returnYear, ...filed.federalForm1040 },
      schedule1: filed.schedule1 ?? null,
      scheduleA: filed.scheduleA ?? null,
      form540: filed.caForm540 ? { returnYear: filed.returnYear, ...filed.caForm540 } : null,
      recurringSources: filed.recurringSources ?? null,
    } as PriorYearFactsInput,
    owner,
  );
}

/** The picture of the newest filed return on the shelf; null when the shelf has none. */
export function pictureOfShelf(readings: ShelfReading[]): TaxPictureData | null {
  const filedReturns = readings
    .filter((reading) => reading.toolName === FILED_RETURN_READER && reading.input !== null)
    .sort((left, right) => (right.taxYear ?? 0) - (left.taxYear ?? 0));
  for (const reading of filedReturns) {
    const picture = pictureOfReading(reading.input ?? {});
    if (picture) return picture;
  }
  return null;
}

/** The picture of last year from a return's facts, newest first; null with no Form 1040 fact. */
export function lastYearPicture(factsNewestFirst: TaxFactRow[]): TaxPictureData | null {
  const input: Record<string, unknown> = {};
  for (const fact of factsNewestFirst) {
    const slot = FACT_OF[fact.key];
    if (slot && !(slot in input)) input[slot] = fact.value;
  }
  return buildTaxPicture(input as PriorYearFactsInput);
}
