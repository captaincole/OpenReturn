import type { EntityRentalSource } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8825Totals, PropertyColumn } from "./lines.js";

/* One property: its line 1 row and its column of lines 2a to 19. */
export interface Form8825Property {
  key: string;
  letter: string;
  address: string;
  typeText: string;
  otherInfoText?: string;
  fairRentalDays: number;
  personalUseDays: number;
  column: PropertyColumn;
}

/* The entity's one Form 8825: page 1 and every page 2. */
export interface Form8825Figures {
  name: string;
  /* Nine digits. */
  ein: string;
  properties: Form8825Property[];
  sources: EntityRentalSource[];
  totals: Form8825Totals;
  /* The page 2 copies the properties need (at least one, the form's own page 2). */
  pageTwoCount: number;
}

export interface Form8825FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file or waits for an answer. */
  form8825?: Form8825Figures;
  /* Why every line is unsupported (more properties than the letters reach). */
  form8825Gap?: string;
  /* Why line 22b is unsupported (more sources than its three rows). */
  form8825SourcesGap?: string;
  /* The copy the evaluator fills: copy k prints page 2 with properties 5 + 4k to 8 + 4k. */
  form8825CopyIndex?: number;
}
