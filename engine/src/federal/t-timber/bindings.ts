/*
 * Form T (Timber), Forest Activities Schedule (Rev. December 2013). Each part
 * keeps its bindings in its own file; the arithmetic is in lines.ts and the
 * files it names. Every field of the catalog has a rule here.
 */

import { defineForm } from "../../defineForm.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Bindings } from "./cells.js";
import { partIIBindings } from "./depletionBindings.js";
import type { FormTTimberFilingInfo } from "./filingInfo.js";
import { perUnitText, quantityText } from "./format.js";
import { partIBindings, partIIIBindings } from "./salesBindings.js";
import { partIVBindings, partVBindings } from "./standBindings.js";
import type { FormTTimber } from "./types.js";

/*
 * The header: "For tax year ending ____, 20__". The engine prepares
 * calendar-year returns, so the tax year ends December 31, 2025
 * (QUESTIONS.md, question 1).
 */
const headerBindings: Bindings = {
  "0.header.tax_year_ending_month_day": () => "December 31",
  "0.header.tax_year_ending_year": () => "25",
  "0.header.name": (_, info) => namesOnReturn(info),
  "0.header.identifying_number": (_, info) => info.taxpayerSSN,
};

/* The per-unit and per-acre money boxes hold cents; Part I prints its units as numbers. */
const PER_UNIT_FIELDS = Object.keys({
  ...partIBindings,
  ...partIIIBindings,
  ...partVBindings,
}).filter((field) => field.endsWith("_per_unit") || field.endsWith("_avg_rate"));
const PART_I_UNIT_FIELDS = Object.keys(partIBindings).filter((field) => field.endsWith("_units"));

const formatters: Record<string, (value: never) => string> = {
  "0.header.identifying_number": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
  ...Object.fromEntries(
    PER_UNIT_FIELDS.map((field) => [field, (value: number) => perUnitText(value)]),
  ),
  ...Object.fromEntries(
    PART_I_UNIT_FIELDS.map((field) => [field, (value: number) => quantityText(value)]),
  ),
};

export function register(): void {
  defineForm<FormTTimber, FormTTimberFilingInfo>("form-t-timber", {
    bindings: {
      ...headerBindings,
      ...partIBindings,
      ...partIIBindings,
      ...partIIIBindings,
      ...partIVBindings,
      ...partVBindings,
    } as never,
    formatters: formatters as never,
  });
}
